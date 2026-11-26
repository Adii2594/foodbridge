import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export default function PasswordInput({ id, value, onChange, autoComplete, placeholder }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="password">
      <input id={id} type={visible ? "text" : "password"} value={value} onChange={onChange}
        autoComplete={autoComplete} placeholder={placeholder} />
      <button type="button" className="password__toggle" onClick={() => setVisible(!visible)}
        aria-label={visible ? "Hide password" : "Show password"}>
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}
