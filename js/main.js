// ========== Тексты интерфейса ==========
// Язык берётся из <html lang>: русские страницы лежат в корне, английские в папке en/
const I18N = {
  ru: {
    openMenu: 'Открыть меню',
    closeMenu: 'Закрыть меню',
    role: 'frontend-разработчик',
    less: 'Свернуть',
    more: (count) => `Показать ещё (${count})`,
    required: 'Это поле обязательно',
    email: 'Введите корректный email',
    minLength: (n) => `Минимум ${n} ${pluralize(n, 'символ', 'символа', 'символов')}`,
    sending: 'Отправка',
    send: 'Отправить сообщение'
  },
  en: {
    openMenu: 'Open menu',
    closeMenu: 'Close menu',
    role: 'frontend developer',
    less: 'Show less',
    more: (count) => `Show more (${count})`,
    required: 'This field is required',
    email: 'Enter a valid email address',
    minLength: (n) => `At least ${n} characters`,
    sending: 'Sending',
    send: 'Send message'
  }
};
const t = I18N[document.documentElement.lang === 'en' ? 'en' : 'ru'];

// ========== Настройки ==========
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const desktopMedia = window.matchMedia('(min-width: 769px)');

const header          = document.getElementById('header');
const menuBtn         = document.getElementById('menu-btn');
const navbar          = document.getElementById('navbar');
const navLinks        = document.querySelectorAll('.nav-link');
const sectionLinks    = document.querySelectorAll('.nav-link[data-section]');
const sections        = document.querySelectorAll('section[id]');
const scrollTopBtn    = document.getElementById('scroll-top');
const progressCircle  = document.querySelector('.scroll-progress circle');
const PROGRESS_LENGTH = 126; // длина окружности (r = 20), совпадает с CSS

document.addEventListener('DOMContentLoaded', () => {
  initMobileMenu();
  initScrollHandler();
  initTyping();
  initAnimations();
  initCascade();
  initCounters();
  initPortfolioFilter();
  initContactForm();
  initLanguageSwitch();
});

// ========== Переключатель языка: остаёмся на той же странице и в том же разделе ==========
function currentSectionId() {
  let id = '';
  sections.forEach(section => {
    if (section.getBoundingClientRect().top <= 150) id = section.id;
  });
  return id === 'home' ? '' : id;
}

function initLanguageSwitch() {
  document.querySelectorAll('[data-lang-link]').forEach(link => {
    const page = link.getAttribute('href'); // ссылка на такую же страницу на другом языке
    link.addEventListener('click', () => {
      const id = currentSectionId();
      link.setAttribute('href', id ? `${page}#${id}` : page);
    });
  });
}

// ========== Мобильное меню ==========
function setMenu(open) {
  navbar.classList.toggle('active', open);
  menuBtn.classList.toggle('active', open);
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.setAttribute('aria-label', open ? t.closeMenu : t.openMenu);
  document.body.style.overflow = open ? 'hidden' : '';
}

function initMobileMenu() {
  menuBtn.addEventListener('click', () => {
    setMenu(!navbar.classList.contains('active'));
  });

  navLinks.forEach(link => {
    link.addEventListener('click', () => setMenu(false));
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && navbar.classList.contains('active')) {
      setMenu(false);
      menuBtn.focus();
    }
  });

  document.addEventListener('click', (e) => {
    if (!navbar.classList.contains('active')) return;
    if (navbar.contains(e.target) || menuBtn.contains(e.target)) return;
    setMenu(false);
  });

  // При переходе на широкий экран меню закрываем, иначе останется заблокирована прокрутка
  desktopMedia.addEventListener('change', (e) => {
    if (e.matches) setMenu(false);
  });
}

// ========== Линия «Мой путь» рисуется при прокрутке ==========
function createTimelineDrawer() {
  const track = document.querySelector('.timeline-track');
  if (!track || reduceMotion) return () => {};

  const items = track.querySelectorAll('.timeline-item');
  track.classList.add('is-drawing');

  return () => {
    const pencil = window.innerHeight * 0.65; // линия дорисовывается чуть ниже середины экрана
    const rect = track.getBoundingClientRect();
    const progress = Math.min(Math.max((pencil - rect.top) / rect.height, 0), 1);
    track.style.setProperty('--timeline-progress', progress);

    items.forEach(item => {
      const dot = item.querySelector('.timeline-dot');
      item.classList.toggle('is-lit', dot.getBoundingClientRect().top < pencil);
    });
  };
}

// ========== Шапка, прогресс прокрутки и активный пункт меню ==========
function updateActiveLink(scrollY) {
  let currentId = '';
  sections.forEach(section => {
    const top = section.offsetTop - 150;
    if (scrollY >= top && scrollY < top + section.offsetHeight) {
      currentId = section.id;
    }
  });
  sectionLinks.forEach(link => {
    const isActive = link.dataset.section === currentId;
    link.classList.toggle('active', isActive);
    if (isActive) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
}

function initScrollHandler() {
  let ticking = false;
  const drawTimeline = createTimelineDrawer();

  const update = () => {
    const y = window.scrollY;
    header.classList.toggle('scrolled', y > 50);
    scrollTopBtn.classList.toggle('visible', y > 300);

    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const progress = maxScroll > 0 ? y / maxScroll : 0;
    if (progressCircle) {
      progressCircle.style.strokeDashoffset = PROGRESS_LENGTH - progress * PROGRESS_LENGTH;
    }

    drawTimeline();
    updateActiveLink(y);
    ticking = false;
  };

  // Один обработчик с requestAnimationFrame вместо нескольких без ограничения частоты
  const schedule = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });

  scrollTopBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  });

  update();
}

// ========== Печатающийся текст в заголовке (один проход, без бесконечного цикла) ==========
function initTyping() {
  const el = document.querySelector('.typing-text');
  if (!el) return;

  const cursor = document.querySelector('.cursor');
  const text = t.role;

  // При «уменьшении движения» показываем готовый текст без анимации и курсора
  if (reduceMotion) {
    el.textContent = text;
    if (cursor) cursor.hidden = true;
    return;
  }

  const TYPE_MS = 80;
  const CURSOR_HOLD_MS = 1200;
  let count = 0;

  // Анимация длится около трёх секунд и сама останавливается (WCAG 2.2.2)
  const tick = () => {
    count += 1;
    el.textContent = text.slice(0, count);
    if (count < text.length) {
      setTimeout(tick, TYPE_MS);
    } else if (cursor) {
      setTimeout(() => { cursor.hidden = true; }, CURSOR_HOLD_MS);
    }
  };

  tick();
}

// ========== Появление блоков при прокрутке ==========
function initAnimations() {
  const elements = document.querySelectorAll('[data-aos]');

  if (reduceMotion || !('IntersectionObserver' in window)) {
    elements.forEach(el => el.classList.add('aos-animate'));
    return;
  }

  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const delay = Number(entry.target.dataset.aosDelay || 0);
      setTimeout(() => entry.target.classList.add('aos-animate'), delay);
      obs.unobserve(entry.target);
    });
  }, { threshold: 0.1 });

  elements.forEach(el => observer.observe(el));
}

// ========== Каскад: элементы внутри блока выходят по очереди ==========
function initCascade() {
  if (reduceMotion || !('IntersectionObserver' in window) || !Element.prototype.animate) return;

  const groups = document.querySelectorAll('.skill-tags, .about-value__list, .about-info-grid, .landing-catalog__list');
  const waiting = new Map();

  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      waiting.get(entry.target).forEach(animation => animation.play());
      obs.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -8% 0px' });

  groups.forEach(group => {
    const animations = [...group.children].map((child, index) => {
      const animation = child.animate(
        [{ opacity: 0, transform: 'translateY(16px) scale(0.9)' }, { opacity: 1, transform: 'none' }],
        { duration: 450, delay: 150 + index * 90, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'backwards' }
      );
      animation.pause(); // элемент ждёт скрытым, пока блок не появится на экране
      return animation;
    });
    waiting.set(group, animations);
    observer.observe(group);
  });
}

// ========== Счётчики в hero ==========
function animateCount(el) {
  const target = Number(el.dataset.count);
  const suffix = el.dataset.suffix || '';
  const duration = 1500;
  const start = performance.now();

  const frame = (now) => {
    const progress = Math.min((now - start) / duration, 1);
    el.textContent = Math.round(target * progress) + (progress === 1 ? suffix : '');
    if (progress < 1) requestAnimationFrame(frame);
  };

  requestAnimationFrame(frame);
}

// Числа считаются по карточкам на странице: после добавления проекта их не нужно менять вручную
function updateTotals(counters) {
  const totals = {
    all: document.querySelectorAll('.featured-project, .portfolio-item, .landing-card').length,
    react: document.querySelectorAll('.featured-project[data-category="react"], .portfolio-item[data-category="react"]').length
  };

  counters.forEach(counter => {
    counter.dataset.count = totals[counter.dataset.total];
    counter.textContent = counter.dataset.count;
  });
}

function initCounters() {
  const stats = document.querySelector('.home-stats');
  if (!stats) return;

  const counters = stats.querySelectorAll('.stat-number[data-total]');
  updateTotals(counters);
  if (reduceMotion || !('IntersectionObserver' in window)) return;

  counters.forEach(counter => { counter.textContent = '0'; });

  const observer = new IntersectionObserver((entries, obs) => {
    if (!entries[0].isIntersecting) return;
    counters.forEach(counter => animateCount(counter));
    obs.disconnect();
  }, { threshold: 0.5 });

  observer.observe(stats);
}

// ========== Фильтр портфолио и кнопка «Показать ещё» ==========
const VISIBLE_PROJECTS = 2; // карточек в сетке сразу во вкладке «Все»; главный проект показан отдельно над ней

function initPortfolioFilter() {
  const buttons = document.querySelectorAll('.filter-btn');
  const cards = document.querySelectorAll('.portfolio-item');
  const catalog = document.querySelector('.landing-catalog');
  const moreBtn = document.getElementById('portfolio-more');
  const featured = document.querySelector('.featured-project');
  if (!catalog || !moreBtn || !featured) return; // на странице кейса фильтра нет
  const hiddenCount = Math.max(cards.length - VISIBLE_PROJECTS, 0);

  let filter = 'all';
  let expanded = false;

  const render = () => {
    cards.forEach((card, index) => {
      const match = filter === 'all' || card.dataset.category === filter;
      const collapsed = filter === 'all' && !expanded && index >= VISIBLE_PROJECTS;
      card.classList.toggle('hidden', !match || collapsed);
    });

    // Фильтр управляет и главным проектом, и блоком «Каталог лендингов»
    featured.classList.toggle('hidden', filter !== 'all' && featured.dataset.category !== filter);
    catalog.classList.toggle('hidden', filter !== 'all' && catalog.dataset.category !== filter);

    moreBtn.hidden = filter !== 'all' || hiddenCount === 0;
    moreBtn.textContent = expanded ? t.less : t.more(hiddenCount);
    moreBtn.setAttribute('aria-expanded', String(expanded));
  };

  // Плавная перестановка (View Transitions). Где её нет, карточки переключаются сразу
  let running = 0;
  const animateChange = (change) => {
    if (reduceMotion || !document.startViewTransition) {
      change();
      return;
    }

    // Имена выдаются только на время перехода: постоянное имя у шапки отключило бы её размытие.
    // Шапка и кнопка «наверх» в списке, чтобы карточки не пролетали поверх них
    const moving = [featured, ...cards, catalog, moreBtn, header, scrollTopBtn];
    moving.forEach((el, index) => { el.style.viewTransitionName = `move-${index}`; });
    running += 1;

    const transition = document.startViewTransition(() => {
      [featured, ...cards, catalog].forEach(el => el.classList.add('aos-animate'));
      change();
    });

    transition.finished.finally(() => {
      running -= 1;
      if (running === 0) moving.forEach(el => { el.style.viewTransitionName = ''; });
    });
  };

  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      filter = btn.dataset.filter;

      buttons.forEach(b => {
        const isActive = b === btn;
        b.classList.toggle('active', isActive);
        b.setAttribute('aria-pressed', String(isActive));
      });

      animateChange(render);
    });
  });

  moreBtn.addEventListener('click', () => {
    expanded = !expanded;
    animateChange(() => {
      render();
      // После сворачивания кнопка могла уехать за экран, возвращаем её в зону видимости
      if (!expanded) moreBtn.scrollIntoView({ behavior: 'instant', block: 'center' });
    });
  });

  render();
}

// ========== Форма обратной связи (Formspree) ==========
function pluralize(n, one, few, many) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

function validateField(input) {
  const errorEl = input.closest('.form-group').querySelector('.form-error');
  const value = input.value.trim();
  let message = '';

  if (input.required && !value) {
    message = t.required;
  } else if (input.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    message = t.email;
  } else if (input.minLength > 0 && value.length < input.minLength) {
    message = t.minLength(input.minLength);
  }

  input.classList.toggle('error', Boolean(message));
  input.setAttribute('aria-invalid', String(Boolean(message)));
  errorEl.textContent = message;
  return !message;
}

function initContactForm() {
  const form = document.getElementById('contact-form');
  if (!form) return;

  const submitBtn = document.getElementById('submit-btn');
  const successEl = document.getElementById('form-success');
  const failEl = document.getElementById('form-fail');
  const fields = [...form.querySelectorAll('input[name]:not([type="hidden"]):not([name="_gotcha"]), textarea[name]')];
  const scrollOpts = { behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' };

  fields.forEach(field => {
    const errorEl = field.closest('.form-group').querySelector('.form-error');
    errorEl.id = `${field.id}-error`;
    field.setAttribute('aria-describedby', errorEl.id);
  });

  const setLoading = (isLoading) => {
    submitBtn.disabled = isLoading;
    submitBtn.classList.toggle('loading', isLoading);
    submitBtn.querySelector('.btn-text').textContent = isLoading ? t.sending : t.send;
    submitBtn.querySelector('.btn-icon').className = isLoading
      ? 'fas fa-spinner fa-spin btn-icon'
      : 'fas fa-paper-plane btn-icon';
  };

  fields.forEach(field => {
    field.addEventListener('blur', () => validateField(field));
    field.addEventListener('input', () => {
      if (field.classList.contains('error')) validateField(field);
    });
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    successEl.hidden = true;
    failEl.hidden = true;

    const results = fields.map(field => validateField(field));
    if (results.includes(false)) {
      fields[results.indexOf(false)].focus();
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' }
      });
      if (!res.ok) throw new Error(`Formspree: HTTP ${res.status}`);
      form.reset();
      successEl.hidden = false;
      successEl.scrollIntoView(scrollOpts);
    } catch (err) {
      console.error(err);
      failEl.hidden = false;
      failEl.scrollIntoView(scrollOpts);
    } finally {
      setLoading(false);
    }
  });
}