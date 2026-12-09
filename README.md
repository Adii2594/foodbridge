# FoodBridge

Food donation platform: donors list surplus food, verified NGOs collect it, and admins verify partners and screen every donation.

**Stack:** React (Vite, React Router) · Python (FastAPI, SQLAlchemy) · SQLite by default (PostgreSQL / MySQL via `DATABASE_URL`) · JWT auth with role-based access (donor / ngo / admin)

## Install and run

Prerequisites: Python 3.10+, Node.js 18+.

```bash
# Terminal 1: backend
cd backend
python -m venv .venv && source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                   # set JWT_SECRET
python create_admin.py admin@example.com "Admin Name"  # asks for a password
uvicorn app.main:app --reload                          # http://127.0.0.1:8000/docs

# Terminal 2: frontend
cd frontend
npm install
cp .env.example .env
npm run dev                                            # open http://localhost:5173
```

Open the site as `localhost:5173` (the backend's CORS list allows that origin).

### Upgrading an existing database
Start the backend as usual. On startup it creates new tables, **adds the new columns to existing tables** and maps legacy values (`picked_up` → `collected`, `claimed` → `accepted`, unverified NGOs → "not submitted"). Nothing is dropped or deleted. Back up `foodbridge.db` first if the data matters.

## Pages
- Public: `/` Home · `/about` · `/how-it-works` · `/contact` · `/signin` (Login and Register tabs; `?tab=register&role=donor|ngo`)
- Donor: `/donor` · `/donor/donate` · `/donor/donations` · `/donor/profile` · `/donor/settings`
- NGO: `/ngo` · `/ngo/available` · `/ngo/requests` · `/ngo/handovers` · `/ngo/profile` · `/ngo/settings`
- Admin: `/admin` · `/admin/donors` · `/admin/ngos` · `/admin/donor-verification` · `/admin/ngo-verification` · `/admin/food-verification` · `/admin/donations` · `/admin/requests` · `/admin/handovers` · `/admin/feedback` · `/admin/reports`

## Food safety model (three checkpoints)
1. **Donor submission:** a donation can't be submitted without preparation and use-by times, storage method (and temperature for cold/hot holding), packaging, allergens, handling and transport notes, and a photo. Cold-held food above 5 °C, hot-held food below 60 °C, open/non-food-grade packaging and expired food are blocked (limits live in `backend/app/config.py`: confirm them against current FSSAI guidance).
2. **Admin review:** checklist-based approve / reject / request information / hold, then a separate "release to NGOs" step. Business donors must have approved FSSAI verification before release.
3. **NGO inspection at pickup:** packaging, appearance, labels, storage/transport; accept or reject with a reason. Food marked "poor" or without labels can't be accepted.

Approval is **screening, not certification**. A photo is not proof of safety. A donor's reliability score (0 to 100, with a visible breakdown) never replaces per-donation screening.

## Verification
- Business donors (restaurant, hotel, catering, food shop) submit an FSSAI number and certificate; NGOs submit a registration certificate (12A, 80G, representative ID optional).
- Entering a number never verifies anything: an admin must confirm they reviewed the documents. Admins can cross-check on the official FSSAI FoSCoS portal (https://foscos.fssai.gov.in/). **There is no direct FSSAI API integration.**
- Every submission and decision is kept as history (`verifications` table).

## Database
Existing tables kept and extended: `users`, `donations`, `requests`. New: `donor_profiles`, `ngo_profiles`, `documents`, `verifications`, `food_quality_reviews`, `food_handovers`, `ngo_feedback`, `notifications`, `audit_logs`, `contact_messages`.
(`donations` = food donations and `requests` = food requests; the original table names were kept so existing data stays in place. Donor and NGO verification share the `verifications` table, split by `kind`.)

## Uploaded files
Stored in `backend/uploads/` (git-ignored) under random names. File type is checked from the file's contents, size limits are 5 MB (images) / 8 MB (documents), and files are served only through `GET /files/{id}` to the owner, admins, or (for food photos) NGOs allowed to see that donation.

## Known limits
- Password reset by email isn't implemented (no email service); an admin can promote/reset via `create_admin.py`.
- One NGO receives a whole donation (the earlier partial-quantity pickups were retired to fit the new status lifecycle).
- Landing-page statistics are illustrative until a public stats endpoint is added.
- Use Alembic for future schema changes beyond adding columns.
