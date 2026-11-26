# FoodBridge

Food donation platform: donors list surplus food, verified NGOs request it, everyone tracks the handover.

**Stack:** React (Vite) · Python (FastAPI) · SQL via SQLAlchemy (SQLite by default; PostgreSQL or MySQL supported) · REST + JWT

## Run it

No database install needed: SQLite creates `foodbridge.db` automatically on first run.

### Backend
```bash
cd backend
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                # then edit JWT_SECRET
uvicorn app.main:app --reload
```
API: http://localhost:8000 · interactive docs: http://localhost:8000/docs

### Frontend
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
App: http://localhost:5173 (open it as `localhost`, not `127.0.0.1`: the backend's CORS list allows `http://localhost:5173`).

The API address comes from `VITE_API_BASE_URL` in `frontend/.env` (default `http://127.0.0.1:8000`).

## Frontend structure
```
frontend/src/
├── components/   reusable UI (Navbar, Sidebar, DonationCard, Modal, Alert, ...)
├── context/      AuthContext: login, register, logout, session restore
├── hooks/        useAsync: loading / error / reload for API calls
├── layouts/      PublicLayout (website) and DashboardLayout (sidebar app)
├── pages/        Home, Login, Register, Dashboard, Donations, AddDonation, Requests, Profile, Admin
├── services/     api.js (axios + token + errors) and one service per backend area
├── styles/       global.css, components.css, pages.css
└── utils/        formatting helpers and token storage
```

Routes: `/` landing, `/login`, `/register`, then (login required) `/app` overview, `/app/donations`, `/app/donations/new` (donors), `/app/requests`, `/app/profile`, `/app/admin` (admin).

## Switching to PostgreSQL or MySQL
Change `DATABASE_URL` in `backend/.env` and install the driver. The code stays the same.
- PostgreSQL: `postgresql+psycopg2://user:password@localhost:5432/foodbridge` (`pip install psycopg2-binary`)
- MySQL: `mysql+pymysql://user:password@localhost:3306/foodbridge` (`pip install pymysql`)

## Tables
- `users`: id, name, email, password_hash, role (donor/ngo/admin), organization, registration_no, verified
- `donations`: id, donor_id → users, food_type, quantity, remaining, unit, expires_at, pickup_address, status
- `requests`: id, donation_id → donations, donor_id → users, ngo_id → users, quantity, status

## Try the full flow
1. Register with the `ADMIN_EMAIL` from `.env` (becomes admin).
2. Register a **donor** and an **NGO** (second browser or private window).
3. Admin: approve the NGO under "NGO approvals".
4. Donor: list food. NGO: request it. Donor: accept, then NGO: mark picked up, then donor: confirm handover.
5. Check the History page for each role.

## How it works
- **Request status:** pending → accepted → picked_up → completed (or rejected). The server enforces who can do each step.
- **Donation status:** available → claimed (all quantity allocated) → completed. Also expired and cancelled.
- **Partial pickups:** accepting a request subtracts from the remaining quantity in a single atomic SQL UPDATE, so two NGOs can't over-claim.
- **Expiry:** listings past their expiry time are marked expired whenever the list is loaded.

## Next steps
Alembic migrations, notifications, pytest tests, location filtering, impact stats, deployment.
