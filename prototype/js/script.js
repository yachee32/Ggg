/* ==========================================================================
   script.js — барбершоп «Чоп-Топ»
   Только интерфейсные сценарии: бургер-меню и демо-форма записи.
   ========================================================================== */

(function () {
  'use strict';

  /* --- Бургер-меню ------------------------------------------------------ */
  var header = document.querySelector('.header');
  var burger = document.querySelector('.burger');

  if (header && burger) {
    var closeMenu = function () {
      header.classList.remove('is-open');
      burger.setAttribute('aria-expanded', 'false');
      burger.setAttribute('aria-label', 'Открыть меню');
    };

    burger.addEventListener('click', function () {
      var isOpen = header.classList.toggle('is-open');
      burger.setAttribute('aria-expanded', String(isOpen));
      burger.setAttribute('aria-label', isOpen ? 'Закрыть меню' : 'Открыть меню');
    });

    // Закрываем меню после выбора пункта
    document.querySelectorAll('.nav__link').forEach(function (link) {
      link.addEventListener('click', closeMenu);
    });

    // Закрытие по Esc и по клику вне шапки
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        closeMenu();
      }
    });

    document.addEventListener('click', function (event) {
      if (header.classList.contains('is-open') && !header.contains(event.target)) {
        closeMenu();
      }
    });

    // При переходе на десктоп сбрасываем состояние
    window.addEventListener('resize', function () {
      if (window.innerWidth > 960) {
        closeMenu();
      }
    });
  }

  /* --- Демонстрационная форма записи ------------------------------------ */
  // Ничего не отправляем: показываем поясняющую подпись.
  document.querySelectorAll('form[data-demo]').forEach(function (form) {
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var note = form.querySelector('.form__note');
      if (note) {
        note.classList.add('is-visible');
      }
    });
  });

  /* --- Текущий год в подвале -------------------------------------------- */
  document.querySelectorAll('[data-year]').forEach(function (node) {
    node.textContent = new Date().getFullYear();
  });
})();
