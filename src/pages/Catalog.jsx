import { Link } from "react-router-dom";
import usePageMeta from "../hooks/usePageMeta";
import { useMasters, useServices } from "../hooks/useCatalog";
import { formatDuration, formatPrice } from "../lib/format";

export default function Catalog() {
  const { services } = useServices();
  const { masters } = useMasters();

  usePageMeta(
    "Услуги и цены — барбершоп «Чоп-Топ»",
    "Стрижка, борода, комплекс, детская стрижка, уход и королевское бритьё в «Чоп-Топе». Цены, длительность и онлайн-запись на Покровке.",
  );

  return (
    <main>
      <section className="page-hero">
        <div className="container">
          <nav className="breadcrumbs" aria-label="Хлебные крошки">
            <Link to="/">Главная</Link>
            <span aria-hidden="true">/</span>
            <span>Услуги и цены</span>
          </nav>
          <h1 className="page-hero__title">Услуги и цены</h1>
          <p className="page-hero__text">
            Шесть услуг без скрытых доплат. В цену входят консультация, мытьё
            головы и укладка — если они нужны для вашей формы.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="price-grid">
            {services.map((service) => (
              <Link
                className="price-card"
                to={`/catalog/${service.slug}`}
                key={service.slug}
              >
                <div className="price-card__media">
                  <img src={service.image} alt={service.title} loading="lazy" />
                  {service.badge && (
                    <span className="price-card__badge">{service.badge}</span>
                  )}
                </div>
                <div className="price-card__body">
                  <h2 className="price-card__title">{service.title}</h2>
                  <p className="price-card__text">{service.lead}</p>
                  <ul className="price-card__list">
                    {service.items.slice(0, 3).map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                  <div className="price-card__foot">
                    <div>
                      <span className="price-card__price">
                        {formatPrice(service.price)}
                      </span>
                      <span className="price-card__time">
                        {formatDuration(service.durationMinutes)}
                      </span>
                    </div>
                    <span className="price-card__link">Подробнее</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          <div className="note">
            <strong>Скидка по лояльности</strong> применяется автоматически: 3
            завершённых визита — 5%, 7 — 10%, 12 — 15%. Цена в карточке — базовая,
            итоговую сумму увидите при записи.
            <Link className="link-more" to="/account">
              Мой уровень
            </Link>
          </div>
        </div>
      </section>

      <section className="section section--soft">
        <div className="container">
          <div className="section__head">
            <div className="section__head-text">
              <p className="eyebrow">Кто стрижёт</p>
              <h2 className="section__title">Мастера</h2>
              <p className="section__text">
                Все мастера делают базовые услуги. Если сомневаетесь — выбирайте
                «любой свободный мастер» при записи.
              </p>
            </div>
            <Link className="link-more" to="/masters">
              Подробнее о каждом
            </Link>
          </div>

          <div className="masters">
            {masters.map((master) => (
              <Link className="master" to={`/masters/${master.slug}`} key={master.slug}>
                <div className="master__media">
                  <img src={master.image} alt={master.name} loading="lazy" />
                  <span className="master__exp">{master.experience}</span>
                </div>
                <div className="master__body">
                  <h3 className="master__name">{master.name}</h3>
                  <p className="master__role">{master.role}</p>
                  <p className="master__text">{master.description}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="cta">
            <div>
              <p className="eyebrow">Не знаете, что выбрать?</p>
              <h2 className="cta__title">Позвоните — подскажем за минуту</h2>
              <p className="cta__text">
                Скажите, что не нравится в текущей стрижке и сколько времени
                готовы тратить на укладку. Подберём услугу и мастера.
              </p>
            </div>
            <div className="cta__actions">
              <Link className="btn btn--gold" to="/booking">
                Записаться онлайн
              </Link>
              <Link className="btn btn--outline" to="/contacts">
                Контакты
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
