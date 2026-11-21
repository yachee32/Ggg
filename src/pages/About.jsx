import { Link } from "react-router-dom";
import usePageMeta from "../hooks/usePageMeta";
import { useMasters } from "../hooks/useCatalog";

const numbers = [
  { value: "2018", label: "год открытия на Покровке" },
  { value: "4", label: "барбера в штате" },
  { value: "4,9", label: "средняя оценка из 380 отзывов" },
  { value: "12", label: "лет опыта у владельца" },
];

export default function About() {
  const { masters } = useMasters();

  usePageMeta(
    "О барбершопе — «Чоп-Топ» на Покровке",
    "«Чоп-Топ» — небольшой барбершоп на Покровке с 2018 года. Четыре мастера, классические стрижки, опасная бритва и программа лояльности.",
  );

  return (
    <main>
      <section className="page-hero">
        <div className="container">
          <nav className="breadcrumbs" aria-label="Хлебные крошки">
            <Link to="/">Главная</Link>
            <span aria-hidden="true">/</span>
            <span>О барбершопе</span>
          </nav>
          <h1 className="page-hero__title">О «Чоп-Топе»</h1>
          <p className="page-hero__text">
            Четыре кресла, четыре мастера и никакого конвейера. Мы открылись в
            2018-м и с тех пор стрижём людей, которые ценят спокойный сервис и
            понятный результат.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container story">
          <div className="story__media">
            <img src="/images/about-1.jpg" alt="Барбер за работой" loading="lazy" />
            <p className="story__caption">Илья Чоп · владелец и барбер</p>
          </div>
          <div>
            <p className="eyebrow">Наша история</p>
            <h2 className="section__title">Место, куда возвращаются</h2>
            <p className="section__text">
              «Чоп-Топ» начинался с одного кресла на Покровке. Через год кресел
              стало четыре, а запись — на две недели вперёд. Мы не стали делать
              сеть или «барбершоп-франшизу»: лучше быть одним местом, где вас
              помнят.
            </p>
            <p className="section__text">
              Здесь нет обязательного «как обычно». Каждый раз обсуждаем форму,
              длину и то, сколько времени вы готовы тратить на укладку. Если
              стрижка не нравится — переделываем без вопросов.
            </p>
            <ul className="feature-list">
              <li>Работаем только с взрослыми стрижками и детьми от 6 лет</li>
              <li>Держим буфер между визитами, чтобы не спешить</li>
              <li>Используем опасную бритву и одноразовые лезвия</li>
              <li>Никакой политики, футбола и навязчивых разговоров</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="section section--soft">
        <div className="container">
          <div className="numbers">
            {numbers.map((item) => (
              <div className="number-card" key={item.label}>
                <p className="number-card__value">{item.value}</p>
                <p className="number-card__label">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section__head">
            <div className="section__head-text">
              <p className="eyebrow">Команда</p>
              <h2 className="section__title">Кто вас стрижёт</h2>
              <p className="section__text">
                У каждого мастера своя специализация. Если не знаете, к кому
                идти, — выбирайте «любой свободный мастер» при записи.
              </p>
            </div>
            <Link className="link-more" to="/masters">
              Профили мастеров
            </Link>
          </div>

          <div className="team">
            {masters.map((master) => (
              <Link className="person" to={`/masters/${master.slug}`} key={master.slug}>
                <img src={master.image} alt={master.name} loading="lazy" />
                <div className="person__body">
                  <h3 className="person__name">{master.name}</h3>
                  <p className="person__role">
                    {master.role} · {master.experience}
                  </p>
                  <p className="person__text">{master.description}</p>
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
              <h2 className="section__title">Дерево, латунь и кожа</h2>
              <p className="section__text">
                Интерьер собирали не по каталогу: кресла искали на аукционах,
                зеркала делали на заказ. Главное — чтобы было удобно и мастеру, и
                гостю.
              </p>
            </div>
          </div>

          <div className="photo-grid">
            <img src="/images/about-2.jpg" alt="Кресла в барбершопе" loading="lazy" />
            <img src="/images/about-3.jpg" alt="Интерьер барбершопа" loading="lazy" />
            <img src="/images/gallery-1.jpg" alt="Рабочее место барбера" loading="lazy" />
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="cta">
            <div>
              <p className="eyebrow">Первый визит</p>
              <h2 className="cta__title">Приходите без обязательств</h2>
              <p className="cta__text">
                Первая консультация — бесплатно. Обсудим форму, покажем
                инструменты и подберём услугу под ваши волосы и график.
              </p>
            </div>
            <div className="cta__actions">
              <Link className="btn btn--gold" to="/booking">
                Записаться
              </Link>
              <Link className="btn btn--outline" to="/contacts">
                Как добраться
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
