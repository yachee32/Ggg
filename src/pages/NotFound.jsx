import { Link } from "react-router-dom";
import usePageMeta from "../hooks/usePageMeta";

export default function NotFound() {
  usePageMeta(
    "Страница не найдена — «Чоп-Топ»",
    "Такой страницы нет. Вернитесь на главную или запишитесь в барбершоп «Чоп-Топ».",
  );

  return (
    <main className="notfound">
      <div className="container notfound__inner">
        <p className="eyebrow">Ошибка 404</p>
        <p className="notfound__code">404</p>
        <h1 className="notfound__title">Здесь ничего не подстрижено</h1>
        <p className="notfound__text">
          Страница потерялась — как хорошая форма после отпуска. Вернитесь на
          главную или посмотрите услуги и свободные окна.
        </p>
        <div className="hero__actions">
          <Link className="btn btn--gold" to="/">
            На главную
          </Link>
          <Link className="btn btn--outline" to="/booking">
            Записаться
          </Link>
          <Link className="btn btn--outline" to="/catalog">
            Услуги
          </Link>
        </div>
      </div>
    </main>
  );
}
