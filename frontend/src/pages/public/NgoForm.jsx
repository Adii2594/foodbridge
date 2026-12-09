import { useState } from "react";
import { UserPlus } from "lucide-react";
import Field from "../../components/Field";
import FileField from "../../components/FileField";
import PasswordInput from "../../components/PasswordInput";
import { ORG_TYPES, isPhone, isPin, passwordIssue } from "../../utils/constants";
import { isEmail } from "../../utils/format";
import { AddressFields, Section, scrollToFirstError } from "./formParts";

const EMPTY = { orgName: "", registrationNumber: "", orgType: "", email: "", contactNumber: "", name: "", repDesignation: "", repMobile: "",
  state: "", city: "", address: "", pinCode: "", description: "", areasServed: "", capacity: "", password: "", confirm: "" };

export default function NgoForm({ onSubmit, disabled, step }) {
  const [f, setF] = useState(EMPTY);
  const [files, setFiles] = useState({ reg: null, a12: null, g80: null, rep: null });
  const [errors, setErrors] = useState({});
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const setFile = (k) => (file) => setFiles({ ...files, [k]: file });

  function validate() {
    const e = {};
    if (f.orgName.trim().length < 2) e.orgName = "Enter your organization's name.";
    if (f.registrationNumber.trim().length < 3) e.registrationNumber = "Enter your NGO registration number.";
    if (!f.orgType) e.orgType = "Choose an organization type.";
    if (!isEmail(f.email.trim())) e.email = "Enter a valid official email address.";
    if (!isPhone(f.contactNumber)) e.contactNumber = "Enter a valid contact number (10 to 13 digits).";
    if (f.name.trim().length < 2) e.name = "Enter the representative's full name.";
    if (!f.repDesignation.trim()) e.repDesignation = "Enter the representative's designation.";
    if (!isPhone(f.repMobile)) e.repMobile = "Enter a valid mobile number.";
    if (!f.state) e.state = "Select your state.";
    if (!f.city.trim()) e.city = "Enter your city.";
    if (f.address.trim().length < 5) e.address = "Enter your full address.";
    if (!isPin(f.pinCode)) e.pinCode = "PIN code must be 6 digits.";
    if (!files.reg) e.reg = "Upload your NGO registration certificate.";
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
    onSubmit({ payload: { role: "ngo", ...rest }, needsVerification: true,
      uploads: [["ngo_registration_certificate", files.reg], ["cert_12a", files.a12], ["cert_80g", files.g80], ["rep_id", files.rep]] });
  }

  return (
    <form onSubmit={submit} noValidate className="form">
      <Section title="Organization information" hint="Your account stays pending until an administrator verifies your documents.">
        <Field label="NGO / organization name" htmlFor="orgName" error={errors.orgName}><input id="orgName" value={f.orgName} onChange={set("orgName")} /></Field>
        <div className="form__row">
          <Field label="NGO registration number" htmlFor="registrationNumber" error={errors.registrationNumber}><input id="registrationNumber" value={f.registrationNumber} onChange={set("registrationNumber")} /></Field>
          <Field label="Organization type" htmlFor="orgType" error={errors.orgType}>
            <select id="orgType" value={f.orgType} onChange={set("orgType")}><option value="">Select a type</option>{ORG_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
          </Field>
        </div>
        <div className="form__row">
          <Field label="Official email address" htmlFor="email" error={errors.email} hint="You'll use this to sign in."><input id="email" type="email" autoComplete="email" value={f.email} onChange={set("email")} /></Field>
          <Field label="Contact number" htmlFor="contactNumber" error={errors.contactNumber}><input id="contactNumber" type="tel" value={f.contactNumber} onChange={set("contactNumber")} /></Field>
        </div>
      </Section>

      <Section title="Representative information">
        <Field label="Representative full name" htmlFor="name" error={errors.name}><input id="name" autoComplete="name" value={f.name} onChange={set("name")} /></Field>
        <div className="form__row">
          <Field label="Designation" htmlFor="repDesignation" error={errors.repDesignation}><input id="repDesignation" value={f.repDesignation} onChange={set("repDesignation")} /></Field>
          <Field label="Representative mobile number" htmlFor="repMobile" error={errors.repMobile}><input id="repMobile" type="tel" value={f.repMobile} onChange={set("repMobile")} /></Field>
        </div>
      </Section>

      <Section title="Address"><AddressFields f={f} set={set} errors={errors} /></Section>

      <Section title="Verification documents" hint="An admin reviews these. Keep files under 8 MB.">
        <FileField id="reg" label="NGO registration certificate" required file={files.reg} onChange={setFile("reg")} error={errors.reg} />
        <FileField id="a12" label="12A certificate" file={files.a12} onChange={setFile("a12")} />
        <FileField id="g80" label="80G certificate" file={files.g80} onChange={setFile("g80")} />
        <FileField id="rep" label="Authorized representative ID" file={files.rep} onChange={setFile("rep")} />
      </Section>

      <Section title="About your organization (optional)">
        <Field label="Organization description" htmlFor="description"><textarea id="description" rows={3} value={f.description} onChange={set("description")} /></Field>
        <Field label="Areas served" htmlFor="areasServed"><input id="areasServed" value={f.areasServed} onChange={set("areasServed")} placeholder="Neighbourhoods, districts or cities" /></Field>
        <Field label="Estimated food distribution capacity" htmlFor="capacity"><input id="capacity" value={f.capacity} onChange={set("capacity")} placeholder="e.g. 300 meals per day" /></Field>
      </Section>

      <Section title="Password">
        <div className="form__row">
          <Field label="Password" htmlFor="password" error={errors.password}><PasswordInput id="password" autoComplete="new-password" value={f.password} onChange={set("password")} /></Field>
          <Field label="Confirm password" htmlFor="confirm" error={errors.confirm}><PasswordInput id="confirm" autoComplete="new-password" value={f.confirm} onChange={set("confirm")} /></Field>
        </div>
      </Section>

      <button className="btn btn--primary btn--block" disabled={disabled}>
        {disabled ? <span className="spinner spinner--sm" /> : <UserPlus size={18} />} {step || "Create NGO account"}
      </button>
    </form>
  );
}
