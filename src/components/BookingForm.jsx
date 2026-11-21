import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";
import { FALLBACK_MASTERS, FALLBACK_SERVICES } from "../lib/content";
import {
  formatDateWithWeekday,
  formatDuration,
  formatPrice,
  maxBookingDate,
  todayISO,
} from "../lib/format";

function makeInitialForm(initialService, initialMaster) {
  return {
    name: "",
    phone: "",
    email: "",
    service: initialService || "",
    master: initialMaster || "any",
    visitDate: todayISO(),
    visitTime: "",
    comment: "",
  };
}

function normalizeList(items, type) {
  if (!Array.isArray(items) || !items.length) return [];
  return items.map((item, index) =>
    type === "master" && item.id === undefined
      ? { ...item, id: item.slug ?? `master-${index}` }
      : item,
  );
}

export default function BookingForm({ initialService = "", initialMaster = "", onBooked }) {
  const { client, syncStats } = useAuth();
  const [services, setServices] = useState([]);
  const [masters, setMasters] = useState([]);
  const [listsLoading, setListsLoading] = useState(true);
  const [form, setForm] = useState(() => makeInitialForm(initialService, initialMaster));
  const [availability, setAvailability] = useState(null);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(null);

  /* Каталог и мастера */
  useEffect(() => {
    let active = true;
    setListsLoading(true);
    Promise.all([api.services(), api.masters()])
      .then(([servicesData, mastersData]) => {
        if (!active) return;
        const nextServices = normalizeList(servicesData, "service");
        const nextMasters = normalizeList(mastersData, "master");
        setServices(nextServices);
        setMasters(nextMasters);
        setForm((prev) => {
          const serviceExists = nextServices.some((item) => item.slug === prev.service);
          const resolvedMaster =
            prev.master === "any"
              ? "any"
              : nextMasters.find(
                  (item) =>
                    String(item.id) === String(prev.master) ||
                    item.slug === String(prev.master),
                )?.id ?? "any";
          return {
            ...prev,
            service: serviceExists ? prev.service : nextServices[0]?.slug ?? "",
            master: resolvedMaster,
          };
        });
      })
      .catch(() => {
        if (!active) return;
        const nextServices = normalizeList(FALLBACK_SERVICES, "service");
        const nextMasters = normalizeList(FALLBACK_MASTERS, "master");
        setServices(nextServices);
        setMasters(nextMasters);
        setForm((prev) => ({
          ...prev,
          service: prev.service || nextServices[0]?.slug || "",
        }));
      })
      .finally(() => {
        if (active) setListsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  /* Если вход выполнен — подставляем контакты из профиля */
  useEffect(() => {
    if (!client) return;
    setForm((prev) => ({
      ...prev,
      name: prev.name || client.name,
      phone: prev.phone || client.phone,
      email: prev.email || client.email,
    }));
  }, [client]);

  /* Свободные окна */
  useEffect(() => {
    if (!form.service || !form.visitDate) {
      setAvailability(null);
      return;
    }
    let active = true;
    setSlotsLoading(true);
    setSlotsError("");
    const timer = setTimeout(() => {
      api
        .availability({
          date: form.visitDate,
          service: form.service,
          master: form.master,
        })
        .then((data) => {
          if (!active) return;
          setAvailability(data);
          setForm((prev) => {
            const stillFree = data.slots.some(
              (slot) => slot.time === prev.visitTime && slot.available,
            );
            return stillFree ? prev : { ...prev, visitTime: "" };
          });
        })
        .catch((requestError) => {
          if (!active) return;
          setAvailability(null);
          setSlotsError(requestError.message);
        })
        .finally(() => {
          if (active) setSlotsLoading(false);
        });
    }, 180);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [form.service, form.master, form.visitDate, refreshKey]);

  const selectedService = useMemo(
    () => services.find((item) => item.slug === form.service) ?? null,
    [services, form.service],
  );

  const discount = client?.loyalty?.discount ?? 0;
  const finalPrice = selectedService
    ? Math.round(selectedService.price * (1 - discount / 100))
    : 0;
  const availableSlots = availability?.slots?.filter((slot) => slot.available) ?? [];

  const update = (field) => (event) => {
    const value = event.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    if (field === "service" || field === "master" || field === "visitDate") {
      setError("");
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (!form.visitTime) {
      setError("Выберите свободное время — без этого записаться нельзя.");
      return;
    }
    setSubmitting(true);
    try {
      const data = await api.createBooking({
        name: form.name,
        phone: form.phone,
        email: form.email,
        service: form.service,
        master: form.master,
        visitDate: form.visitDate,
        visitTime: form.visitTime,
        comment: form.comment,
      });
      setSuccess(data);
      setForm((prev) => ({ ...prev, visitTime: "", comment: "" }));
      setRefreshKey((key) => key + 1);
      if (client) syncStats();
      if (onBooked) onBooked(data.booking);
    } catch (requestError) {
      setError(requestError.message);
      if (requestError.status === 409) setRefreshKey((key) => key + 1);
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    const booking = success.booking;
    return (
      <div className="form-card booking-success">
        <span className="booking-success__mark" aria-hidden="true">
          ✓
        </span>
        <p className="eyebrow">Запись создана</p>
        <h2 className="form-card__title">Ждём вас в «Чоп-Топе»</h2>
        <p className="form-card__text">{success.message}</p>
        <dl className="booking-success__details">
          <div>
            <dt>Услуга</dt>
            <dd>{booking.serviceTitle}</dd>
          </div>
          <div>
            <dt>Мастер</dt>
            <dd>{booking.masterName}</dd>
          </div>
          <div>
            <dt>Дата и время</dt>
            <dd>
              {formatDateWithWeekday(booking.visitDate)}, {booking.visitTime}
            </dd>
          </div>
          <div>
            <dt>Стоимость</dt>
            <dd>{formatPrice(booking.price)}</dd>
          </div>
          <div>
            <dt>Статус</dt>
            <dd>Новая — администратор подтвердит запись по телефону</dd>
          </div>
        </dl>
        <div className="booking-success__actions">
          {client ? (
            <Link className="btn btn--gold" to="/account">
              Мои записи
            </Link>
          ) : (
            <Link className="btn btn--gold" to="/register">
              Создать аккаунт
            </Link>
          )}
          <button
            type="button"
            className="btn btn--outline"
            onClick={() => setSuccess(null)}
          >
            Записаться ещё
          </button>
        </div>
        {!client && (
          <p className="form__hint">
            С аккаунтом запись заполняется автоматически, а за каждый визит растёт
            скидка — до 15%.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="form-card">
      <h2 className="form-card__title">Онлайн-запись</h2>
      <p className="form-card__text">
        Выберите услугу и свободное окно. Администратор подтвердит запись звонком или
        сообщением в течение рабочего дня.
      </p>

      {client && discount > 0 && (
        <p className="form__note is-visible">
          Ваша скидка по программе лояльности — {discount}%. Она применится
          автоматически.
        </p>
      )}

      <form className="form" onSubmit={handleSubmit} noValidate>
        <div className="form__row">
          <div className="field">
            <label htmlFor="booking-service">Услуга</label>
            <select
              id="booking-service"
              className="select"
              value={form.service}
              onChange={update("service")}
              disabled={listsLoading}
              required
            >
              {listsLoading && <option value="">Загружаем услуги…</option>}
              {services.map((service) => (
                <option key={service.slug} value={service.slug}>
                  {service.title} — {formatPrice(service.price)} ·{" "}
                  {formatDuration(service.durationMinutes)}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="booking-master">Мастер</label>
            <select
              id="booking-master"
              className="select"
              value={form.master}
              onChange={update("master")}
              disabled={listsLoading}
            >
              <option value="any">Любой свободный мастер</option>
              {masters.map((master) => (
                <option key={master.id} value={master.id}>
                  {master.name} — {master.role}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form__row">
          <div className="field">
            <label htmlFor="booking-date">Дата визита</label>
            <input
              id="booking-date"
              className="input"
              type="date"
              value={form.visitDate}
              min={todayISO()}
              max={maxBookingDate()}
              onChange={update("visitDate")}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="booking-name">Имя</label>
            <input
              id="booking-name"
              className="input"
              type="text"
              autoComplete="name"
              placeholder="Как к вам обращаться"
              value={form.name}
              onChange={update("name")}
              required
            />
          </div>
        </div>

        <div className="field">
          <div className="field__head">
            <label>Свободное время</label>
            <span className="field__hint">
              {selectedService
                ? `${formatDuration(selectedService.durationMinutes)} · ${formatPrice(
                    selectedService.price,
                  )}${discount ? ` → ${formatPrice(finalPrice)} со скидкой` : ""}`
                : ""}
            </span>
          </div>

          {slotsLoading && <p className="slots__message">Ищем свободные окна…</p>}
          {!slotsLoading && slotsError && (
            <p className="slots__message slots__message--error">{slotsError}</p>
          )}
          {!slotsLoading && !slotsError && availability && (
            <>
              <div className="slots" role="group" aria-label="Свободное время">
                {availability.slots.map((slot) => (
                  <button
                    key={slot.time}
                    type="button"
                    className={`slot${form.visitTime === slot.time ? " is-active" : ""}`}
                    disabled={!slot.available}
                    aria-pressed={form.visitTime === slot.time}
                    onClick={() => {
                      setForm((prev) => ({ ...prev, visitTime: slot.time }));
                      setError("");
                    }}
                  >
                    {slot.time}
                  </button>
                ))}
              </div>
              <p className="slots__legend">
                {availableSlots.length
                  ? `${availableSlots.length} свободных окон на ${formatDateWithWeekday(
                      availability.date,
                    )}. Серые — уже заняты.`
                  : "На этот день свободных окон не осталось. Выберите другую дату."}
              </p>
            </>
          )}
          {!form.visitDate && <p className="slots__message">Сначала выберите дату.</p>}
        </div>

        <div className="form__row">
          <div className="field">
            <label htmlFor="booking-phone">Телефон</label>
            <input
              id="booking-phone"
              className="input"
              type="tel"
              autoComplete="tel"
              placeholder="+7 (___) ___-__-__"
              value={form.phone}
              onChange={update("phone")}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="booking-email">Почта (необязательно)</label>
            <input
              id="booking-email"
              className="input"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={update("email")}
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="booking-comment">Комментарий мастеру</label>
          <textarea
            id="booking-comment"
            className="textarea"
            placeholder="Например: «Короче по бокам, сверху оставить длину»"
            value={form.comment}
            onChange={update("comment")}
            maxLength={500}
          />
        </div>

        {error && (
          <p className="form__alert" role="alert">
            {error}
          </p>
        )}

        <div className="form__submit">
          <button
            type="submit"
            className="btn btn--gold btn--block"
            disabled={submitting || listsLoading}
          >
            {submitting ? "Записываем…" : "Записаться"}
          </button>
          <p className="form__hint">
            Нажимая «Записаться», вы соглашаетесь на обработку контактных данных для
            подтверждения визита. Отменить запись можно в личном кабинете.
          </p>
        </div>
      </form>
    </div>
  );
}
