/*
 * Переключатель RU / EN для статических страниц.
 *
 * Русский текст пишется прямо в разметке, английский — в атрибутах:
 *   data-en="..."             — текст элемента (только для элементов без вложенных тегов);
 *   data-en-alt="..."         — атрибут alt;
 *   data-en-aria-label="..."  — атрибут aria-label;
 *   data-en-href="..."        — атрибут href;
 *   data-en-src="..."         — атрибут src;
 *   data-en-content="..."     — атрибут content (meta description).
 *
 * Язык берётся из адреса (?lang=en), затем из localStorage, по умолчанию — ru.
 * Переключение не перезагружает страницу и сохраняет путь и якорь.
 */
(() => {
  'use strict';

  const STORAGE_KEY = 'portfolio-lang';
  const LANGUAGES = ['ru', 'en'];
  const ATTRIBUTES = ['alt', 'aria-label', 'href', 'src', 'content'];
  const originals = new Map();

  const isLanguage = (value) => LANGUAGES.includes(value);

  function readStored() {
    try {
      return window.localStorage.getItem(STORAGE_KEY);
    } catch {
      return null;
    }
  }

  function store(language) {
    try {
      window.localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // Переключатель работает и без доступа к хранилищу браузера.
    }
  }

  function readInitial() {
    const fromUrl = new URLSearchParams(window.location.search).get('lang');

    if (isLanguage(fromUrl)) {
      return fromUrl;
    }

    const stored = readStored();

    return isLanguage(stored) ? stored : 'ru';
  }

  function remember(element, key, value) {
    if (!originals.has(element)) {
      originals.set(element, {});
    }

    const saved = originals.get(element);

    if (!(key in saved)) {
      saved[key] = value;
    }

    return saved[key];
  }

  function translateText(language) {
    document.querySelectorAll('[data-en]').forEach((element) => {
      // Замена textContent удалила бы вложенные теги и иконки.
      if (element.children.length > 0) {
        console.warn('data-en нельзя ставить на элемент с вложенными тегами:', element);
        return;
      }

      const russian = remember(element, 'text', element.textContent);
      element.textContent = language === 'en' ? element.getAttribute('data-en') : russian;
    });
  }

  function translateAttributes(language) {
    ATTRIBUTES.forEach((name) => {
      document.querySelectorAll(`[data-en-${name}]`).forEach((element) => {
        const russian = remember(element, name, element.getAttribute(name));
        const value = language === 'en' ? element.getAttribute(`data-en-${name}`) : russian;

        if (value !== null) {
          element.setAttribute(name, value);
        }
      });
    });
  }

  function apply(language) {
    document.documentElement.lang = language;
    translateText(language);
    translateAttributes(language);

    document.querySelectorAll('.lang-switch button[data-lang]').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.lang === language));
    });
  }

  function change(language) {
    // Запоминаем положение переключателя, чтобы страница не «уехала»
    // из-за разной длины русского и английского текста.
    const anchor = [...document.querySelectorAll('main h1, main h2, main h3, main p, main li, main img')]
      .find((element) => element.getBoundingClientRect().bottom > 100);
    const top = window.scrollY > 0 && anchor ? anchor.getBoundingClientRect().top : null;

    store(language);

    const url = new URL(window.location.href);
    url.searchParams.set('lang', language);
    window.history.replaceState(window.history.state, '', url);

    apply(language);

    if (top !== null) {
      window.scrollBy({ top: anchor.getBoundingClientRect().top - top, behavior: 'instant' });
    }
  }

  document.querySelectorAll('.lang-switch').forEach((group) => {
    group.hidden = false;

    group.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-lang]');

      if (button && isLanguage(button.dataset.lang)) {
        change(button.dataset.lang);
      }
    });
  });

  apply(readInitial());
})();
