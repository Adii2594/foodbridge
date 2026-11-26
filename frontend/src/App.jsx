import { Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import PublicLayout from "./layouts/PublicLayout";
import DashboardLayout from "./layouts/DashboardLayout";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Donations from "./pages/Donations";
import AddDonation from "./pages/AddDonation";
import Requests from "./pages/Requests";
import Profile from "./pages/Profile";
import Admin from "./pages/Admin";
import NotFound from "./pages/NotFound";

// Admins have no donor/NGO overview, so send them straight to approvals
function DashboardHome() {
  const { user } = useAuth();
  return user.role === "admin" ? <Navigate to="/app/admin" replace /> : <Dashboard />;
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
        </Route>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route path="/app" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
          <Route index element={<DashboardHome />} />
          <Route path="donations" element={<Donations />} />
          <Route path="donations/new" element={<ProtectedRoute roles={["donor"]}><AddDonation /></ProtectedRoute>} />
          <Route path="requests" element={<ProtectedRoute roles={["donor", "ngo"]}><Requests /></ProtectedRoute>} />
          <Route path="profile" element={<Profile />} />
          <Route path="admin" element={<ProtectedRoute roles={["admin"]}><Admin /></ProtectedRoute>} />
        </Route>

        <Route element={<PublicLayout />}>
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}
