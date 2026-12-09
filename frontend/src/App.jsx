import { Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, homePathFor, useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import DashboardLayout from "./layouts/DashboardLayout";
import PublicLayout from "./layouts/PublicLayout";
import Home from "./pages/public/Home";
import About from "./pages/public/About";
import HowItWorks from "./pages/public/HowItWorks";
import Contact from "./pages/public/Contact";
import SignIn from "./pages/public/SignIn";
import NotFound from "./pages/public/NotFound";
import Profile from "./pages/shared/Profile";
import Settings from "./pages/shared/Settings";
import Notifications from "./pages/shared/Notifications";
import DonorDashboard from "./pages/donor/DonorDashboard";
import DonateFood from "./pages/donor/DonateFood";
import MyDonations from "./pages/donor/MyDonations";
import NgoDashboard from "./pages/ngo/NgoDashboard";
import AvailableFood from "./pages/ngo/AvailableFood";
import MyRequests from "./pages/ngo/MyRequests";
import Handovers from "./pages/ngo/Handovers";
import AdminDashboard from "./pages/admin/AdminDashboard";
import ManageUsers from "./pages/admin/ManageUsers";
import Verification from "./pages/admin/Verification";
import FoodVerification from "./pages/admin/FoodVerification";
import ManageDonations from "./pages/admin/ManageDonations";
import ManageRequests from "./pages/admin/ManageRequests";
import AdminHandovers from "./pages/admin/AdminHandovers";
import AdminFeedback from "./pages/admin/AdminFeedback";
import Reports from "./pages/admin/Reports";

// Old /app links and bookmarks land on the right dashboard
function AppRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  return <Navigate to={user ? homePathFor(user) : "/signin"} replace />;
}

const dashboard = (role) => <ProtectedRoute roles={[role]}><DashboardLayout /></ProtectedRoute>;

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          <Route path="about" element={<About />} />
          <Route path="how-it-works" element={<HowItWorks />} />
          <Route path="contact" element={<Contact />} />
        </Route>
        <Route path="/signin" element={<SignIn />} />
        <Route path="/login" element={<Navigate to="/signin" replace />} />
        <Route path="/register" element={<Navigate to="/signin?tab=register" replace />} />
        <Route path="/app/*" element={<AppRedirect />} />

        <Route path="/donor" element={dashboard("donor")}>
          <Route index element={<DonorDashboard />} />
          <Route path="donate" element={<DonateFood />} />
          <Route path="donations" element={<MyDonations />} />
          <Route path="profile" element={<Profile />} />
          <Route path="settings" element={<Settings />} />
          <Route path="notifications" element={<Notifications />} />
        </Route>

        <Route path="/ngo" element={dashboard("ngo")}>
          <Route index element={<NgoDashboard />} />
          <Route path="available" element={<AvailableFood />} />
          <Route path="requests" element={<MyRequests />} />
          <Route path="handovers" element={<Handovers />} />
          <Route path="profile" element={<Profile />} />
          <Route path="settings" element={<Settings />} />
          <Route path="notifications" element={<Notifications />} />
        </Route>

        <Route path="/admin" element={dashboard("admin")}>
          <Route index element={<AdminDashboard />} />
          <Route path="donors" element={<ManageUsers role="donor" />} />
          <Route path="ngos" element={<ManageUsers role="ngo" />} />
          <Route path="donor-verification" element={<Verification kind="donor_fssai" />} />
          <Route path="ngo-verification" element={<Verification kind="ngo_registration" />} />
          <Route path="food-verification" element={<FoodVerification />} />
          <Route path="donations" element={<ManageDonations />} />
          <Route path="requests" element={<ManageRequests />} />
          <Route path="handovers" element={<AdminHandovers />} />
          <Route path="feedback" element={<AdminFeedback />} />
          <Route path="reports" element={<Reports />} />
          <Route path="notifications" element={<Notifications />} />
        </Route>

        <Route element={<PublicLayout />}><Route path="*" element={<NotFound />} /></Route>
      </Routes>
    </AuthProvider>
  );
}
