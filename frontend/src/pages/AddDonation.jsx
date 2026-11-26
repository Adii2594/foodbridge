import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Send } from "lucide-react";
import Field from "../components/Field";
import Alert from "../components/Alert";
import { donationService } from "../services/donationService";
import { getErrorMessage } from "../services/api";
import { toLocalInputValue } from "../utils/format";

const UNITS = ["meals", "kg", "packets", "litres"];

export default function AddDonation() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ foodType: "", description: "", quantity: "", unit: "meals", expiresAt: "", pickupAddress: "" });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  function validate() {
    const e = {};
    if (form.foodType.trim().length < 2) e.foodType = "Describe the food, e.g. “Vegetable biryani”.";
    if (!(Number(form.quantity) > 0)) e.quantity = "Enter a quantity greater than zero.";
    if (!form.expiresAt) e.expiresAt = "Choose until when the food is safe to eat.";
    else if (new Date(form.expiresAt) <= new Date()) e.expiresAt = "This time has already passed.";
    if (form.pickupAddress.trim().length < 3) e.pickupAddress = "Enter the pickup address.";
    return e;
  }

  async function submit(ev) {
    ev.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    setApiError("");
    try {
      await donationService.create({
        foodType: form.foodType.trim(),
        description: form.description.trim(),
        quantity: Number(form.quantity),
        unit: form.unit,
        expiresAt: new Date(form.expiresAt).toISOString(), // backend requires a timezone-aware value
        pickupAddress: form.pickupAddress.trim(),
      });
      navigate("/app/donations", { state: { notice: "Donation listed. Verified NGOs can now request it." } });
    } catch (err) {
      setApiError(getErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <>
      <Link to="/app/donations" className="back"><ArrowLeft size={16} /> Back to donations</Link>
      <header className="page-head"><div><h1>Add a donation</h1><p className="muted">The more precise you are, the faster an NGO can collect.</p></div></header>

      <form onSubmit={submit} noValidate className="card form form--wide">
        {apiError && <Alert tone="error">{apiError}</Alert>}
        <Field label="Food name" htmlFor="foodType" error={errors.foodType}>
          <input id="foodType" value={form.foodType} onChange={set("foodType")} placeholder="Vegetable biryani" />
        </Field>
        <div className="form__row">
          <Field label="Quantity" htmlFor="quantity" error={errors.quantity}>
            <input id="quantity" type="number" min="0" step="any" value={form.quantity} onChange={set("quantity")} />
          </Field>
          <Field label="Unit" htmlFor="unit">
            <select id="unit" value={form.unit} onChange={set("unit")}>{UNITS.map((u) => <option key={u}>{u}</option>)}</select>
          </Field>
        </div>
        <Field label="Safe to eat until" htmlFor="expiresAt" error={errors.expiresAt} hint="After this time the listing closes automatically.">
          <input id="expiresAt" type="datetime-local" min={toLocalInputValue()} value={form.expiresAt} onChange={set("expiresAt")} />
        </Field>
        <Field label="Pickup address" htmlFor="pickupAddress" error={errors.pickupAddress}>
          <input id="pickupAddress" value={form.pickupAddress} onChange={set("pickupAddress")} placeholder="Street, area, city" />
        </Field>
        <Field label="Description and notes (optional)" htmlFor="description" hint="Ingredients, allergens, packaging, pickup hours.">
          <textarea id="description" rows={4} value={form.description} onChange={set("description")} />
        </Field>
        <div className="form__actions">
          <Link to="/app/donations" className="btn btn--ghost">Cancel</Link>
          <button className="btn btn--primary" disabled={saving}><Send size={17} /> {saving ? "Listing…" : "List donation"}</button>
        </div>
      </form>
    </>
  );
}
