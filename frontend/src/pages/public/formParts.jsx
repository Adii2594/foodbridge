import Field from "../../components/Field";
import { INDIAN_STATES } from "../../utils/constants";

export function Section({ title, hint, children }) {
  return (
    <fieldset className="fs">
      <legend>{title}</legend>
      {hint && <p className="muted fs__hint">{hint}</p>}
      <div className="form">{children}</div>
    </fieldset>
  );
}

export function AddressFields({ f, set, errors }) {
  return (
    <>
      <div className="form__row">
        <Field label="State" htmlFor="state" error={errors.state}>
          <select id="state" value={f.state} onChange={set("state")}>
            <option value="">Select a state</option>
            {INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </Field>
        <Field label="City" htmlFor="city" error={errors.city}><input id="city" autoComplete="address-level2" value={f.city} onChange={set("city")} /></Field>
      </div>
      <Field label="Full address" htmlFor="address" error={errors.address}><input id="address" autoComplete="street-address" value={f.address} onChange={set("address")} /></Field>
      <Field label="PIN code" htmlFor="pinCode" error={errors.pinCode}><input id="pinCode" inputMode="numeric" maxLength={6} autoComplete="postal-code" value={f.pinCode} onChange={set("pinCode")} /></Field>
    </>
  );
}

export const scrollToFirstError = () =>
  requestAnimationFrame(() => document.querySelector(".field--error")?.scrollIntoView({ block: "center", behavior: "smooth" }));
