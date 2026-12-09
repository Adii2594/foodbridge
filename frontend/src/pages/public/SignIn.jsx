import { useState } from "react";
import { Navigate, useLocation, useSearchParams } from "react-router-dom";
import AuthShell from "../../components/AuthShell";
import { homePathFor, useAuth } from "../../context/AuthContext";
import LoginForm from "./LoginForm";
import RegisterForm from "./RegisterForm";

export default function SignIn() {
  const { user } = useAuth();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const [busy, setBusy] = useState(false); // stays on this page while documents upload after registration
  const tab = params.get("tab") === "register" ? "register" : "login";

  if (user && !busy) return <Navigate to={location.state?.from || homePathFor(user)} replace />;

  const go = (t) => setParams(t === "register" ? { tab: "register" } : {});

  return (
    <AuthShell title={tab === "login" ? "Welcome back" : "Create your account"} subtitle={tab === "login" ? "Sign in to manage donations and requests." : "Join FoodBridge as a donor or an NGO."} wide={tab === "register"}>
      <div className="tabs tabs--auth" role="tablist" aria-label="Sign in or register">
        <button role="tab" aria-selected={tab === "login"} className={tab === "login" ? "is-active" : ""} onClick={() => go("login")}>Login</button>
        <button role="tab" aria-selected={tab === "register"} className={tab === "register" ? "is-active" : ""} onClick={() => go("register")}>Register</button>
      </div>
      {tab === "login" ? <LoginForm onRegister={() => go("register")} /> : <RegisterForm initialRole={params.get("role")} setBusy={setBusy} />}
    </AuthShell>
  );
}
