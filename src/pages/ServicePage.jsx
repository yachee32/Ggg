import { Link, useParams } from "react-router-dom";
import usePageMeta from "../hooks/usePageMeta";
import { useMasters, useService, useServices } from "../hooks/useCatalog";
import { SITE } from "../lib/content";
import { formatDuration, formatPrice } from "../lib/format";
import NotFound from "./NotFound";

export default function ServicePage() {
  const { slug } = useParams();
  const { service, loading, notFound } = useService(slug);
  const { services } = useServices();
  const { masters } = useMasters();

  usePageMeta(
    service ? `${service.title} — «Чоп-Топ»` : "Услуга — «Чоп-Топ»",
    service
      ? `${service.title} в барбершопе «Чоп-Топ»: ${formatPrice(service.price)}, ${formatDuration(service.durationMinutes)}. ${service.lead}`
      : "Услуги барбершопа «Чоп-Топ» на Покровке.",
  );

  if (loading) {
    return (
      <main className="page-loader" aria-busy="true">
        <span className="page-loader__spinner" aria-hidden="true" />
        <span>Загружаем услугу…</span>
      </main>
    );
  }

  if (notFound || !service) return <NotFound />;

  const related = services.filter((item) => item.slug !== service.slug).slice(0, 3);

  return (
    <main>
      <section className="page-hero">
        <div className="container">
          <nav className="breadcrumbs" aria-label="Хлебные крошки">
            <Link to="/">Главная</Link>
            <span aria-hidden="true">/</span>
            <Link to="/catalog">Услуги и цены</Link>
            <span aria-hidden="true">/</span>
            <span>{service.title}</span>
          </nav>

          <div className="service-head">
            <div>
              <h1 className="page-hero__title">{service.title}</h1>
              <p className="page-hero__text">{service.lead}</p>
              <div className="service-head__meta">
                <span className="chip chip--gold">
                  {formatPrice(service.price)}
                </span>
                <span className="chip">{formatDuration(service.durationMinutes)}</span>
                {service.badge && <span className="chip">{service.badge}</span>}
              </div>
            </div>
            <div className="service-head__price">
              <div className="service-head__price-value">
                {formatPrice(service.price)}
              </div>
              <div className="service-head__price-note">
                {formatDuration(service.durationMinutes)} · скидка по лояльности до 15%
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container item-layout">
          <div>
            <div className="item-block">
              <h2 className="item-block__title">Как проходит</h2>
              <p>{service.description}</p>
            </div>

            <div className="item-block">
              <h2 className="item-block__title">Что входит</h2>
              <ul className="price-card__list">
                {service.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="item-block">
              <h2 className="item-block__title">Кто делает</h2>
              <div>
                {masters.map((master) => (
                  <Link
                    className="master-mini"
                    to={`/masters/${master.slug}`}
                    key={master.slug}
                  >
                    <img src={master.image} alt={master.name} loading="lazy" />
                    <div>
                      <p className="master-mini__name">{master.name}</p>
                      <p className="master-mini__role">
                        {master.role} · {master.experience}
                      </p>
                    </div>
                    <span className="master-mini__price">Записаться</span>
                  </Link>
                ))}
              </div>
            </div>

            <div className="item-block">
              <h2 className="item-block__title">Полезно знать</h2>
              <ul className="steps">
                <li>
                  Приходите за 5 минут до визита — успеете раздеться и обсудить
                  форму без спешки.
                </li>
                <li>
                  Если опаздываете больше чем на 10 минут, позвоните: следующая
                  запись может начаться вовремя.
                </li>
                <li>
                  Отменить или перенести визит можно в личном кабинете или по
                  телефону {SITE.phone}.
                </li>
              </ul>
            </div>
          </div>

          <aside className="booking-card">
            <h2 className="booking-card__title">Записаться на {service.title.toLowerCase()}</h2>
            <div className="booking-card__price">
              {formatPrice(service.price)}
              <small> · {formatDuration(service.durationMinutes)}</small>
            </div>
            <ul className="booking-card__list">
              <li>
                Мастер <span>на выбор</span>
              </li>
              <li>
                Ближайшее окно <span>на этой неделе</span>
              </li>
              <li>
                Отмена <span>до начала визита</span>
              </li>
            </ul>
            <Link
              className="btn btn--gold btn--block"
              to={`/booking?service=${service.slug}`}
            >
              Выбрать время
            </Link>
            <a className="btn btn--outline btn--block" href={SITE.phoneHref}>
              {SITE.phone}
            </a>
            <p className="booking-card__note">
              Скидка по лояльности применится автоматически после входа.
            </p>
          </aside>
        </div>
      </section>

      <section className="section section--soft">
        <div className="container">
          <div className="section__head">
            <div className="section__head-text">
              <p className="eyebrow">Ещё услуги</p>
              <h2 className="section__title">Может пригодиться</h2>
            </div>
            <Link className="link-more" to="/catalog">
              Весь каталог
            </Link>
          </div>

          <div className="price-grid">
            {related.map((item) => (
              <Link className="price-card" to={`/catalog/${item.slug}`} key={item.slug}>
                <div className="price-card__media">
                  <img src={item.image} alt={item.title} loading="lazy" />
                </div>
                <div className="price-card__body">
                  <h3 className="price-card__title">{item.title}</h3>
                  <p className="price-card__text">{item.lead}</p>
                  <div className="price-card__foot">
                    <span className="price-card__price">{formatPrice(item.price)}</span>
                    <span className="price-card__link">Подробнее</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
