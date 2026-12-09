import os

UPLOAD_DIR = os.getenv("UPLOAD_DIR", "./uploads")
MAX_IMAGE_BYTES = 5 * 1024 * 1024
MAX_DOC_BYTES = 8 * 1024 * 1024

# Commonly used holding limits for screening. These are guidance values, not a legal
# certification: confirm them against current FSSAI guidance and adjust here.
COLD_MAX_C = 5.0
HOT_MIN_C = 60.0

FOSCOS_URL = "https://foscos.fssai.gov.in/"
BUSINESS_DONOR_TYPES = {"restaurant", "hotel", "catering", "food_shop"}
