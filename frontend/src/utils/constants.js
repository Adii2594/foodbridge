export const INDIAN_STATES = ["Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chhattisgarh","Goa","Gujarat","Haryana","Himachal Pradesh","Jharkhand","Karnataka","Kerala","Madhya Pradesh","Maharashtra","Manipur","Meghalaya","Mizoram","Nagaland","Odisha","Punjab","Rajasthan","Sikkim","Tamil Nadu","Telangana","Tripura","Uttar Pradesh","Uttarakhand","West Bengal","Andaman and Nicobar Islands","Chandigarh","Dadra and Nagar Haveli and Daman and Diu","Delhi","Jammu and Kashmir","Ladakh","Lakshadweep","Puducherry"];

export const DONOR_TYPES = [["individual", "Individual"], ["restaurant", "Restaurant"], ["hotel", "Hotel"], ["catering", "Catering business"], ["food_shop", "Food shop"], ["other", "Other"]];
export const BUSINESS_TYPES = ["restaurant", "hotel", "catering", "food_shop"];
export const ORG_TYPES = ["Trust", "Society", "Section 8 company", "Charitable foundation", "Self-help group", "Other"];
export const FOOD_CATEGORIES = [["cooked_meal", "Cooked meal"], ["bakery", "Bakery items"], ["fruits_vegetables", "Fruits and vegetables"], ["dairy", "Dairy"], ["packaged", "Packaged / sealed food"], ["beverages", "Beverages"], ["other", "Other"]];
export const PACKAGING = [["sealed_food_grade", "Sealed, food-grade"], ["covered_food_grade", "Covered food-grade container"], ["insulated_container", "Insulated container"], ["open_or_non_food_grade", "Open or not food-grade"]];
export const STORAGE = [["refrigerated", "Refrigerated"], ["hot_held", "Hot-held"], ["other", "Other"]];
export const CONDITIONS = [["good", "Good"], ["acceptable", "Acceptable"], ["poor", "Poor"]];

// Mirrors the server's screening limits (the server is the authority and enforces them)
export const COLD_MAX_C = 5;
export const HOT_MIN_C = 60;

export const FOSCOS_URL = "https://foscos.fssai.gov.in/";

export const DOC_LABEL = {
  fssai_certificate: "FSSAI certificate", ngo_registration_certificate: "NGO registration certificate",
  cert_12a: "12A certificate", cert_80g: "80G certificate", rep_id: "Representative ID",
  profile_image: "Profile image", food_image: "Food photo",
};

export const labelOf = (pairs, value) => (pairs.find(([k]) => k === value) || [])[1] || value || "–";

export const isPhone = (v) => /^\+?\d{10,13}$/.test((v || "").replace(/[\s-]/g, ""));
export const isPin = (v) => /^\d{6}$/.test((v || "").trim());
export const isFssai = (v) => /^\d{14}$/.test((v || "").replace(/\s/g, ""));
export const passwordIssue = (v) => (v.length < 8 || !/[A-Za-z]/.test(v) || !/\d/.test(v) ? "Use at least 8 characters with a letter and a number." : "");
