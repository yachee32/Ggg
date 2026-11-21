import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { SITE } from "../lib/content";
import { initials } from "../lib/format";

const navItems = [
  { to: "/", label: "Главная" },
  { to: "/catalog", label: "Услуги и цены" },
  { to: "/masters", label: "Мастера" },
  { to: "/about", label: "О барбершопе" },
  { to: "/contacts", label: "Контакты" },
];

export default function Header() {
  const [open, setOpen] = useState(false);
  const headerRef = useRef(null);
  const { pathname } = useLocation();
  const { client } = useAuth();

  const isActive = (to) => (to === "/" ? pathname === "/" : pathname.startsWith(to));

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    const onClick = (event) => {
      if (headerRef.current && !headerRef.current.contains(event.target)) setOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth > 960) setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("click", onClick);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("click", onClick);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <header className={`header${open ? " is-open" : ""}`} ref={headerRef}>
      <div className="container header__inner">
        <Link className="logo" to="/" aria-label="Чоп-Топ — на главную">
          <span className="logo__mark" aria-hidden="true">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="6" cy="6" r="2.6" />
              <circle cx="6" cy="18" r="2.6" />
              <path d="M8.4 7.6 20 18M8.4 16.4 20 6" />
            </svg>
          </span>
          <span className="logo__text">
            ЧОП-ТОП
            <span className="logo__sub">барбершоп</span>
          </span>
        </Link>

        <nav className="nav" aria-label="Основная навигация">
          <ul className="nav__list">
            {navItems.map((item) => (
              <li key={item.to}>
                <Link
                  className="nav__link"
                  to={item.to}
                  aria-current={isActive(item.to) ? "page" : undefined}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="header__actions">
          <a className="header__phone" href={SITE.phoneHref}>
            {SITE.phone}
          </a>
          <Link
            className={`header__account${client ? " is-authenticated" : ""}`}
            to={client ? "/account" : "/login"}
            title={client ? "Личный кабинет" : "Войти в аккаунт"}
          >
            <span className="header__account-icon" aria-hidden="true">
              {client ? initials(client.name) : (
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4.5 21c.8-4 3.7-6 7.5-6s6.7 2 7.5 6" />
                </svg>
              )}
            </span>
            <span className="header__account-text">
              {client ? client.name.split(" ")[0] : "Войти"}
            </span>
          </Link>
          <Link className="btn btn--gold btn--sm" to="/booking">
            Записаться
          </Link>
          <button
            className="burger"
            type="button"
            aria-label={open ? "Закрыть меню" : "Открыть меню"}
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </div>
    </header>
  );
}
