(function () {
  const PU = window.PU;
  const A = PU.actions = PU.actions || {};
  const ic = PU.icons;

  PU.state = PU.store.load();
  const TODAY = PU.d.today();
  PU.uiState = {
    tab: 'home', prevTab: 'home', renderedTab: null, scroll: {},
    moneySub: 'budget', plannerSub: 'planner', studySub: 'subjects',
    plannerDate: TODAY, careWeek: PU.d.weekStart(TODAY), budgetMonth: TODAY.slice(0, 7),
    calMonth: TODAY.slice(0, 7), calDate: TODAY,
    foodFilter: 'all', menuMode: 'budget', menuSeed: 0, noteSearch: ''
  };
  PU.installPrompt = null;

  const TABS = [
    { id: 'home', label: 'Главная', icon: 'home' },
    { id: 'money', label: 'Деньги', icon: 'wallet' },
    { id: 'care', label: 'Быт', icon: 'broom' },
    { id: 'planner', label: 'Планер', icon: 'notebook' },
    { id: 'study', label: 'Учёба', icon: 'cap' }
  ];
  const TAB_TITLES = { home: 'главная', money: 'деньги', care: 'быт', planner: 'планер', study: 'учёба', settings: 'настройки' };

  function seg(key, items) {
    return '<div class="seg" role="tablist">' + items.map(function (it) {
      const v = it[0], l = it[1];
      return '<button type="button" class="seg-btn' + (PU.uiState[key] === v ? ' is-on' : '') + '" data-act="ui:seg" data-key="' + PU.ui.esc(key) + '" data-val="' + PU.ui.esc(v) + '">' + PU.ui.esc(l) + '</button>';
    }).join('') + '</div>';
  }

  PU.views = {
    home: function () { return PU.dashboard.html(); },
    money: function () {
      return seg('moneySub', [['budget', 'Бюджет'], ['nutrition', 'Питание']]) +
        (PU.uiState.moneySub === 'nutrition' ? PU.nutrition.html() : PU.budget.html());
    },
    care: function () { return PU.chores.html(); },
    planner: function () {
      const sub = PU.uiState.plannerSub;
      const body = sub === 'calendar' ? PU.calendar.html()
        : sub === 'notes' ? PU.notes.notesHtml()
        : sub === 'lists' ? PU.notes.listsHtml()
        : PU.planner.html();
      return seg('plannerSub', [['planner', 'Планер'], ['calendar', 'Календарь'], ['notes', 'Заметки'], ['lists', 'Списки']]) + body;
    },
    study: function () {
      return seg('studySub', [['subjects', 'Предметы'], ['classes', 'Расписание'], ['homework', 'Задания'], ['session', 'Сессия']]) + PU.study.html();
    },
    settings: function () { return PU.settings.html(); }
  };

  /* ---------- chrome ---------- */
  function renderTabbar() {
    const el = document.getElementById('tabbar');
    if (!el) return;
    el.innerHTML = TABS.map(function (t) {
      const active = PU.uiState.tab === t.id;
      return '<button type="button" class="tab' + (active ? ' is-active' : '') + '" data-act="nav" data-tab="' + t.id + '" aria-label="' + t.label + '"' + (active ? ' aria-current="page"' : '') + '>' +
        '<span class="tab-ico">' + ic(t.icon, 21) + '</span><span class="tab-lbl">' + t.label + '</span></button>';
    }).join('');
  }

  function renderAppbar() {
    const el = document.getElementById('appbar');
    if (!el) return;
    if (PU.uiState.tab === 'settings') {
      el.innerHTML = '<div class="appbar-brand">' +
        '<button class="icon-btn" type="button" data-act="settings-back" aria-label="Назад">' + ic('chevronLeft', 20) + '</button>' +
        '<div><div class="appbar-name">НАСТРОЙКИ</div><span class="appbar-date">профиль, данные, установка</span></div></div>';
      return;
    }
    el.innerHTML = '<div class="appbar-brand">' +
        '<img src="assets/emblem.png" alt="Эмблема">' +
        '<div><div class="appbar-name">ПЛЮС УЛЬТРА</div><span class="appbar-date">' + PU.ui.esc(PU.d.fmtFull(TODAY)) + '</span></div>' +
      '</div>' +
      '<div class="appbar-actions"><button class="icon-btn" type="button" data-act="go-settings" aria-label="Настройки">' + ic('settings', 20) + '</button></div>';
  }

  function render(opts) {
    opts = opts || {};
    const view = document.getElementById('view');
    if (!view) return;
    const st = PU.uiState;
    const sameTab = st.renderedTab === st.tab;
    let target = sameTab ? view.scrollTop : (st.scroll[st.tab] || 0);
    if (opts.top != null) target = opts.top;
    renderAppbar();
    renderTabbar();
    const fn = PU.views[st.tab] || PU.views.home;
    try {
      view.innerHTML = '<div class="page">' + fn() + '</div>';
    } catch (err) {
      console.error('Ошибка отрисовки', err);
      view.innerHTML = '<div class="page"><div class="card">' + PU.ui.empty('alert', 'Не получилось отрисовать раздел', 'Обнови страницу. Если ошибка повторится — данные в безопасности, они в localStorage.', true) + '</div></div>';
    }
    view.scrollTop = target;
    st.renderedTab = st.tab;
    document.title = 'Плюс Ультра — ' + (TAB_TITLES[st.tab] || 'личный хаб');
  }
  PU.render = render;

  function rememberScroll() {
    const view = document.getElementById('view');
    if (view && PU.uiState.renderedTab) PU.uiState.scroll[PU.uiState.renderedTab] = view.scrollTop;
  }

  A.nav = function (el) {
    const tab = el.dataset.tab;
    if (tab === PU.uiState.tab) { render({ top: 0 }); return; }
    rememberScroll();
    PU.uiState.tab = tab;
    render();
  };
  A['go-settings'] = function () {
    rememberScroll();
    PU.uiState.prevTab = PU.uiState.tab;
    PU.uiState.tab = 'settings';
    render();
  };
  A['settings-back'] = function () {
    PU.uiState.tab = PU.uiState.prevTab && PU.uiState.prevTab !== 'settings' ? PU.uiState.prevTab : 'home';
    render();
  };
  A['go-sub'] = function (el) {
    const d = el.dataset;
    rememberScroll();
    PU.uiState.tab = d.tab || 'home';
    if (d.key && d.val) PU.uiState[d.key] = d.val;
    const t = PU.d.today();
    if (d.key === 'plannerSub' && d.val === 'calendar') { PU.uiState.calDate = t; PU.uiState.calMonth = t.slice(0, 7); }
    if (d.key === 'plannerSub' && d.val === 'planner') { PU.uiState.plannerDate = t; }
    if (d.key === 'studySub' && d.val === 'classes') { /* как есть */ }
    render({ top: 0 });
  };

  /* ---------- global events ---------- */
  document.addEventListener('click', function (e) {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    const fn = A[act];
    if (!fn) { console.warn('Нет действия:', act); return; }
    if (el.tagName === 'A') e.preventDefault();
    try { fn(el, e); } catch (err) { console.error('Ошибка действия ' + act, err); PU.ui.toast('Что-то пошло не так — попробуй ещё раз'); }
  });

  document.addEventListener('change', function (e) {
    const el = e.target.closest('[data-change]');
    if (!el) return;
    const fn = A[el.dataset.change];
    if (fn) { try { fn(el, e); } catch (err) { console.error(err); } }
  });

  document.addEventListener('input', function (e) {
    const el = e.target.closest('[data-input]');
    if (!el) return;
    const fn = A[el.dataset.input];
    if (fn) { try { fn(el, e); } catch (err) { console.error(err); } }
  });

  document.addEventListener('submit', function (e) {
    const f = e.target.closest('form[data-form]');
    if (!f) return;
    e.preventDefault();
    const data = {};
    const fd = new FormData(f);
    fd.forEach(function (v, k) { data[k] = typeof v === 'string' ? v.trim() : v; });
    const fn = A[f.dataset.form];
    if (fn) { try { fn(f, data, e); } catch (err) { console.error(err); PU.ui.toast('Что-то пошло не так — попробуй ещё раз'); } }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') PU.ui.closeSheet();
  });

  /* ---------- clock ---------- */
  function updateClock() {
    const el = document.getElementById('sb-time');
    if (!el) return;
    const d = new Date();
    el.textContent = PU.d.pad2(d.getHours()) + ':' + PU.d.pad2(d.getMinutes());
  }
  updateClock();
  setInterval(updateClock, 20000);

  /* ---------- PWA ---------- */
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    PU.installPrompt = e;
  });
  window.addEventListener('appinstalled', function () {
    PU.installPrompt = null;
    PU.ui.toast('Приложение установлено на устройство', 'green');
  });
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function (err) { console.warn('Service worker не зарегистрирован', err); });
    });
  }

  /* ---------- start ---------- */
  const hash = (location.hash || '').replace('#', '');
  if (hash && TABS.some(function (t) { return t.id === hash; })) PU.uiState.tab = hash;

  render();
  if (!PU.state.profile.onboardingDone) {
    setTimeout(function () { PU.settings.openOnboarding(); }, 420);
  }
})();
