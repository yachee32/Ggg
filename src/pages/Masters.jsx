import { Link } from "react-router-dom";
import usePageMeta from "../hooks/usePageMeta";
import { useMasters } from "../hooks/useCatalog";
import { SITE } from "../lib/content";

export default function Masters() {
  const { masters } = useMasters();

  usePageMeta(
    "Мастера — барбершоп «Чоп-Топ»",
    "Четыре барбера «Чоп-Топа»: Илья Чоп, Артём Соколов, Данила Ким и Роман Шевцов. Специализация, опыт и онлайн-запись к мастеру.",
  );

  return (
    <main>
      <section className="page-hero">
        <div className="container">
          <nav className="breadcrumbs" aria-label="Хлебные крошки">
            <Link to="/">Главная</Link>
            <span aria-hidden="true">/</span>
            <span>Мастера</span>
          </nav>
          <h1 className="page-hero__title">Мастера</h1>
          <p className="page-hero__text">
            Четыре барбера, четыре подхода. Кто-то силён в классике и фейдах,
            кто-то — в бороде, текстурных стрижках или работе с детьми.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="masters">
            {masters.map((master) => (
              <Link className="master" to={`/masters/${master.slug}`} key={master.slug}>
                <div className="master__media">
                  <img src={master.image} alt={master.name} loading="lazy" />
                  <span className="master__exp">{master.experience}</span>
                </div>
                <div className="master__body">
                  <h2 className="master__name">{master.name}</h2>
                  <p className="master__role">{master.role}</p>
                  <p className="master__text">{master.description}</p>
                  <span className="price-card__link">Записаться →</span>
                </div>
              </Link>
            ))}
          </div>

          <div className="note">
            <strong>Не можете выбрать?</strong> При записи оставьте «любой
            свободный мастер» — администратор подберёт того, кто лучше подходит
            под вашу форму и время. Или позвоните: {SITE.phone}.
            <Link className="link-more" to="/booking">
              Записаться
            </Link>
          </div>
        </div>
      </section>

      <section className="section section--soft">
        <div className="container story">
          <div className="story__media">
            <img src="/images/about-3.jpg" alt="Рабочее место барбера" loading="lazy" />
            <p className="story__caption">Одно кресло — один гость — полное внимание</p>
          </div>
          <div>
            <p className="eyebrow">Как мы работаем</p>
            <h2 className="section__title">Запись без наложения</h2>
            <p className="section__text">
              Между визитами остаётся буфер: мастер не начнёт следующую стрижку,
              пока не закончит с вами. Поэтому в расписании видно реальные окна,
              а не «примерно час».
            </p>
            <p className="section__text">
              Если мастер заболел или что-то поменялось, мы позвоним заранее и
              предложим другое время или другого барбера. Без сюрпризов у двери.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
