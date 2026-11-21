import { Link } from "react-router-dom";
import { SITE } from "../lib/content";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__top">
          <div>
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
            <p className="footer__about">
              Барбершоп на Покровке с 2018 года: четыре мастера, ножницы и опасная
              бритва, кофе и разговоры без спешки.
            </p>
          </div>

          <div>
            <h2 className="footer__title">Разделы</h2>
            <ul className="footer__list">
              <li>
                <Link to="/catalog">Услуги и цены</Link>
              </li>
              <li>
                <Link to="/masters">Мастера</Link>
              </li>
              <li>
                <Link to="/booking">Онлайн-запись</Link>
              </li>
              <li>
                <Link to="/about">О барбершопе</Link>
              </li>
              <li>
                <Link to="/contacts">Контакты</Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="footer__title">Услуги</h2>
            <ul className="footer__list">
              <li>
                <Link to="/catalog/haircut">Стрижка</Link>
              </li>
              <li>
                <Link to="/catalog/beard">Борода</Link>
              </li>
              <li>
                <Link to="/catalog/complex">Комплекс</Link>
              </li>
              <li>
                <Link to="/catalog/shave">Королевское бритьё</Link>
              </li>
              <li>
                <Link to="/catalog/care">Уход и камуфляж</Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="footer__title">Контакты</h2>
            <ul className="footer__list">
              <li>
                <a href={SITE.phoneHref}>{SITE.phone}</a>
              </li>
              <li>
                <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
              </li>
              <li>
                <span>{SITE.address}</span>
              </li>
              <li>
                <span>{SITE.hours}</span>
              </li>
              <li>
                <Link to="/account">Личный кабинет</Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer__bottom">
          <div className="footer__socials">
            <a className="footer__social" href="https://t.me/" target="_blank" rel="noreferrer" aria-label="Telegram">
              TG
            </a>
            <a className="footer__social" href="https://vk.com/" target="_blank" rel="noreferrer" aria-label="ВКонтакте">
              VK
            </a>
            <a className="footer__social" href="https://youtube.com/" target="_blank" rel="noreferrer" aria-label="YouTube">
              YT
            </a>
          </div>
          <p className="footer__copyright">
            © {new Date().getFullYear()} «Чоп-Топ». Стрижки, борода и опасная бритва.
          </p>
        </div>
      </div>
    </footer>
  );
}
