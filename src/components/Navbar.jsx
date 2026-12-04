import { Link, NavLink } from "react-router-dom";
import { useSettings } from "../context/SettingsContext";
import UserMenu from "./UserMenu";
import SiteSettings from "./SiteSettings";
import NotificationBell from "./NotificationBell";

export default function Navbar() {
  const { isArabic } = useSettings();

  const links = [
    { id: "home", to: "/", label: isArabic ? "الرئيسية" : "Home" },
    {
      id: "Category",
      to: "/explore",
      label: isArabic ? "التصنيفات" : "Category",
    },
    {
      id: "tours",
      to: "/tours",
      label: isArabic ? "الرحلات" : "Tours",
    },
    {
  id: "guides",
  to: "/guides",
  label: isArabic ? "المرشدون السياحيون" : "Guides",
},
    
  ];

  return (
    <header className="navbar">
      <div className="container">
        <Link to="/" className="logo">
          <img
            className="logo-light"
            src="/images/logo-light.png"
            alt="Sindibad"
          />
          <img
            className="logo-dark"
            src="/images/logo-dark.png"
            alt="Sindibad"
          />
        </Link>

        <nav
          className="nav-links"
          aria-label={isArabic ? "القائمة الرئيسية" : "Main navigation"}
        >
          {links.map((link) => (
            <NavLink key={link.id} to={link.to} end={link.to === "/"}>
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="nav-actions">
          <SiteSettings />

          <NotificationBell />
          <UserMenu />

          <Link to="/register" className="btn btn-amber">
            {isArabic ? "ابدأ رحلتك" : "Start Your Journey"}
          </Link>
        </div>
      </div>
    </header>
  );
}
