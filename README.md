# 🍱 FoodBridge

**Connecting surplus food with people who need it.**

FoodBridge is a food donation and redistribution platform where donors list surplus food, verified NGOs request donations, and both parties track the handover process.

The platform aims to reduce food waste and make food donation more organized, transparent, and accessible.

## 🛠️ Tech Stack

- **Frontend:** React, Vite
- **Backend:** Python, FastAPI
- **Database:** SQLAlchemy, SQLite (default), PostgreSQL, MySQL
- **API:** REST
- **Authentication:** JWT

## ✨ Features

- Food donors can list surplus food.
- Verified NGOs can request available donations.
- Admin can manage NGO approvals.
- Donation requests and handovers can be tracked.
- Role-based workflows for donors, NGOs, and admins.
- Partial food quantity allocation.
- Automatic donation expiry handling.
- Authentication and session management.
- Dashboard and donation history.

## 🚀 Getting Started

SQLite is used by default, so no separate database installation is required for the default setup. The database file `foodbridge.db` is created automatically when the application initializes.

### Prerequisites

- Python
- Node.js and npm
- Git

## ⚙️ Backend Setup

### 1. Navigate to the backend directory

```bash
cd backend
```

### 2. Create a virtual environment

```bash
python -m venv .venv
```

### 3. Activate the virtual environment

**Windows (PowerShell):**

```powershell
.venv\Scripts\Activate.ps1
```

**Windows (Command Prompt):**

```cmd
.venv\Scripts\activate.bat
```

**macOS / Linux:**

```bash
source .venv/bin/activate
```

### 4. Install dependencies

```bash
pip install -r requirements.txt
```

### 5. Configure environment variables

Copy `.env.example` to `.env` and configure the required environment variables, including `JWT_SECRET`.

**Windows:**

```powershell
Copy-Item .env.example .env
```

**macOS / Linux:**

```bash
cp .env.example .env
```

Update the environment configuration before running the application.

### 6. Start the backend server

```bash
uvicorn app.main:app --reload
```

Backend:

http://localhost:8000

Interactive API documentation:

http://localhost:8000/docs

## 💻 Frontend Setup

### 1. Navigate to the frontend directory

Open a new terminal:

```bash
cd frontend
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy `.env.example` to `.env`.

**Windows:**

```powershell
Copy-Item .env.example .env
```

**macOS / Linux:**

```bash
cp .env.example .env
```

### 4. Start the frontend

```bash
npm run dev
```

Frontend:

http://localhost:5173

> Open the frontend using `localhost` rather than `127.0.0.1` because the backend CORS configuration allows `http://localhost:5173`.

The API URL is configured through `VITE_API_BASE_URL` in `frontend/.env`. The default is:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

## 📁 Frontend Structure

```text
frontend/src/
├── components/   Reusable UI components
├── context/      Authentication context
├── hooks/        Custom hooks
├── layouts/      Public and dashboard layouts
├── pages/        Application pages
├── services/     API integration services
├── styles/       Global and component styles
└── utils/        Formatting and token utilities
```

## 🗺️ Application Routes

| Route | Description |
|---|---|
| `/` | Landing page |
| `/login` | Login |
| `/register` | Registration |
| `/app` | Dashboard |
| `/app/donations` | Donations |
| `/app/donations/new` | Create donation (donors) |
| `/app/requests` | Donation requests |
| `/app/profile` | User profile |
| `/app/admin` | Admin dashboard |

Dashboard routes require authentication. Admin and donor routes are role-specific.

## 🔄 How It Works

### Request Status

```text
pending → accepted → picked_up → completed
                    ↘ rejected
```

The backend enforces role-based permissions for request status changes.

### Donation Status

```text
available → claimed → completed
```

Donations can also expire or be cancelled.

### Partial Pickups

When a request is accepted, the remaining donation quantity is updated through an atomic SQL operation to help prevent multiple NGOs from claiming more food than is available.

### Expiry Handling

Donations that pass their expiry time are marked as expired when donation listings are loaded.

## 🗄️ Database Tables

### Users

Stores user information, roles, and verification details.

- `id`
- `name`
- `email`
- `password_hash`
- `role` — donor, NGO, or admin
- `organization`
- `registration_no`
- `verified`

### Donations

Stores food donation listings.

- `id`
- `donor_id`
- `food_type`
- `quantity`
- `remaining`
- `unit`
- `expires_at`
- `pickup_address`
- `status`

### Requests

Stores NGO donation requests.

- `id`
- `donation_id`
- `donor_id`
- `ngo_id`
- `quantity`
- `status`

## 🧪 Try the Full Workflow

1. Register using the configured `ADMIN_EMAIL` from the backend environment.
2. Register a donor account.
3. Register an NGO account.
4. Log in as admin and approve the NGO.
5. Log in as donor and create a food donation.
6. Log in as NGO and request the donation.
7. Donor accepts the request.
8. NGO marks the donation as picked up.
9. Donor confirms the handover.
10. Check the History page for each role.

## 🐘 Switching to PostgreSQL

Update `DATABASE_URL` in `backend/.env` and install the required driver.

Example:

```env
DATABASE_URL=postgresql+psycopg2://user:password@localhost:5432/foodbridge
```

Install the driver:

```bash
pip install psycopg2-binary
```

## 🐬 Switching to MySQL

Update `DATABASE_URL` in `backend/.env`.

Example:

```env
DATABASE_URL=mysql+pymysql://user:password@localhost:3306/foodbridge
```

Install the driver:

```bash
pip install pymysql
```

## 🔮 Future Improvements

- Database migrations using Alembic
- Notifications
- Automated tests using pytest
- Location-based donation filtering
- Impact statistics and analytics
- Production deployment

## 👩‍💻 Author

**Aditi Patil**

Full Stack Developer

## 📄 License

This project is developed for educational and portfolio purposes.

---

⭐ **FoodBridge — Making food donation easier and reducing food waste.**