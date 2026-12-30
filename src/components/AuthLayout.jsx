import { Outlet, useLocation } from "react-router-dom";
import "./AuthLayout.css";

export default function AuthLayout() {
  const { pathname } = useLocation();
  const isRegister = pathname === "/register";

  return (
    <div className="auth-layout">
      <div
        key={pathname}
        className={`auth-screen ${isRegister ? "auth-screen--register" : ""}`}
      >
        <Outlet />
      </div>
    </div>
  );
}
