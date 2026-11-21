import { useState } from "react";
import { Link } from "react-router-dom";
import usePageMeta from "../hooks/usePageMeta";
import { api } from "../lib/api";
import { SITE } from "../lib/content";

const emptyForm = { name: "", contact: "", text: "" };

export default function Contacts() {
  const [form, setForm] = useState(emptyForm);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState("");

  usePageMeta(
    "Контакты — барбершоп «Чоп-Топ» на Покровке",
    "Барбершоп «Чоп-Топ»: Москва, ул. Покровка, 21, стр. 1. Ежедневно 10:00–22:00, телефон +7 (495) 210-77-07, онлайн-запись и обратная связь.",
  );

  const update = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSending(true);
    setError("");
    try {
      const data = await api.sendMessage(form);
      setSent(data.message);
      setForm(emptyForm);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <main>
      <section className="page-hero">
        <div className="container">
          <nav className="breadcrumbs" aria-label="Хлебные крошки">
            <Link to="/">Главная</Link>
            <span aria-hidden="true">/</span>
            <span>Контакты</span>
          </nav>
          <h1 className="page-hero__title">Контакты</h1>
          <p className="page-hero__text">
            Пять минут от метро «Китай-город», вход со двора. Работаем каждый день
            с 10:00 до 22:00.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container contact-layout">
          <div>
            <div className="info-list">
              <a
                className="info-card"
                href="https://yandex.ru/maps/?text=Москва%2C%20Покровка%2C%2021"
                target="_blank"
                rel="noreferrer"
              >
                <span className="info-card__icon" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z" />
                    <circle cx="12" cy="10" r="2.4" />
                  </svg>
                </span>
                <div>
                  <p className="info-card__label">Адрес</p>
                  <p className="info-card__value">{SITE.address}</p>
                  <p className="info-card__note">
                    {SITE.addressNote} · {SITE.metro}
                  </p>
                </div>
              </a>

              <div className="info-card">
                <span className="info-card__icon" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M6.5 3.5h3l1.5 4-2 1.5a12 12 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.7a2 2 0 0 1 2-2.2Z" />
                  </svg>
                </span>
                <div>
                  <p className="info-card__label">Телефон и почта</p>
                  <p className="info-card__value">
                    <a href={SITE.phoneHref}>{SITE.phone}</a>
                    <br />
                    <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
                  </p>
                  <p className="info-card__note">
                    Отвечаем в рабочее время, обычно в течение часа.
                  </p>
                </div>
              </div>

              <div className="info-card">
                <span className="info-card__icon" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 7v5l3 2" />
                  </svg>
                </span>
                <div>
                  <p className="info-card__label">Часы работы</p>
                  <p className="info-card__value">{SITE.hours}</p>
                  <p className="info-card__note">{SITE.lastSlot}. Запись онлайн — круглосуточно.</p>
                </div>
              </div>

              <div className="info-card">
                <span className="info-card__icon" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 6h16v12H4z" />
                    <path d="m4 7 8 6 8-6" />
                  </svg>
                </span>
                <div>
                  <p className="info-card__label">Соцсети</p>
                  <p className="info-card__value">
                    <a href="https://t.me/" target="_blank" rel="noreferrer">
                      Telegram
                    </a>
                    {" · "}
                    <a href="https://vk.com/" target="_blank" rel="noreferrer">
                      ВКонтакте
                    </a>
                  </p>
                  <p className="info-card__note">
                    Анонсы свободных окон и фотографии работ.
                  </p>
                </div>
              </div>
            </div>

            <a
              className="map"
              href="https://yandex.ru/maps/?text=Москва%2C%20Покровка%2C%2021"
              target="_blank"
              rel="noreferrer"
            >
              <span className="map__label">Покровка, 21, стр. 1</span>
              <span className="map__pin" aria-hidden="true">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z" />
                  <circle cx="12" cy="10" r="2.4" />
                </svg>
              </span>
              <span className="map__caption">
                Открыть в Яндекс.Картах → второй этаж, звонок в домофон
              </span>
            </a>
          </div>

          <div>
            <div className="form-card">
              <h2 className="form-card__title">Написать нам</h2>
              <p className="form-card__text">
                Вопрос по услуге, уходу или записи? Оставьте сообщение — ответим по
                телефону или почте.
              </p>

              {sent ? (
                <div className="contact-success">
                  <p className="form__success" role="status">
                    {sent}
                  </p>
                  <button
                    type="button"
                    className="btn btn--outline"
                    onClick={() => setSent("")}
                  >
                    Написать ещё
                  </button>
                </div>
              ) : (
                <form className="form" onSubmit={handleSubmit} noValidate>
                  <div className="form__row">
                    <div className="field">
                      <label htmlFor="contact-name">Имя</label>
                      <input
                        id="contact-name"
                        className="input"
                        value={form.name}
                        onChange={update("name")}
                        placeholder="Как к вам обращаться"
                        required
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="contact-contact">Телефон или почта</label>
                      <input
                        id="contact-contact"
                        className="input"
                        value={form.contact}
                        onChange={update("contact")}
                        placeholder="+7 (___) ___-__-__"
                        required
                      />
                    </div>
                  </div>
                  <div className="field">
                    <label htmlFor="contact-text">Сообщение</label>
                    <textarea
                      id="contact-text"
                      className="textarea"
                      value={form.text}
                      onChange={update("text")}
                      placeholder="Например: делаете ли вы камуфляж седины?"
                      maxLength={1000}
                      required
                    />
                  </div>
                  {error && (
                    <p className="form__alert" role="alert">
                      {error}
                    </p>
                  )}
                  <button className="btn btn--gold" type="submit" disabled={sending}>
                    {sending ? "Отправляем…" : "Отправить сообщение"}
                  </button>
                  <p className="form__hint">
                    Для записи на конкретное время удобнее{" "}
                    <Link to="/booking">онлайн-запись</Link> — там видны свободные
                    окна.
                  </p>
                </form>
              )}
            </div>

            <div className="note" style={{ marginTop: 24 }}>
              <strong>Как добраться:</strong> метро «Китай-город», выход к
              Покровскому бульвару, 7 минут пешком. Вход со двора, второй этаж.
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
