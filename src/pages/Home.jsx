import { Link } from "react-router-dom";
import usePageMeta from "../hooks/usePageMeta";
import { useMasters, useServices } from "../hooks/useCatalog";
import { SITE } from "../lib/content";
import { formatDuration, formatPrice } from "../lib/format";

const numbers = [
  { value: "2018", label: "год открытия на Покровке" },
  { value: "4", label: "барбера в штате" },
  { value: "4,9", label: "средняя оценка из 380 отзывов" },
  { value: "15%", label: "максимальная скидка постоянным гостям" },
];

const reviews = [
  {
    name: "Алексей",
    role: "ходит с 2019 года",
    text: "Записываюсь к Артёму на комплекс раз в месяц. Ни разу не было «как обычно» — всегда обсуждаем форму и длину. Отдельное спасибо за кофе и тишину.",
    initials: "А",
  },
  {
    name: "Никита",
    role: "клиент с 2022 года",
    text: "Пришёл с бородой, которую три месяца не трогал. Вышли на форму за один визит и объяснили, как поддерживать дома. Теперь только сюда.",
    initials: "Н",
  },
  {
    name: "Сергей",
    role: "новый гость",
    text: "Записался онлайн за час до визита, свободное окно нашлось сразу. Стрижка спокойная, без спешки, укладка держится вторую неделю.",
    initials: "С",
  },
];

export default function Home() {
  const { services } = useServices();
  const { masters } = useMasters();

  usePageMeta(
    "Чоп-Топ — барбершоп на Покровке",
    "Барбершоп «Чоп-Топ» в Москве: стрижки, борода и бритьё опасной бритвой. Четыре мастера, онлайн-запись, программа лояльности до 15%. Работаем ежедневно 10:00–22:00.",
  );

  return (
    <main>
      <section className="hero">
        <div className="container hero__inner">
          <div>
            <p className="eyebrow">Покровка, 21 · с 2018 года</p>
            <h1 className="hero__title">
              Стрижка, которая <span className="gold">держит форму</span>
            </h1>
            <p className="hero__text">
              Четыре барбера, ножницы и опасная бритва. Без спешки, без «как обычно»
              и без разговоров о политике. Записывайтесь к своему мастеру онлайн.
            </p>
            <div className="hero__actions">
              <Link className="btn btn--gold" to="/booking">
                Записаться
              </Link>
              <Link className="btn btn--outline" to="/catalog">
                Услуги и цены
              </Link>
            </div>
            <div className="hero__meta">
              <span className="hero__meta-item">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v5l3 2" />
                </svg>
                <span className="hero__meta-strong">{SITE.hours}</span>
              </span>
              <span className="hero__meta-item">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z" />
                  <circle cx="12" cy="10" r="2.4" />
                </svg>
                {SITE.metro}
              </span>
              <span className="hero__meta-item">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="9" cy="8" r="3.2" />
                  <path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5" />
                  <circle cx="17" cy="9" r="2.4" />
                  <path d="M16 14.2c2.3.2 4 1.8 4.5 4.3" />
                </svg>
                <span className="hero__meta-strong">4 мастера</span> в смене
              </span>
            </div>
          </div>

          <figure className="hero__figure">
            <img
              src="/images/hero.jpg"
              alt="Барбер за работой в «Чоп-Топе»"
              width="1200"
              height="1350"
            />
            <figcaption className="hero__caption">
              <span>Стрижка ножницами</span>
              <span>Покровка, 21</span>
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="strip" aria-label="Барбершоп в цифрах">
        <div className="container strip__inner">
          {numbers.map((item) => (
            <div className="strip__item" key={item.label}>
              <span className="strip__title">{item.value}</span>
              <span className="strip__text">{item.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section__head">
            <div className="section__head-text">
              <p className="eyebrow">Услуги</p>
              <h2 className="section__title">Что делаем</h2>
              <p className="section__text">
                Шесть услуг, каждая — с понятной ценой и временем. Комплекс выгоднее
                на 500 ₽, а постоянным гостям скидка считается автоматически.
              </p>
            </div>
            <Link className="link-more" to="/catalog">
              Все услуги и цены
            </Link>
          </div>

          <div className="services">
            {services.slice(0, 4).map((service) => (
              <Link className="service" to={`/catalog/${service.slug}`} key={service.slug}>
                <div className="service__media">
                  <img src={service.image} alt={service.title} loading="lazy" />
                </div>
                <div className="service__body">
                  <div className="service__title">
                    <h3>{service.title}</h3>
                    <span className="service__price">{formatPrice(service.price)}</span>
                  </div>
                  <p className="service__text">{service.lead}</p>
                  <div className="service__meta">
                    <span className="tag">{formatDuration(service.durationMinutes)}</span>
                    {service.badge && <span className="tag tag--gold">{service.badge}</span>}
                  </div>
                </div>
              </Link>
            ))}
          </div>

          <div className="note">
            <strong>Программа лояльности:</strong> 3 визита — скидка 5%, 7 — 10%,
            12 — 15%. Считается по завершённым визитам, скидка применяется к новой
            записи автоматически.
            <Link className="link-more" to="/account">
              Проверить свой уровень
            </Link>
          </div>
        </div>
      </section>

      <section className="section section--soft">
        <div className="container story">
          <div className="story__media">
            <img
              src="/images/about-1.jpg"
              alt="Барбершоп «Чоп-Топ»: рабочее место барбера"
              loading="lazy"
            />
            <p className="story__caption">Покровка, 21 · второй этаж · вход со двора</p>
          </div>
          <div>
            <p className="eyebrow">О барбершопе</p>
            <h2 className="section__title">Небольшое место без конвейера</h2>
            <p className="section__text">
              В «Чоп-Топе» четыре кресла и четыре мастера. Мы не ставим записи
              вплотную: между гостями остаётся время, чтобы вымыть голову, обсудить
              форму и спокойно закончить.
            </p>
            <p className="section__text">
              Здесь нет «парикмахерских» халатов и запаха лака. Зато есть опасная
              бритва, горячее полотенце, нормальный кофе и мастера, которые помнят,
              как вы стриглись в прошлый раз.
            </p>
            <div className="hero__actions">
              <Link className="btn btn--outline" to="/about">
                Подробнее о нас
              </Link>
              <Link className="btn btn--gold" to="/booking">
                Выбрать время
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section__head">
            <div className="section__head-text">
              <p className="eyebrow">Команда</p>
              <h2 className="section__title">Мастера</h2>
              <p className="section__text">
                Классика, фейды, борода, детские стрижки и работа с чувствительной
                кожей. Выбирайте не «свободного», а своего.
              </p>
            </div>
            <Link className="link-more" to="/masters">
              Все мастера
            </Link>
          </div>

          <div className="masters">
            {masters.slice(0, 3).map((master) => (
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

      <section className="section section--soft">
        <div className="container">
          <div className="section__head">
            <div className="section__head-text">
              <p className="eyebrow">Атмосфера</p>
              <h2 className="section__title">Как это выглядит</h2>
              <p className="section__text">
                Дерево, латунь, кожаные кресла и зеркала. Ничего лишнего, кроме
                инструментов и людей, которые умеют ими пользоваться.
              </p>
            </div>
          </div>

          <div className="gallery">
            <figure className="gallery__main">
              <img
                src="/images/about-2.jpg"
                alt="Кресла и зеркала в барбершопе"
                loading="lazy"
              />
            </figure>
            <div className="gallery__side">
              <figure>
                <img
                  src="/images/gallery-1.jpg"
                  alt="Рабочее место барбера"
                  loading="lazy"
                />
              </figure>
              <figure>
                <img
                  src="/images/about-3.jpg"
                  alt="Интерьер барбершопа"
                  loading="lazy"
                />
              </figure>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section__head">
            <div className="section__head-text">
              <p className="eyebrow">Отзывы</p>
              <h2 className="section__title">Что говорят гости</h2>
            </div>
            <p className="section__text">
              4,9 из 5 — средняя оценка по 380 отзывам на картах и в соцсетях.
            </p>
          </div>

          <div className="reviews">
            {reviews.map((review) => (
              <article className="review" key={review.name}>
                <span className="review__stars" aria-label="5 из 5">
                  ★★★★★
                </span>
                <p className="review__text">{review.text}</p>
                <div className="review__author">
                  <span className="review__avatar" aria-hidden="true">
                    {review.initials}
                  </span>
                  <div>
                    <p className="review__name">{review.name}</p>
                    <p className="review__role">{review.role}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="cta">
            <div>
              <p className="eyebrow">Онлайн-запись</p>
              <h2 className="cta__title">Свободные окна на две недели вперёд</h2>
              <p className="cta__text">
                Выберите услугу, мастера и время. Если не знаете, к кому идти —
                оставьте «любой мастер»: подберём того, кто свободен.
              </p>
            </div>
            <div className="cta__actions">
              <Link className="btn btn--gold" to="/booking">
                Записаться
              </Link>
              <a className="btn btn--outline" href={SITE.phoneHref}>
                {SITE.phone}
              </a>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
