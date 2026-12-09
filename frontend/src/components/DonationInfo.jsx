import SecureImage from "./SecureImage";
import StatusBadge from "./StatusBadge";
import { COLD_MAX_C, FOOD_CATEGORIES, PACKAGING, STORAGE, labelOf } from "../utils/constants";
import { formatDateTime, formatQty } from "../utils/format";

export function hoursSince(iso) {
  if (!iso) return null;
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso)) / 60000));
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

// Read-only view of everything a reviewer or NGO needs to judge a donation
export default function DonationInfo({ d, showDonor = true }) {
  const rows = [
    ["Status", <StatusBadge status={d.status} />],
    showDonor && ["Donor", `${d.donorName}${d.donorType ? ` · ${labelOf([["individual", "Individual"], ["restaurant", "Restaurant"], ["hotel", "Hotel"], ["catering", "Caterer"], ["food_shop", "Food shop"], ["other", "Other"]], d.donorType)}` : ""}`],
    showDonor && d.donorVerification && ["Donor verification", <StatusBadge status={d.donorVerification} />],
    showDonor && d.donorScore && ["Donor reliability", `${d.donorScore.score} / 100 (${d.donorScore.label}). A score never guarantees that this donation is safe.`],
    ["Category", labelOf(FOOD_CATEGORIES, d.foodCategory)],
    ["Diet", d.dietType === "veg" ? "Vegetarian" : d.dietType === "non_veg" ? "Non-vegetarian" : "–"],
    ["Quantity", `${formatQty(d.quantity)} ${d.unit}${d.mealsCount ? ` · about ${d.mealsCount} meals` : ""}`],
    ["Prepared", d.preparedAt ? `${formatDateTime(d.preparedAt)} (${hoursSince(d.preparedAt)} ago)` : "–"],
    ["Use by", formatDateTime(d.expiresAt)],
    ["Storage", `${labelOf(STORAGE, d.storageMethod)}${d.storageTempC != null ? ` at ${d.storageTempC}°C` : ""}`],
    ["Packaging", labelOf(PACKAGING, d.packaging)],
    ["Allergens", d.allergens || "–"],
    ["Handling", d.handlingInfo || "–"],
    ["Transport / delivery", d.transportInfo || "–"],
    ["Pickup address", d.pickupAddress],
    ["Notes", d.description || "None"],
  ].filter(Boolean);

  return (
    <div className="donation-info">
      <SecureImage docId={d.imageId} alt={`Photo of ${d.foodType}`} className="donation-info__img" />
      <p className="muted donation-info__caution">A photo shows how the food looked when listed. It doesn't show that the food is safe.</p>
      <dl className="details">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      {d.reviewNote && <p className="notice-box"><strong>Admin note:</strong> {d.reviewNote}</p>}
    </div>
  );
}

export { COLD_MAX_C };
