import { Link } from "react-router-dom";
import Alert from "./Alert";

// Banner shown on dashboards until a business donor or NGO is verified
export default function VerificationNotice({ user }) {
  if (!user.needsVerification || user.verificationStatus === "approved") return null;
  const profilePath = `/${user.role}/profile`;
  const texts = {
    not_submitted: "Upload your registration documents and submit them for verification.",
    pending: "Your documents are with an admin for review.",
    needs_info: "The admin asked for more information. Check your profile for their note.",
    rejected: "Your verification was rejected. Review the note in your profile and resubmit.",
  };
  const who = user.role === "ngo" ? "You can browse food, but requesting unlocks once you're verified." : "You can prepare and submit donations, but they're released to NGOs only after your FSSAI verification is approved.";
  return (
    <Alert tone={user.verificationStatus === "rejected" ? "error" : "warning"} className="mb">
      <strong>Verification: {user.verificationStatus.replace("_", " ")}.</strong> {texts[user.verificationStatus]} {who}{" "}
      <Link to={profilePath}>Open verification</Link>
    </Alert>
  );
}
