import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, ImagePlus, Save, Send } from "lucide-react";
import Alert from "../../components/Alert";
import Field from "../../components/Field";
import { PageLoader } from "../../components/Loading";
import VerificationNotice from "../../components/VerificationNotice";
import { hoursSince } from "../../components/DonationInfo";
import { useAuth } from "../../context/AuthContext";
import { donationService } from "../../services";
import { getErrorMessage, uploadFile } from "../../services/api";
import { COLD_MAX_C, FOOD_CATEGORIES, HOT_MIN_C, PACKAGING, STORAGE } from "../../utils/constants";
import { toIso, toLocalInputValue } from "../../utils/format";

const EMPTY = { foodType: "", foodCategory: "", description: "", quantity: "", unit: "meals", mealsCount: "", dietType: "", preparedAt: "", expiresAt: "",
  allergens: "", packaging: "", storageMethod: "", storageTempC: "", transportInfo: "", handlingInfo: "", pickupAddress: "" };

export default function DonateFood() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const editId = params.get("edit");
  const [f, setF] = useState(EMPTY);
  const [imageId, setImageId] = useState(null);
  const [preview, setPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(Boolean(editId));
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [saving, setSaving] = useState("");
  const fileRef = useRef(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  useEffect(() => {
    if (!editId) return;
    donationService.get(editId).then((d) => {
      const local = (iso) => (iso ? toLocalInputValue(new Date(iso)) : "");
      setF({ ...EMPTY, ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, d[k] ?? ""])), preparedAt: local(d.preparedAt), expiresAt: local(d.expiresAt), storageTempC: d.storageTempC ?? "" });
      setImageId(d.imageId);
    }).catch((e) => setApiError(getErrorMessage(e))).finally(() => setLoading(false));
  }, [editId]);

  async function pickImage(file) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) return setErrors({ ...errors, image: "Use a JPG, PNG or WebP image under 5 MB." });
    setUploading(true);
    setErrors({ ...errors, image: undefined });
    try { const doc = await uploadFile("food_image", file); setImageId(doc.id); setPreview(URL.createObjectURL(file)); }
    catch (e) { setErrors({ ...errors, image: getErrorMessage(e) }); }
    finally { setUploading(false); }
  }

  function validate(forSubmit) {
    const e = {};
    if (f.foodType.trim().length < 2) e.foodType = "Enter the food name.";
    if (!(Number(f.quantity) > 0)) e.quantity = "Enter a quantity greater than zero.";
    if (!f.expiresAt) e.expiresAt = "Enter the use-by time.";
    else if (new Date(f.expiresAt) <= new Date()) e.expiresAt = "The use-by time must be in the future.";
    if (f.pickupAddress.trim().length < 3) e.pickupAddress = "Enter the pickup address.";
    if (!forSubmit) return e;
    if (!f.foodCategory) e.foodCategory = "Choose a category.";
    if (!(Number(f.mealsCount) > 0)) e.mealsCount = "Enter the approximate number of meals.";
    if (!f.dietType) e.dietType = "Choose vegetarian or non-vegetarian.";
    if (!f.preparedAt) e.preparedAt = "Enter when the food was prepared.";
    else if (new Date(f.preparedAt) > new Date()) e.preparedAt = "Preparation time can't be in the future.";
    else if (f.expiresAt && new Date(f.expiresAt) <= new Date(f.preparedAt)) e.expiresAt = "Use-by must be after the preparation time.";
    if (!f.allergens.trim()) e.allergens = "List allergens, or write “None known”.";
    if (!f.packaging) e.packaging = "Choose the packaging condition.";
    else if (f.packaging === "open_or_non_food_grade") e.packaging = "Food must be in clean, food-grade, covered or sealed packaging.";
    if (!f.storageMethod) e.storageMethod = "Choose how the food was stored.";
    const temp = f.storageTempC === "" ? null : Number(f.storageTempC);
    if (f.storageMethod === "refrigerated" && (temp === null || temp > COLD_MAX_C)) e.storageTempC = `Cold-held food must be recorded at ${COLD_MAX_C}°C or below.`;
    if (f.storageMethod === "hot_held" && (temp === null || temp < HOT_MIN_C)) e.storageTempC = `Hot-held food must be recorded at ${HOT_MIN_C}°C or above.`;
    if (f.storageMethod === "other" && f.handlingInfo.trim().length < 20) e.handlingInfo = "For 'other' storage, explain exactly how the food was stored (20+ characters).";
    if (f.transportInfo.trim().length < 10) e.transportInfo = "Describe how the food will be transported or handed over.";
    if (f.handlingInfo.trim().length < 10) e.handlingInfo = e.handlingInfo || "Describe how the food was handled.";
    if (!imageId) e.image = "Add a photo of the actual food.";
    return e;
  }

  async function save(submit) {
    const found = validate(submit);
    setErrors(found);
    setApiError("");
    if (Object.keys(found).length) return requestAnimationFrame(() => document.querySelector(".field--error")?.scrollIntoView({ block: "center", behavior: "smooth" }));
    const payload = {
      foodType: f.foodType.trim(), quantity: Number(f.quantity), unit: f.unit, expiresAt: toIso(f.expiresAt), pickupAddress: f.pickupAddress.trim(),
      foodCategory: f.foodCategory || undefined, description: f.description.trim() || undefined, mealsCount: f.mealsCount ? Number(f.mealsCount) : undefined,
      dietType: f.dietType || undefined, preparedAt: toIso(f.preparedAt), allergens: f.allergens.trim() || undefined, packaging: f.packaging || undefined,
      storageMethod: f.storageMethod || undefined, storageTempC: f.storageTempC !== "" ? Number(f.storageTempC) : undefined,
      transportInfo: f.transportInfo.trim() || undefined, handlingInfo: f.handlingInfo.trim() || undefined, imageId: imageId || undefined,
    };
    setSaving(submit ? "submit" : "draft");
    try {
      if (editId) await donationService.update(editId, payload, submit); else await donationService.create(payload, submit);
      navigate("/donor/donations", { state: { notice: submit ? "Submitted for review. An admin will screen it before NGOs can see it." : "Draft saved." } });
    } catch (e) { setApiError(getErrorMessage(e)); setSaving(""); }
  }

  if (loading) return <PageLoader />;
  const since = f.preparedAt ? hoursSince(new Date(f.preparedAt).toISOString()) : null;
  const tempHint = f.storageMethod === "refrigerated" ? `Cold-held food must be at or below ${COLD_MAX_C}°C.` : f.storageMethod === "hot_held" ? `Hot-held food must be at or above ${HOT_MIN_C}°C.` : "Optional for other storage methods.";

  return (
    <>
      <Link to="/donor/donations" className="back"><ArrowLeft size={16} /> Back to my donations</Link>
      <header className="page-head"><div><h1>{editId ? "Edit donation" : "Donate food"}</h1><p className="muted">Complete safety information is required before a donation can be submitted for review.</p></div></header>
      <VerificationNotice user={user} />
      <Alert tone="info" className="mb">Admin approval and NGO inspection are screening steps. They don't certify food as safe, and a photo can't prove it. Only list food that was prepared, stored and packed safely.</Alert>
      {apiError && <Alert tone="error" className="mb">{apiError}</Alert>}

      <form onSubmit={(e) => e.preventDefault()} noValidate className="card form form--wide">
        <fieldset className="fs"><legend>Food information</legend><div className="form">
          <Field label="Food name" htmlFor="foodType" error={errors.foodType}><input id="foodType" value={f.foodType} onChange={set("foodType")} placeholder="Vegetable biryani" /></Field>
          <div className="form__row">
            <Field label="Food category" htmlFor="foodCategory" error={errors.foodCategory}><select id="foodCategory" value={f.foodCategory} onChange={set("foodCategory")}><option value="">Select</option>{FOOD_CATEGORIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
            <Field label="Vegetarian / non-vegetarian" htmlFor="dietType" error={errors.dietType}><select id="dietType" value={f.dietType} onChange={set("dietType")}><option value="">Select</option><option value="veg">Vegetarian</option><option value="non_veg">Non-vegetarian</option></select></Field>
          </div>
          <Field label="Food description" htmlFor="description"><textarea id="description" rows={2} value={f.description} onChange={set("description")} placeholder="Ingredients, serving style" /></Field>
          <div className="form__row form__row--3">
            <Field label="Quantity" htmlFor="quantity" error={errors.quantity}><input id="quantity" type="number" min="0" step="any" value={f.quantity} onChange={set("quantity")} /></Field>
            <Field label="Unit" htmlFor="unit"><select id="unit" value={f.unit} onChange={set("unit")}>{["meals", "kg", "packets", "litres"].map((u) => <option key={u}>{u}</option>)}</select></Field>
            <Field label="Number of meals" htmlFor="mealsCount" error={errors.mealsCount}><input id="mealsCount" type="number" min="1" value={f.mealsCount} onChange={set("mealsCount")} /></Field>
          </div>
          <Field label="Actual food photo" htmlFor="photo" error={errors.image} hint="A clear photo of this batch. JPG, PNG or WebP, up to 5 MB.">
            <div className="photo-pick">
              <input ref={fileRef} id="photo" type="file" hidden accept="image/jpeg,image/png,image/webp" onChange={(e) => pickImage(e.target.files?.[0])} />
              {preview && <img src={preview} alt="Chosen food" />}
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => fileRef.current?.click()} disabled={uploading}><ImagePlus size={16} /> {uploading ? "Uploading…" : imageId ? "Replace photo" : "Add photo"}</button>
              {imageId && !preview && <span className="muted">Photo attached</span>}
            </div>
          </Field>
        </div></fieldset>

        <fieldset className="fs"><legend>Preparation and use-by</legend><div className="form">
          <div className="form__row">
            <Field label="Prepared on (date and time)" htmlFor="preparedAt" error={errors.preparedAt} hint={since ? `Time since preparation: ${since}` : undefined}><input id="preparedAt" type="datetime-local" max={toLocalInputValue()} value={f.preparedAt} onChange={set("preparedAt")} /></Field>
            <Field label="Use by / last consumption time" htmlFor="expiresAt" error={errors.expiresAt}><input id="expiresAt" type="datetime-local" min={toLocalInputValue()} value={f.expiresAt} onChange={set("expiresAt")} /></Field>
          </div>
        </div></fieldset>

        <fieldset className="fs"><legend>Food safety and storage</legend><div className="form">
          <div className="form__row">
            <Field label="Storage method" htmlFor="storageMethod" error={errors.storageMethod}><select id="storageMethod" value={f.storageMethod} onChange={set("storageMethod")}><option value="">Select</option>{STORAGE.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
            <Field label="Storage temperature (°C)" htmlFor="storageTempC" error={errors.storageTempC} hint={tempHint}><input id="storageTempC" type="number" step="any" value={f.storageTempC} onChange={set("storageTempC")} /></Field>
          </div>
          <Field label="Packaging condition" htmlFor="packaging" error={errors.packaging}><select id="packaging" value={f.packaging} onChange={set("packaging")}><option value="">Select</option>{PACKAGING.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
          <Field label="Allergen information" htmlFor="allergens" error={errors.allergens} hint="For example: contains nuts, dairy, gluten. Write “None known” if there are none."><input id="allergens" value={f.allergens} onChange={set("allergens")} /></Field>
          <Field label="Food handling information" htmlFor="handlingInfo" error={errors.handlingInfo} hint="Who prepared it, hygiene practices, how it was covered and kept."><textarea id="handlingInfo" rows={3} value={f.handlingInfo} onChange={set("handlingInfo")} /></Field>
          <Field label="Transportation / delivery information" htmlFor="transportInfo" error={errors.transportInfo} hint="How it will be kept safe until collected, for example insulated bag or cold box."><textarea id="transportInfo" rows={2} value={f.transportInfo} onChange={set("transportInfo")} /></Field>
        </div></fieldset>

        <fieldset className="fs"><legend>Pickup</legend><div className="form">
          <Field label="Pickup address" htmlFor="pickupAddress" error={errors.pickupAddress}><input id="pickupAddress" value={f.pickupAddress} onChange={set("pickupAddress")} /></Field>
        </div></fieldset>

        <div className="form__actions">
          <button type="button" className="btn btn--ghost" disabled={Boolean(saving)} onClick={() => save(false)}><Save size={17} /> {saving === "draft" ? "Saving…" : "Save as draft"}</button>
          <button type="button" className="btn btn--primary" disabled={Boolean(saving)} onClick={() => save(true)}><Send size={17} /> {saving === "submit" ? "Submitting…" : "Submit for review"}</button>
        </div>
      </form>
    </>
  );
}
