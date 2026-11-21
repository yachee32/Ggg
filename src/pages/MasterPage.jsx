import { Link, useParams } from "react-router-dom";
import usePageMeta from "../hooks/usePageMeta";
import { useMaster, useMasters, useServices } from "../hooks/useCatalog";
import { SITE } from "../lib/content";
import { formatDuration, formatPrice } from "../lib/format";
import NotFound from "./NotFound";

export default function MasterPage() {
  const { slug } = useParams();
  const { master, loading, notFound } = useMaster(slug);
  const { masters } = useMasters();
  const { services } = useServices();

  usePageMeta(
    master ? `${master.name} — барбер «Чоп-Топ»` : "Мастер — «Чоп-Топ»",
    master
      ? `${master.name}, ${master.role.toLowerCase()} в барбершопе «Чоп-Топ». Опыт ${master.experience}. Онлайн-запись на стрижку и бороду.`
      : "Мастера барбершопа «Чоп-Топ».",
  );

  if (loading) {
    return (
      <main className="page-loader" aria-busy="true">
        <span className="page-loader__spinner" aria-hidden="true" />
        <span>Загружаем профиль мастера…</span>
      </main>
    );
  }

  if (notFound || !master) return <NotFound />;

  const otherMasters = masters.filter((item) => item.slug !== master.slug);

  return (
    <main>
      <section className="page-hero">
        <div className="container">
          <nav className="breadcrumbs" aria-label="Хлебные крошки">
            <Link to="/">Главная</Link>
            <span aria-hidden="true">/</span>
            <Link to="/masters">Мастера</Link>
            <span aria-hidden="true">/</span>
            <span>{master.name}</span>
          </nav>
          <h1 className="page-hero__title">{master.name}</h1>
          <p className="page-hero__text">
            {master.role} · опыт {master.experience}
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container item-layout">
          <div>
            <div className="story">
              <div className="story__media">
                <img src={master.image} alt={master.name} />
                <p className="story__caption">
                  {master.role} · {master.experience} опыта
                </p>
              </div>
              <div>
                <p className="eyebrow">О мастере</p>
                <h2 className="section__title">{master.name.split(" ")[0]} о работе</h2>
                <p className="section__text">{master.description}</p>
                <p className="section__text">
                  Записываясь к мастеру, вы попадаете именно к нему — без подмены
                  в день визита. Если планы поменяются, предупредим заранее.
                </p>
                <div className="hero__actions">
                  <Link className="btn btn--gold" to={`/booking?master=${master.slug}`}>
                    Записаться к мастеру
                  </Link>
                  <a className="btn btn--outline" href={SITE.phoneHref}>
                    {SITE.phone}
                  </a>
                </div>
              </div>
            </div>

            <div className="item-block" style={{ marginTop: 56 }}>
              <h2 className="item-block__title">Услуги и цены</h2>
              <div className="price-grid" style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
                {services.map((service) => (
                  <Link
                    className="master-mini"
                    to={`/catalog/${service.slug}`}
                    key={service.slug}
                  >
                    <div>
                      <p className="master-mini__name">{service.title}</p>
                      <p className="master-mini__role">
                        {formatDuration(service.durationMinutes)}
                      </p>
                    </div>
                    <span className="master-mini__price">
                      {formatPrice(service.price)}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <aside className="booking-card">
            <h2 className="booking-card__title">Ближайшее окно</h2>
            <div className="booking-card__price">
              от {formatPrice(services[0]?.price ?? 2500)}
              <small> · стрижка</small>
            </div>
            <ul className="booking-card__list">
              <li>
                Мастер <span>{master.name}</span>
              </li>
              <li>
                Смена <span>{SITE.hours}</span>
              </li>
              <li>
                Запись <span>на 90 дней вперёд</span>
              </li>
            </ul>
            <Link
              className="btn btn--gold btn--block"
              to={`/booking?master=${master.slug}`}
            >
              Выбрать время
            </Link>
            <Link className="btn btn--outline btn--block" to="/masters">
              Другие мастера
            </Link>
            <p className="booking-card__note">
              Свободные окна обновляются в реальном времени.
            </p>
          </aside>
        </div>
      </section>

      <section className="section section--soft">
        <div className="container">
          <div className="section__head">
            <div className="section__head-text">
              <p className="eyebrow">Команда</p>
              <h2 className="section__title">Другие мастера</h2>
            </div>
            <Link className="link-more" to="/masters">
              Все мастера
            </Link>
          </div>

          <div className="masters">
            {otherMasters.map((item) => (
              <Link className="master" to={`/masters/${item.slug}`} key={item.slug}>
                <div className="master__media">
                  <img src={item.image} alt={item.name} loading="lazy" />
                  <span className="master__exp">{item.experience}</span>
                </div>
                <div className="master__body">
                  <h3 className="master__name">{item.name}</h3>
                  <p className="master__role">{item.role}</p>
                  <p className="master__text">{item.description}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
