import { useState } from "react";
import { UserPlus } from "lucide-react";
import Field from "../../components/Field";
import FileField from "../../components/FileField";
import PasswordInput from "../../components/PasswordInput";
import { BUSINESS_TYPES, DONOR_TYPES, isFssai, isPhone, isPin, passwordIssue } from "../../utils/constants";
import { isEmail } from "../../utils/format";
import { AddressFields, Section, scrollToFirstError } from "./formParts";

const EMPTY = { name: "", email: "", mobile: "", donorType: "", businessName: "", ownerName: "", fssaiNumber: "", businessAddress: "", businessContact: "",
  state: "", city: "", address: "", pinCode: "", preferences: "", password: "", confirm: "" };

export default function DonorForm({ onSubmit, disabled, step }) {
  const [f, setF] = useState(EMPTY);
  const [files, setFiles] = useState({ fssai: null, profile: null });
  const [errors, setErrors] = useState({});
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const business = BUSINESS_TYPES.includes(f.donorType);
  const showBusiness = f.donorType && f.donorType !== "individual";

  function validate() {
    const e = {};
    if (f.name.trim().length < 2) e.name = "Enter your full name.";
    if (!isEmail(f.email.trim())) e.email = "Enter a valid email address.";
    if (!isPhone(f.mobile)) e.mobile = "Enter a valid mobile number (10 to 13 digits).";
    if (!f.donorType) e.donorType = "Choose a donor type.";
    if (business) {
      if (f.businessName.trim().length < 2) e.businessName = "Enter your business name.";
      if (f.businessAddress.trim().length < 5) e.businessAddress = "Enter your business address.";
      if (!isPhone(f.businessContact)) e.businessContact = "Enter a valid business contact number.";
      if (!isFssai(f.fssaiNumber)) e.fssaiNumber = "FSSAI licence / registration number must be 14 digits.";
      if (!files.fssai) e.fssai = "Upload your FSSAI certificate.";
    } else if (f.fssaiNumber.trim() && !isFssai(f.fssaiNumber)) e.fssaiNumber = "FSSAI number must be 14 digits.";
    if (!f.state) e.state = "Select your state.";
    if (!f.city.trim()) e.city = "Enter your city.";
    if (f.address.trim().length < 5) e.address = "Enter your full address.";
    if (!isPin(f.pinCode)) e.pinCode = "PIN code must be 6 digits.";
    const pw = passwordIssue(f.password);
    if (pw) e.password = pw;
    if (f.confirm !== f.password) e.confirm = "Passwords don't match.";
    return e;
  }

  function submit(ev) {
    ev.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return scrollToFirstError();
    const { confirm, ...rest } = f;
    onSubmit({ payload: { role: "donor", ...rest }, needsVerification: business,
      uploads: [["fssai_certificate", files.fssai], ["profile_image", files.profile]] });
  }

  return (
    <form onSubmit={submit} noValidate className="form">
      <Section title="Personal information">
        <Field label="Full name" htmlFor="name" error={errors.name}><input id="name" autoComplete="name" value={f.name} onChange={set("name")} /></Field>
        <div className="form__row">
          <Field label="Email address" htmlFor="email" error={errors.email}><input id="email" type="email" autoComplete="email" value={f.email} onChange={set("email")} /></Field>
          <Field label="Mobile number" htmlFor="mobile" error={errors.mobile}><input id="mobile" type="tel" autoComplete="tel" value={f.mobile} onChange={set("mobile")} /></Field>
        </div>
        <Field label="Donor type" htmlFor="donorType" error={errors.donorType}>
          <select id="donorType" value={f.donorType} onChange={set("donorType")}>
            <option value="">Select a type</option>
            {DONOR_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </Field>
      </Section>

      {showBusiness && (
        <Section title="Business information" hint={business ? "Required for food businesses. An admin reviews your FSSAI details before your food can be released to NGOs." : "Optional for this donor type."}>
          <div className="form__row">
            <Field label={business ? "Restaurant / business name" : "Business name (optional)"} htmlFor="businessName" error={errors.businessName}><input id="businessName" value={f.businessName} onChange={set("businessName")} /></Field>
            <Field label="Owner / manager name (optional)" htmlFor="ownerName"><input id="ownerName" value={f.ownerName} onChange={set("ownerName")} /></Field>
          </div>
          <Field label={business ? "FSSAI licence / registration number" : "FSSAI number (optional)"} htmlFor="fssaiNumber" error={errors.fssaiNumber} hint="14 digits. Entering a number doesn't verify it: an admin reviews your certificate.">
            <input id="fssaiNumber" inputMode="numeric" maxLength={14} value={f.fssaiNumber} onChange={set("fssaiNumber")} />
          </Field>
          <FileField id="fssai" label="FSSAI licence certificate" required={business} file={files.fssai} onChange={(file) => setFiles({ ...files, fssai: file })} error={errors.fssai} />
          <Field label={business ? "Business address" : "Business address (optional)"} htmlFor="businessAddress" error={errors.businessAddress}><input id="businessAddress" value={f.businessAddress} onChange={set("businessAddress")} /></Field>
          <Field label={business ? "Business contact number" : "Business contact number (optional)"} htmlFor="businessContact" error={errors.businessContact}><input id="businessContact" type="tel" value={f.businessContact} onChange={set("businessContact")} /></Field>
        </Section>
      )}

      <Section title="Address"><AddressFields f={f} set={set} errors={errors} /></Section>

      <Section title="Additional information (optional)">
        <FileField id="profileImage" label="Profile image" accept="image/jpeg,image/png,image/webp" hint="JPG, PNG or WebP" file={files.profile} onChange={(file) => setFiles({ ...files, profile: file })} />
        <Field label="Food donation preferences" htmlFor="preferences"><textarea id="preferences" rows={3} value={f.preferences} onChange={set("preferences")} placeholder="Typical food, usual quantities, preferred pickup times" /></Field>
      </Section>

      <Section title="Password">
        <div className="form__row">
          <Field label="Password" htmlFor="password" error={errors.password}><PasswordInput id="password" autoComplete="new-password" value={f.password} onChange={set("password")} /></Field>
          <Field label="Confirm password" htmlFor="confirm" error={errors.confirm}><PasswordInput id="confirm" autoComplete="new-password" value={f.confirm} onChange={set("confirm")} /></Field>
        </div>
      </Section>

      <button className="btn btn--primary btn--block" disabled={disabled}>
        {disabled ? <span className="spinner spinner--sm" /> : <UserPlus size={18} />} {step || "Create donor account"}
      </button>
    </form>
  );
}
