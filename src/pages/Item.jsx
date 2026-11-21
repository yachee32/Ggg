import { Link } from "react-router-dom";
import usePageMeta from "../hooks/usePageMeta";

const masters = [
  { image: "/images/master-1.svg", name: "Илья Чоп", role: "Владелец, барбер", price: "3 500 ₽" },
  { image: "/images/master-2.svg", name: "Артём Соколов", role: "Старший барбер", price: "3 500 ₽" },
  { image: "/images/master-3.svg", name: "Данила Ким", role: "Барбер", price: "3 500 ₽" },
];

export default function Item() {
  usePageMeta(
    "Комплекс «стрижка и борода» — «Чоп-Топ»",
    "Комплекс в «Чоп-Топ»: стрижка и оформление бороды за один визит, 3 500 ₽ и 1 час 40 минут. Что входит, как проходит и кто из мастеров делает.",
  );

  return (
    <main>
      <section className="page-hero">
        <div className="container">
          <nav className="breadcrumbs" aria-label="Хлебные крошки">
            <Link to="/">Главная</Link>
            <span aria-hidden="true">/</span>
            <Link to="/catalog">Услуги и цены</Link>
            <span aria-hidden="true">/</span>
            <span>Комплекс</span>
          </nav>

          <div className="service-head">
            <div>
              <h1>Комплекс «стрижка и борода»</h1>
              <p className="page-hero__text">
                Полтора часа в кресле: стрижка, форма бороды, окантовка опасной бритвой
                и укладка. За один визит вместо двух.
              </p>
              <div className="service-head__meta">
                <span className="chip chip--gold">1 ч 40 мин</span>
                <span className="chip">Экономия 500 ₽</span>
                <span className="chip">Ножницы и бритва</span>
                <span className="chip">Кофе включён</span>
              </div>
            </div>
            <div className="service-head__price">
              <p className="service-head__price-value">3 500 ₽</p>
              <p className="service-head__price-note">вместо 4 000 ₽ по отдельности</p>
            </div>
          </div>

          <div className="gallery">
            <div className="gallery__main">
              <img
                src="/images/service-complex.svg"
                width="1200"
                height="800"
                alt="Клиент в кресле во время комплекса: стрижка и борода"
              />
            </div>
            <div className="gallery__side">
              <figure>
                <img src="/images/gallery-1.svg" width="900" height="700" alt="Работа мастера: фейд ножницами" />
              </figure>
              <figure>
                <img src="/images/gallery-2.svg" width="900" height="700" alt="Оформление линии бороды опасной бритвой" />
              </figure>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="item-layout">
            <div>
              <div className="item-block">
                <h2 className="item-block__title">Что входит в комплекс</h2>
                <p>
                  Мы не сокращаем этапы ради скорости: за полтора часа успеваем всё,
                  что обычно делают за два визита.
                </p>
                <ul className="feature-list">
                  <li>Консультация: форма головы, рост волос, привычная укладка</li>
                  <li>Мытьё головы и стрижка ножницами или машинкой</li>
                  <li>Форма бороды и окантовка опасной бритвой</li>
                  <li>Горячее полотенце, масло и бальзам</li>
                  <li>Укладка и короткий совет по домашнему уходу</li>
                </ul>
              </div>

              <div className="item-block">
                <h2 className="item-block__title">Как проходит визит</h2>
                <ol className="steps">
                  <li>
                    <strong>Запись.</strong> Выбираете мастера и время, за день приходит
                    напоминание.
                  </li>
                  <li>
                    <strong>Разговор.</strong> Пять минут на фото и пожелания: что
                    нравится, что раздражает в прошлой стрижке.
                  </li>
                  <li>
                    <strong>Работа.</strong> Стрижка, борода и бритьё контуров. Кофе
                    приносим без напоминаний.
                  </li>
                  <li>
                    <strong>Финал.</strong> Укладка, фото по желанию, запись на следующий
                    визит через три-четыре недели.
                  </li>
                </ol>
              </div>

              <div className="item-block">
                <h2 className="item-block__title">Цены на комплекс</h2>
                <p>Одна цена у всех мастеров: старший барбер не дороже владельца.</p>
                <table className="price-table">
                  <caption className="visually-hidden">Стоимость услуг комплекса</caption>
                  <tbody>
                    <tr>
                      <th scope="row">Стрижка + борода</th>
                      <td>3 500 ₽ · 1 ч 40 мин</td>
                    </tr>
                    <tr>
                      <th scope="row">Стрижка + борода + камуфляж</th>
                      <td>5 000 ₽ · 2 ч 20 мин</td>
                    </tr>
                    <tr>
                      <th scope="row">Стрижка + королевское бритьё</th>
                      <td>4 200 ₽ · 1 ч 50 мин</td>
                    </tr>
                    <tr>
                      <th scope="row">Повторный визит в течение 3 недель</th>
                      <td>3 200 ₽ · 1 ч 40 мин</td>
                    </tr>
                    <tr>
                      <th scope="row">Комплекс для отца и сына</th>
                      <td>5 000 ₽ · 2 ч</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="item-block">
                <h2 className="item-block__title">Кто делает комплекс</h2>
                <p>Записаться можно к любому мастеру, цена одинаковая.</p>
                <div>
                  {masters.map((master) => (
                    <div className="master-mini" key={master.name}>
                      <img src={master.image} width="600" height="600" alt={`${master.name}, ${master.role}`} />
                      <div>
                        <p className="master-mini__name">{master.name}</p>
                        <p className="master-mini__role">{master.role}</p>
                      </div>
                      <span className="master-mini__price">{master.price}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <aside className="booking-card" aria-label="Запись на комплекс" id="booking-anchor">
              <h2 className="booking-card__title">Запись на комплекс</h2>
              <p className="booking-card__price">
                3 500 ₽<small>за визит</small>
              </p>
              <ul className="booking-card__list">
                <li>
                  Длительность<span>1 ч 40 мин</span>
                </li>
                <li>
                  Мастера<span>4 барбера</span>
                </li>
                <li>
                  Ближайшее окно<span>сегодня, 18:30</span>
                </li>
                <li>
                  Отмена<span>бесплатно за 3 часа</span>
                </li>
              </ul>
              <Link className="btn btn--gold btn--block" to="/contacts#booking">
                Записаться
              </Link>
              <p className="booking-card__note">
                Или позвоните: +7 (495) 210-77-07, ежедневно с 10:00 до 22:00.
              </p>
            </aside>
          </div>
        </div>
      </section>
    </main>
  );
}
