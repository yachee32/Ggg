import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import usePageMeta from "../hooks/usePageMeta";

export default function Login() {
  const { login, client, loading } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ login: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const next = params.get("next") || "/account";

  usePageMeta(
    "Вход в аккаунт — «Чоп-Топ»",
    "Войдите в личный кабинет барбершопа «Чоп-Топ»: записи, история визитов и скидка по программе лояльности.",
  );

  useEffect(() => {
    if (!loading && client) navigate(next, { replace: true });
  }, [client, loading, navigate, next]);

  useEffect(() => {
    if (location.state?.registered) {
      setForm((prev) => ({ ...prev, login: location.state.login ?? "" }));
    }
  }, [location.state]);

  const update = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await login(form);
      navigate(next, { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main>
      <section className="page-hero">
        <div className="container">
          <nav className="breadcrumbs" aria-label="Хлебные крошки">
            <Link to="/">Главная</Link>
            <span aria-hidden="true">/</span>
            <span>Вход</span>
          </nav>
          <h1 className="page-hero__title">Вход в кабинет</h1>
          <p className="page-hero__text">
            Записи, история визитов и скидка по программе лояльности — в одном
            месте. Войти можно по телефону или почте.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container auth-layout">
          <div className="form-card">
            <h2 className="form-card__title">Уже были у нас?</h2>
            <p className="form-card__text">
              Введите телефон или почту, которые указывали при записи.
            </p>

            <form className="form" onSubmit={handleSubmit} noValidate>
              <div className="field">
                <label htmlFor="login-name">Телефон или почта</label>
                <input
                  id="login-name"
                  className="input"
                  type="text"
                  autoComplete="username"
                  placeholder="+7 (900) 123-45-67"
                  value={form.login}
                  onChange={update("login")}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="login-password">Пароль</label>
                <input
                  id="login-password"
                  className="input"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Ваш пароль"
                  value={form.password}
                  onChange={update("password")}
                  required
                />
              </div>

              {error && (
                <p className="form__alert" role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="btn btn--gold btn--block"
                disabled={submitting}
              >
                {submitting ? "Входим…" : "Войти"}
              </button>
            </form>

            <p className="auth-switch">
              Ещё нет аккаунта? <Link to="/register">Зарегистрироваться</Link>
            </p>
            <p className="form__hint">
              Забыли пароль? Позвоните нам — администратор поможет восстановить
              доступ.
            </p>
          </div>

          <aside className="auth-aside">
            <p className="eyebrow">Зачем аккаунт</p>
            <h2 className="section__title">Ваша история стрижек</h2>
            <ul className="auth-aside__list">
              <li>
                <strong>Запись в один клик.</strong> Контакты уже заполнены, а
                свободные окна видны сразу.
              </li>
              <li>
                <strong>Скидка растёт сама.</strong> 3 завершённых визита — 5%,
                7 — 10%, 12 — 15%. Ничего не нужно считать вручную.
              </li>
              <li>
                <strong>Отмена без звонков.</strong> Если планы поменялись,
                отмените визит в кабинете.
              </li>
              <li>
                <strong>Детали визитов.</strong> Мастер, услуга, цена и
                комментарий сохраняются в истории.
              </li>
            </ul>
            <div className="auth-aside__demo">
              <span className="info-card__label">Демо-доступ</span>
              <p>
                Телефон <strong>+7 (900) 123-45-67</strong>, пароль{" "}
                <strong>client123</strong>.
              </p>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}
