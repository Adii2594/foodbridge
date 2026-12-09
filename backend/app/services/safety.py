"""Food-safety screening rules. These check that essential information is present and plausible.

They do NOT certify food as safe: that needs qualified human review and, at pickup, inspection.
"""
from ..config import COLD_MAX_C, HOT_MIN_C
from ..db import utcnow

REQUIRED = [
    ("food_type", "food name"), ("food_category", "food category"), ("quantity", "quantity"),
    ("meals_count", "number of meals"), ("diet_type", "vegetarian / non-vegetarian"),
    ("prepared_at", "preparation date and time"), ("expires_at", "use-by time"),
    ("allergens", "allergen information (write “None known” if there are none)"),
    ("packaging", "packaging condition"), ("storage_method", "storage method"),
    ("transport_info", "transportation / delivery information"), ("handling_info", "food handling information"),
    ("pickup_address", "pickup address"), ("image_doc_id", "a photo of the actual food"),
]


def safety_gaps(d) -> list[str]:
    gaps = []
    for attr, label in REQUIRED:
        v = getattr(d, attr, None)
        if v is None or (isinstance(v, str) and not v.strip()) or (attr == "quantity" and not v):
            gaps.append(f"Missing: {label}")
    if gaps:
        return gaps  # don't judge details until the essentials are present

    now = utcnow()
    if d.prepared_at > now:
        gaps.append("Preparation time is in the future")
    if d.expires_at <= now:
        gaps.append("The use-by time has already passed")
    if d.expires_at <= d.prepared_at:
        gaps.append("The use-by time must be after the preparation time")
    if d.packaging == "open_or_non_food_grade":
        gaps.append("Food must be in clean, food-grade, covered or sealed packaging")
    if d.storage_method == "refrigerated":
        if d.storage_temp_c is None:
            gaps.append("Record the storage temperature for refrigerated food")
        elif d.storage_temp_c > COLD_MAX_C:
            gaps.append(f"Cold-held food must be at or below {COLD_MAX_C:g}°C (recorded {d.storage_temp_c:g}°C)")
    elif d.storage_method == "hot_held":
        if d.storage_temp_c is None:
            gaps.append("Record the holding temperature for hot food")
        elif d.storage_temp_c < HOT_MIN_C:
            gaps.append(f"Hot-held food must be at or above {HOT_MIN_C:g}°C (recorded {d.storage_temp_c:g}°C)")
    elif len((d.handling_info or "").strip()) < 20:
        gaps.append("For 'other' storage, explain exactly how the food was stored in the handling information")
    if len((d.transport_info or "").strip()) < 10:
        gaps.append("Describe how the food will be transported or handed over")
    if len((d.handling_info or "").strip()) < 10:
        gaps.append("Describe how the food was handled (who prepared it, hygiene, covering)")
    return gaps
