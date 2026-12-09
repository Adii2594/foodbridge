import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Building2, Utensils } from "lucide-react";
import Alert from "../../components/Alert";
import { homePathFor, useAuth } from "../../context/AuthContext";
import { getErrorMessage, uploadFile } from "../../services/api";
import { verificationService } from "../../services";
import { DOC_LABEL } from "../../utils/constants";
import DonorForm from "./DonorForm";
import NgoForm from "./NgoForm";

const ROLES = [
  { value: "donor", title: "Donor", text: "Individual, restaurant, hotel, caterer or food shop with surplus food.", icon: Utensils },
  { value: "ngo", title: "NGO", text: "A registered organization that collects and distributes food.", icon: Building2 },
];

export default function RegisterForm({ initialRole, setBusy }) {
  const { register, refresh } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState(["donor", "ngo"].includes(initialRole) ? initialRole : null);
  const [apiError, setApiError] = useState("");
  const [step, setStep] = useState("");

  // 1) create the account  2) upload documents  3) submit them for verification  4) enter the app
  async function complete({ payload, uploads, needsVerification }) {
    setApiError("");
    setBusy(true);
    try {
      setStep("Creating your account…");
      await register(payload);
    } catch (err) {
      setApiError(getErrorMessage(err));
      setBusy(false);
      setStep("");
      return;
    }

    let notice = "";
    try {
      for (const [type, file] of uploads) {
        if (!file) continue;
        setStep(`Uploading ${DOC_LABEL[type].toLowerCase()}…`);
        await uploadFile(type, file);
      }
      if (needsVerification) {
        setStep("Submitting for verification…");
        await verificationService.submit();
      }
    } catch (err) {
      notice = `Your account was created, but one step failed: ${getErrorMessage(err)} Finish it from your profile.`;
    }

    try {
      const user = await refresh();
      navigate(needsVerification ? `${homePathFor(user)}/profile` : homePathFor(user), { replace: true, state: { notice } });
    } catch {
      setApiError("Your account was created. Please sign in to continue.");
      setBusy(false);
      setStep("");
    }
  }

  const props = { onSubmit: complete, disabled: Boolean(step), step };

  return (
    <>
      {apiError && <Alert tone="error">{apiError}</Alert>}
      {!role ? (
        <div className="role-pick" role="radiogroup" aria-label="I am registering as">
          {ROLES.map(({ value, title, text, icon: Icon }) => (
            <button type="button" key={value} role="radio" aria-checked={false} onClick={() => setRole(value)}>
              <Icon size={22} /><strong>{title}</strong><span>{text}</span>
            </button>
          ))}
        </div>
      ) : (
        <>
          <p className="role-chosen">Registering as <strong>{role === "donor" ? "a Donor" : "an NGO"}</strong>
            {!step && <button type="button" className="link-btn" onClick={() => setRole(null)}>Change</button>}
          </p>
          {role === "donor" ? <DonorForm {...props} /> : <NgoForm {...props} />}
        </>
      )}
    </>
  );
}
