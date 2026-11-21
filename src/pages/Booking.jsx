import { Link, useSearchParams } from "react-router-dom";
import BookingForm from "../components/BookingForm";
import usePageMeta from "../hooks/usePageMeta";
import { SITE } from "../lib/content";

export default function Booking() {
  const [params] = useSearchParams();
  const initialService = params.get("service") ?? "";
  const initialMaster = params.get("master") ?? "";

  usePageMeta(
    "Онлайн-запись — барбершоп «Чоп-Топ»",
    "Запишитесь в «Чоп-Топ» на Покровке: выберите услугу, мастера и свободное время. Онлайн-запись открыта на 90 дней вперёд.",
  );

  return (
    <main>
      <section className="page-hero">
        <div className="container">
          <nav className="breadcrumbs" aria-label="Хлебные крошки">
            <Link to="/">Главная</Link>
            <span aria-hidden="true">/</span>
            <span>Онлайн-запись</span>
          </nav>
          <h1 className="page-hero__title">Онлайн-запись</h1>
          <p className="page-hero__text">
            Выберите услугу, мастера и свободное окно. Запись сразу появляется в
            расписании, а администратор подтвердит её звонком.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container contact-layout">
          <BookingForm
            key={`${initialService}-${initialMaster}`}
            initialService={initialService}
            initialMaster={initialMaster}
          />

          <aside>
            <div className="info-list">
              <div className="info-card">
                <span className="info-card__icon" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 7v5l3 2" />
                  </svg>
                </span>
                <div>
                  <p className="info-card__label">Как это работает</p>
                  <p className="info-card__value">
                    Выбираете окно → запись попадает в расписание → администратор
                    звонит и подтверждает. Обычно в течение рабочего дня.
                  </p>
                </div>
              </div>

              <div className="info-card">
                <span className="info-card__icon" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z" />
                    <circle cx="12" cy="10" r="2.4" />
                  </svg>
                </span>
                <div>
                  <p className="info-card__label">Адрес</p>
                  <p className="info-card__value">{SITE.address}</p>
                  <p className="info-card__note">{SITE.addressNote}</p>
                </div>
              </div>

              <div className="info-card">
                <span className="info-card__icon" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M6.5 3.5h3l1.5 4-2 1.5a12 12 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.7a2 2 0 0 1 2-2.2Z" />
                  </svg>
                </span>
                <div>
                  <p className="info-card__label">Телефон</p>
                  <p className="info-card__value">
                    <a href={SITE.phoneHref}>{SITE.phone}</a>
                  </p>
                  <p className="info-card__note">{SITE.hours}</p>
                </div>
              </div>

              <div className="info-card">
                <span className="info-card__icon" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.2l5.9-.9L12 3Z" />
                  </svg>
                </span>
                <div>
                  <p className="info-card__label">Программа лояльности</p>
                  <p className="info-card__value">
                    3 визита — 5%, 7 — 10%, 12 — 15%. Скидка применяется к новой
                    записи автоматически.
                  </p>
                  <p className="info-card__note">
                    <Link to="/account">Проверить свой уровень →</Link>
                  </p>
                </div>
              </div>
            </div>

            <div className="note" style={{ marginTop: 24 }}>
              <strong>Перед визитом:</strong> приходите за 5 минут, возьмите с собой
              хорошее настроение и, если есть, фотографию стрижки, которая нравится.
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}
