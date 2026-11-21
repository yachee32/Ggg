import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import usePageMeta from "../hooks/usePageMeta";

const emptyForm = {
  name: "",
  phone: "",
  email: "",
  birthday: "",
  password: "",
  confirm: "",
};

export default function Register() {
  const { register, client, loading } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  usePageMeta(
    "Регистрация — барбершоп «Чоп-Топ»",
    "Создайте аккаунт в «Чоп-Топе»: онлайн-запись с автозаполнением, история визитов и скидка до 15% по программе лояльности.",
  );

  useEffect(() => {
    if (!loading && client) navigate("/account", { replace: true });
  }, [client, loading, navigate]);

  const update = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (form.password.length < 6) {
      setError("Пароль должен быть не короче 6 символов.");
      return;
    }
    if (form.password !== form.confirm) {
      setError("Пароли не совпадают.");
      return;
    }
    setSubmitting(true);
    try {
      await register({
        name: form.name,
        phone: form.phone,
        email: form.email,
        birthday: form.birthday,
        password: form.password,
      });
      navigate("/account", { replace: true });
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
            <span>Регистрация</span>
          </nav>
          <h1 className="page-hero__title">Создать аккаунт</h1>
          <p className="page-hero__text">
            Понадобится только имя, телефон и пароль. Почту и день рождения можно
            добавить позже — они нужны для напоминаний и поздравлений.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container auth-layout">
          <div className="form-card">
            <h2 className="form-card__title">Новый гость</h2>
            <p className="form-card__text">
              После регистрации сразу откроется личный кабинет с программой
              лояльности.
            </p>

            <form className="form" onSubmit={handleSubmit} noValidate>
              <div className="form__row">
                <div className="field">
                  <label htmlFor="register-name">Имя</label>
                  <input
                    id="register-name"
                    className="input"
                    type="text"
                    autoComplete="name"
                    placeholder="Как к вам обращаться"
                    value={form.name}
                    onChange={update("name")}
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="register-phone">Телефон</label>
                  <input
                    id="register-phone"
                    className="input"
                    type="tel"
                    autoComplete="tel"
                    placeholder="+7 (___) ___-__-__"
                    value={form.phone}
                    onChange={update("phone")}
                    required
                  />
                </div>
              </div>

              <div className="form__row">
                <div className="field">
                  <label htmlFor="register-email">Почта (необязательно)</label>
                  <input
                    id="register-email"
                    className="input"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={form.email}
                    onChange={update("email")}
                  />
                </div>
                <div className="field">
                  <label htmlFor="register-birthday">День рождения</label>
                  <input
                    id="register-birthday"
                    className="input"
                    type="date"
                    autoComplete="bday"
                    value={form.birthday}
                    onChange={update("birthday")}
                  />
                </div>
              </div>

              <div className="form__row">
                <div className="field">
                  <label htmlFor="register-password">Пароль</label>
                  <input
                    id="register-password"
                    className="input"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Минимум 6 символов"
                    value={form.password}
                    onChange={update("password")}
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="register-confirm">Повторите пароль</label>
                  <input
                    id="register-confirm"
                    className="input"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Ещё раз"
                    value={form.confirm}
                    onChange={update("confirm")}
                    required
                  />
                </div>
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
                {submitting ? "Создаём аккаунт…" : "Зарегистрироваться"}
              </button>

              <p className="form__hint">
                Нажимая кнопку, вы соглашаетесь на обработку контактных данных,
                необходимых для записи и работы программы лояльности.
              </p>
            </form>

            <p className="auth-switch">
              Уже есть аккаунт? <Link to="/login">Войти</Link>
            </p>
          </div>

          <aside className="auth-aside">
            <p className="eyebrow">Программа лояльности</p>
            <h2 className="section__title">Скидка за визиты</h2>
            <ul className="loyalty-steps">
              <li>
                <span className="loyalty-steps__level">Новичок</span>
                <span className="loyalty-steps__discount">0%</span>
                <span className="loyalty-steps__note">с первого визита</span>
              </li>
              <li>
                <span className="loyalty-steps__level">Свой</span>
                <span className="loyalty-steps__discount">5%</span>
                <span className="loyalty-steps__note">после 3 визитов</span>
              </li>
              <li>
                <span className="loyalty-steps__level">Близкий</span>
                <span className="loyalty-steps__discount">10%</span>
                <span className="loyalty-steps__note">после 7 визитов</span>
              </li>
              <li>
                <span className="loyalty-steps__level">Легенда</span>
                <span className="loyalty-steps__discount">15%</span>
                <span className="loyalty-steps__note">после 12 визитов</span>
              </li>
            </ul>
            <p className="form__hint">
              Считаются только завершённые визиты. Скидка применяется к новой
              записи автоматически.
            </p>
          </aside>
        </div>
      </section>
    </main>
  );
}
