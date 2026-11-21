import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import usePageMeta from "../hooks/usePageMeta";
import { api } from "../lib/api";
import {
  formatDateWithWeekday,
  formatPhone,
  formatPrice,
  plural,
  statusLabel,
  todayISO,
} from "../lib/format";

const LEVEL_MIN = { Новичок: 0, Свой: 3, Близкий: 7, Легенда: 12 };

function dateBadge(value) {
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return { day: "--", month: "" };
  return {
    day: String(date.getDate()).padStart(2, "0"),
    month: new Intl.DateTimeFormat("ru-RU", { month: "short" })
      .format(date)
      .replace(".", ""),
  };
}

function sortUpcoming(a, b) {
  return `${a.visitDate} ${a.visitTime}`.localeCompare(`${b.visitDate} ${b.visitTime}`);
}

function sortHistory(a, b) {
  return `${b.visitDate} ${b.visitTime}`.localeCompare(`${a.visitDate} ${a.visitTime}`);
}

export default function Account() {
  const { client, stats, logout, updateProfile, syncStats } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState("bookings");

  const [bookings, setBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(true);
  const [bookingsError, setBookingsError] = useState("");
  const [cancelId, setCancelId] = useState(null);
  const [cancelError, setCancelError] = useState("");
  const [cancelling, setCancelling] = useState(false);

  const [profile, setProfile] = useState({
    name: "",
    phone: "",
    email: "",
    birthday: "",
    notes: "",
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState("");

  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirm: "",
  });
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  usePageMeta(
    "Личный кабинет — «Чоп-Топ»",
    "Личный кабинет барбершопа «Чоп-Топ»: предстоящие записи, история визитов, скидка по лояльности и настройки профиля.",
  );

  useEffect(() => {
    let active = true;
    setBookingsLoading(true);
    api
      .accountBookings()
      .then((data) => {
        if (active) setBookings(Array.isArray(data) ? data : []);
      })
      .catch((error) => {
        if (active) setBookingsError(error.message);
      })
      .finally(() => {
        if (active) setBookingsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!client) return;
    setProfile({
      name: client.name ?? "",
      phone: client.phone ?? "",
      email: client.email ?? "",
      birthday: client.birthday ?? "",
      notes: client.notes ?? "",
    });
  }, [client]);

  const today = todayISO();
  const { upcoming, history } = useMemo(() => {
    const next = [];
    const past = [];
    for (const booking of bookings) {
      const active = ["new", "confirmed"].includes(booking.status);
      if (active && booking.visitDate >= today) next.push(booking);
      else past.push(booking);
    }
    next.sort(sortUpcoming);
    past.sort(sortHistory);
    return { upcoming: next, history: past };
  }, [bookings, today]);

  if (!client) return null;

  const loyalty = client.loyalty ?? {
    visits: 0,
    level: "Новичок",
    discount: 0,
    nextAt: 3,
    toNext: 3,
    spend: 0,
  };
  const currentMin = LEVEL_MIN[loyalty.level] ?? 0;
  const progress =
    loyalty.nextAt && loyalty.nextAt > currentMin
      ? Math.min(100, Math.round(((loyalty.visits - currentMin) / (loyalty.nextAt - currentMin)) * 100))
      : 100;

  const handleLogout = async () => {
    navigate("/", { replace: true });
    await logout();
  };

  const handleCancel = async (booking) => {
    setCancelling(true);
    setCancelError("");
    try {
      const data = await api.cancelBooking(booking.id);
      setBookings((items) =>
        items.map((item) => (item.id === booking.id ? data.booking : item)),
      );
      setCancelId(null);
      syncStats();
    } catch (error) {
      setCancelError(error.message);
    } finally {
      setCancelling(false);
    }
  };

  const handleProfile = async (event) => {
    event.preventDefault();
    setProfileSaving(true);
    setProfileMessage("");
    setProfileError("");
    try {
      await updateProfile(profile);
      setProfileMessage("Профиль обновлён");
      syncStats();
    } catch (error) {
      setProfileError(error.message);
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePassword = async (event) => {
    event.preventDefault();
    setPasswordMessage("");
    setPasswordError("");
    if (passwords.newPassword.length < 6) {
      setPasswordError("Новый пароль должен быть не короче 6 символов.");
      return;
    }
    if (passwords.newPassword !== passwords.confirm) {
      setPasswordError("Новые пароли не совпадают.");
      return;
    }
    setPasswordSaving(true);
    try {
      await api.changePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setPasswords({ currentPassword: "", newPassword: "", confirm: "" });
      setPasswordMessage("Пароль обновлён");
    } catch (error) {
      setPasswordError(error.message);
    } finally {
      setPasswordSaving(false);
    }
  };

  return (
    <main>
      <section className="page-hero">
        <div className="container">
          <nav className="breadcrumbs" aria-label="Хлебные крошки">
            <Link to="/">Главная</Link>
            <span aria-hidden="true">/</span>
            <span>Личный кабинет</span>
          </nav>
          <div className="account-head">
            <div>
              <h1 className="page-hero__title">Привет, {client.name.split(" ")[0]}</h1>
              <p className="page-hero__text">
                {formatPhone(client.phone)}
                {client.email ? ` · ${client.email}` : ""}
              </p>
            </div>
            <div className="account-head__actions">
              <Link className="btn btn--gold" to="/booking">
                Новая запись
              </Link>
              <button className="btn btn--outline" type="button" onClick={handleLogout}>
                Выйти
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="account-stats">
            <div className="account-stat">
              <span className="account-stat__value">{stats?.upcoming ?? upcoming.length}</span>
              <span className="account-stat__label">предстоящих визитов</span>
            </div>
            <div className="account-stat">
              <span className="account-stat__value">{loyalty.visits}</span>
              <span className="account-stat__label">завершённых визитов</span>
            </div>
            <div className="account-stat">
              <span className="account-stat__value">{loyalty.discount}%</span>
              <span className="account-stat__label">ваша скидка</span>
            </div>
            <div className="account-stat">
              <span className="account-stat__value">{formatPrice(loyalty.spend)}</span>
              <span className="account-stat__label">потрачено в барбершопе</span>
            </div>
          </div>

          <div className="loyalty-card">
            <div className="loyalty-card__head">
              <div>
                <p className="eyebrow">Программа лояльности</p>
                <h2 className="loyalty-card__level">{loyalty.level}</h2>
              </div>
              <div className="loyalty-card__discount">
                −{loyalty.discount}%
                <span>на новые записи</span>
              </div>
            </div>
            <div className="loyalty-card__bar">
              <span style={{ width: `${progress}%` }} />
            </div>
            <p className="loyalty-card__note">
              {loyalty.nextAt
                ? `До уровня «следующий» — ${loyalty.toNext} ${plural(
                    loyalty.toNext,
                    "визит",
                    "визита",
                    "визитов",
                  )}. Скидка вырастет до ${
                    loyalty.level === "Новичок"
                      ? 5
                      : loyalty.level === "Свой"
                        ? 10
                        : 15
                  }%.`
                : "Максимальный уровень: скидка 15% на все услуги."}
            </p>
          </div>

          <div className="account-tabs" role="tablist" aria-label="Разделы кабинета">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "bookings"}
              className={`account-tab${tab === "bookings" ? " is-active" : ""}`}
              onClick={() => setTab("bookings")}
            >
              Мои записи
              <span>{upcoming.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "profile"}
              className={`account-tab${tab === "profile" ? " is-active" : ""}`}
              onClick={() => setTab("profile")}
            >
              Профиль
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "security"}
              className={`account-tab${tab === "security" ? " is-active" : ""}`}
              onClick={() => setTab("security")}
            >
              Пароль
            </button>
          </div>

          {tab === "bookings" && (
            <div className="account-panel">
              {bookingsLoading && (
                <p className="slots__message">Загружаем ваши записи…</p>
              )}
              {bookingsError && (
                <p className="form__alert" role="alert">
                  {bookingsError}
                </p>
              )}

              {!bookingsLoading && !bookingsError && (
                <>
                  <h2 className="account-panel__title">Предстоящие визиты</h2>
                  {upcoming.length === 0 ? (
                    <div className="account-empty">
                      <p>Пока нет записей. Самое время выбрать время.</p>
                      <Link className="btn btn--gold" to="/booking">
                        Записаться
                      </Link>
                    </div>
                  ) : (
                    <div className="account-bookings">
                      {upcoming.map((booking) => {
                        const badge = dateBadge(booking.visitDate);
                        return (
                          <article className="account-booking" key={booking.id}>
                            <div className="account-booking__date">
                              <span>{badge.day}</span>
                              <small>{badge.month}</small>
                            </div>
                            <div className="account-booking__body">
                              <div className="account-booking__head">
                                <h3>{booking.serviceTitle}</h3>
                                <span className={`status status--${booking.status}`}>
                                  {statusLabel(booking.status)}
                                </span>
                              </div>
                              <p className="account-booking__meta">
                                {formatDateWithWeekday(booking.visitDate)} в{" "}
                                {booking.visitTime} · {booking.masterName} ·{" "}
                                {formatPrice(booking.price)}
                              </p>
                              {booking.comment && (
                                <p className="account-booking__comment">
                                  «{booking.comment}»
                                </p>
                              )}
                              <div className="account-booking__actions">
                                {cancelId === booking.id ? (
                                  <span className="account-booking__confirm">
                                    Отменить запись?
                                    <button
                                      type="button"
                                      className="btn btn--sm btn--outline"
                                      disabled={cancelling}
                                      onClick={() => handleCancel(booking)}
                                    >
                                      {cancelling ? "Отменяем…" : "Да, отменить"}
                                    </button>
                                    <button
                                      type="button"
                                      className="btn btn--sm btn--outline"
                                      onClick={() => setCancelId(null)}
                                    >
                                      Оставить
                                    </button>
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    className="link-button"
                                    onClick={() => {
                                      setCancelId(booking.id);
                                      setCancelError("");
                                    }}
                                  >
                                    Отменить запись
                                  </button>
                                )}
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}

                  {cancelError && (
                    <p className="form__alert" role="alert">
                      {cancelError}
                    </p>
                  )}

                  <h2 className="account-panel__title">История</h2>
                  {history.length === 0 ? (
                    <p className="account-panel__empty">Здесь появятся прошедшие визиты.</p>
                  ) : (
                    <div className="account-history">
                      {history.map((booking) => (
                        <article className="account-history__row" key={booking.id}>
                          <span className="account-history__date">
                            {formatDateWithWeekday(booking.visitDate)},{" "}
                            {booking.visitTime}
                          </span>
                          <span className="account-history__service">
                            {booking.serviceTitle} · {booking.masterName}
                          </span>
                          <span className={`status status--${booking.status}`}>
                            {statusLabel(booking.status)}
                          </span>
                          <span className="account-history__price">
                            {formatPrice(booking.price)}
                          </span>
                        </article>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {tab === "profile" && (
            <div className="account-panel">
              <h2 className="account-panel__title">Профиль</h2>
              <form className="form account-form" onSubmit={handleProfile} noValidate>
                <div className="form__row">
                  <div className="field">
                    <label htmlFor="profile-name">Имя</label>
                    <input
                      id="profile-name"
                      className="input"
                      value={profile.name}
                      onChange={(event) =>
                        setProfile((prev) => ({ ...prev, name: event.target.value }))
                      }
                      required
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="profile-phone">Телефон</label>
                    <input
                      id="profile-phone"
                      className="input"
                      type="tel"
                      value={profile.phone}
                      onChange={(event) =>
                        setProfile((prev) => ({ ...prev, phone: event.target.value }))
                      }
                      required
                    />
                  </div>
                </div>
                <div className="form__row">
                  <div className="field">
                    <label htmlFor="profile-email">Почта</label>
                    <input
                      id="profile-email"
                      className="input"
                      type="email"
                      value={profile.email}
                      onChange={(event) =>
                        setProfile((prev) => ({ ...prev, email: event.target.value }))
                      }
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="profile-birthday">День рождения</label>
                    <input
                      id="profile-birthday"
                      className="input"
                      type="date"
                      value={profile.birthday}
                      onChange={(event) =>
                        setProfile((prev) => ({ ...prev, birthday: event.target.value }))
                      }
                    />
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="profile-notes">Заметки для мастера</label>
                  <textarea
                    id="profile-notes"
                    className="textarea"
                    placeholder="Например: чувствительная кожа, любимый кофе, не любите разговоры"
                    value={profile.notes}
                    onChange={(event) =>
                      setProfile((prev) => ({ ...prev, notes: event.target.value }))
                    }
                  />
                </div>
                {profileError && (
                  <p className="form__alert" role="alert">
                    {profileError}
                  </p>
                )}
                {profileMessage && (
                  <p className="form__success" role="status">
                    {profileMessage}
                  </p>
                )}
                <button
                  className="btn btn--gold"
                  type="submit"
                  disabled={profileSaving}
                >
                  {profileSaving ? "Сохраняем…" : "Сохранить профиль"}
                </button>
              </form>
            </div>
          )}

          {tab === "security" && (
            <div className="account-panel">
              <h2 className="account-panel__title">Смена пароля</h2>
              <p className="account-panel__text">
                Пароль нужен для входа в кабинет. Если вы забыли текущий пароль,
                позвоните администратору.
              </p>
              <form className="form account-form" onSubmit={handlePassword} noValidate>
                <div className="field">
                  <label htmlFor="password-current">Текущий пароль</label>
                  <input
                    id="password-current"
                    className="input"
                    type="password"
                    autoComplete="current-password"
                    value={passwords.currentPassword}
                    onChange={(event) =>
                      setPasswords((prev) => ({
                        ...prev,
                        currentPassword: event.target.value,
                      }))
                    }
                    required
                  />
                </div>
                <div className="form__row">
                  <div className="field">
                    <label htmlFor="password-new">Новый пароль</label>
                    <input
                      id="password-new"
                      className="input"
                      type="password"
                      autoComplete="new-password"
                      value={passwords.newPassword}
                      onChange={(event) =>
                        setPasswords((prev) => ({
                          ...prev,
                          newPassword: event.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="password-confirm">Повторите новый</label>
                    <input
                      id="password-confirm"
                      className="input"
                      type="password"
                      autoComplete="new-password"
                      value={passwords.confirm}
                      onChange={(event) =>
                        setPasswords((prev) => ({
                          ...prev,
                          confirm: event.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                </div>
                {passwordError && (
                  <p className="form__alert" role="alert">
                    {passwordError}
                  </p>
                )}
                {passwordMessage && (
                  <p className="form__success" role="status">
                    {passwordMessage}
                  </p>
                )}
                <button
                  className="btn btn--gold"
                  type="submit"
                  disabled={passwordSaving}
                >
                  {passwordSaving ? "Сохраняем…" : "Обновить пароль"}
                </button>
              </form>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
