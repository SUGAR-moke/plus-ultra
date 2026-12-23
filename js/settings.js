(function () {
  const PU = window.PU, A = PU.actions, S = PU.store;
  const esc = PU.ui.esc, ic = PU.icons, money = PU.fmtMoney;
  const st = function () { return PU.state; };

  function html() {
    const p = st().profile;
    return (
      '<div class="card about-hero">' +
        '<img src="assets/emblem.png" alt="Эмблема «Плюс Ультра»">' +
        '<div class="about-name">ПЛЮС УЛЬТРА</div>' +
        '<div class="hint">Личный хаб героя · версия 1.0 · работает офлайн</div>' +
        '<div class="info-box green" style="text-align:left;margin-top:6px">' + ic('lock', 15) + '<span>Все записи хранятся только на этом устройстве: без аккаунтов, интернета и отправки на сервер.</span></div>' +
      '</div>' +

      '<div class="card">' +
        '<div class="set-title">' + ic('user', 15) + ' Профиль</div>' +
        '<form data-form="settings:profile" style="display:flex;flex-direction:column;gap:10px" autocomplete="off">' +
          '<div class="field"><label for="pf-name">Как тебя зовут</label><input class="input" id="pf-name" name="name" maxlength="30" placeholder="Имя" value="' + esc(p.name) + '"></div>' +
          '<div class="grid2">' +
            '<div class="field"><label for="pf-rm">Соседка по комнате</label><input class="input" id="pf-rm" name="roommate" maxlength="30" placeholder="Имя" value="' + esc(p.roommate) + '"></div>' +
            '<div class="field"><label for="pf-room">Комната / блок</label><input class="input" id="pf-room" name="room" maxlength="40" placeholder="общ. №3, блок 12" value="' + esc(p.room) + '"></div>' +
          '</div>' +
          '<button class="btn btn-primary" type="submit">' + ic('check', 15) + ' Сохранить профиль</button>' +
        '</form>' +
      '</div>' +

      '<div class="card">' +
        '<div class="set-title">' + ic('download', 15) + ' Данные</div>' +
        '<div style="display:flex;flex-direction:column;gap:8px">' +
          '<button class="btn btn-soft btn-block" type="button" data-act="settings:export">' + ic('download', 16) + ' Экспорт резервной копии</button>' +
          '<button class="btn btn-soft btn-block" type="button" data-act="settings:import">' + ic('upload', 16) + ' Импорт из файла</button>' +
          '<button class="btn btn-ghost btn-block" type="button" data-act="settings:demo">' + ic('sparkles', 16) + ' Загрузить демо-данные</button>' +
          '<button class="btn btn-danger btn-block" type="button" data-act="settings:clear">' + ic('trash', 16) + ' Очистить все данные</button>' +
        '</div>' +
        '<div class="hint mt8">Резервная копия — это JSON-файл со всеми записями. Сохрани его перед переносом на телефон или очисткой браузера. Демо-данные — примеры расходов, пар, заданий и заметок, чтобы посмотреть, как всё выглядит заполненным.</div>' +
      '</div>' +

      '<div class="card">' +
        '<div class="set-title">' + ic('phone', 15) + ' Установка на Android</div>' +
        '<button class="btn btn-pink btn-block" type="button" data-act="install">' + ic('download', 16) + ' Установить приложение</button>' +
        '<div class="hint mt8">Если кнопка не сработала: открой приложение в Chrome на Android → меню ⋮ → «Установить приложение» или «Добавить на главный экран». После установки оно откроется как обычное приложение, без адресной строки, и будет работать офлайн.</div>' +
        '<div class="hint mt8">Как открыть на телефоне: выложи папку <b>plus-ultra</b> на HTTPS-хостинг (например, GitHub Pages) и открой ссылку в Chrome. Либо запусти локальный сервер на ноутбуке и зайди на адрес ноутбука с телефона в той же Wi-Fi сети.</div>' +
      '</div>' +

      '<div class="hint tc" style="padding:0 8px">Цены на продукты — ориентир по Воронежской области, ноябрь–декабрь 2026. Приложение — помощник для твоих решений и не заменяет врача или финансового консультанта.</div>'
    );
  }

  /* ---------- onboarding ---------- */
  function openOnboarding() {
    const p = st().profile;
    const htmlStr =
      '<div class="onb-hero"><img src="assets/emblem.png" alt="">' +
        '<div class="onb-title">Добро пожаловать в «Плюс Ультра»!</div>' +
        '<div class="onb-text">Три вопроса — и хаб станет твоим. Всё можно поменять в настройках, а данные останутся только на этом устройстве.</div></div>' +
      '<div class="field"><label for="onb-name">Как тебя зовут?</label><input class="input" id="onb-name" name="name" maxlength="30" placeholder="Имя" value="' + esc(p.name) + '"></div>' +
      '<div class="field"><label for="onb-rm">Имя соседки по комнате (необязательно)</label><input class="input" id="onb-rm" name="roommate" maxlength="30" placeholder="Имя" value="' + esc(p.roommate) + '"></div>' +
      '<div class="grid2">' +
        '<div class="field"><label for="onb-income">Доход в месяц, ₽</label><input class="input" id="onb-income" name="income" type="number" inputmode="decimal" min="0" step="100" placeholder="12000" value="' + (st().budget.incomePlan || '') + '"></div>' +
        '<div class="field"><label for="onb-food">На продукты в месяц, ₽</label><input class="input" id="onb-food" name="food" type="number" inputmode="decimal" min="0" step="100" placeholder="5000" value="' + (st().settings.foodBudget || '') + '"></div>' +
      '</div>' +
      '<div class="hint">Если пропустить — имя будет «герой», а все суммы ты сможешь указать позже в разделе «Деньги».</div>';

    PU.ui.sheet({
      title: 'Настройка хаба', kicker: 'PLUS ULTRA // SETUP',
      html: htmlStr, submitLabel: 'Начать',
      extra: '<button type="button" class="btn btn-ghost btn-block" data-act="onb:skip">Пропустить</button>',
      onSubmit: function (data) {
        const p2 = st().profile;
        p2.name = (data.name || '').trim();
        p2.roommate = (data.roommate || '').trim();
        const inc = Math.max(0, Number(String(data.income).replace(',', '.')) || 0);
        if (inc > 0) st().budget.incomePlan = inc;
        const food = Math.max(0, Number(String(data.food).replace(',', '.')) || 0);
        if (food > 0) {
          st().settings.foodBudget = food;
          const fc = PU.nutrition.foodCat();
          if (fc) fc.limit = food;
        }
        p2.onboardingDone = true;
        S.save(); PU.render({ top: 0 });
        PU.ui.toast('Готово! Хаб настроен', 'green');
      }
    });
  }
  A['onb:skip'] = function () {
    st().profile.onboardingDone = true;
    S.save(); PU.ui.closeSheet(); PU.render();
  };

  /* ---------- actions ---------- */
  A['settings:profile'] = function (form, data) {
    const p = st().profile;
    p.name = (data.name || '').trim();
    p.roommate = (data.roommate || '').trim();
    p.room = (data.room || '').trim();
    S.save(); PU.render();
    PU.ui.toast('Профиль сохранён', 'green');
  };

  A['settings:export'] = function () {
    const payload = { app: 'plus-ultra', version: 1, exportedAt: new Date().toISOString(), state: st() };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    const url = URL.createObjectURL(blob);
    a.href = url;
    a.download = 'plus-ultra-backup-' + PU.d.today() + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    PU.ui.toast('Копия сохранена в «Загрузки»', 'green');
  };

  A['settings:import'] = function () {
    const inp = document.getElementById('import-file');
    if (!inp) return;
    inp.value = '';
    inp.click();
  };

  document.addEventListener('change', function (e) {
    const inp = e.target;
    if (!inp || inp.id !== 'import-file') return;
    const file = inp.files && inp.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function () {
      try {
        const obj = JSON.parse(String(reader.result));
        const stateObj = obj && obj.state ? obj.state : null;
        if (!obj || obj.app !== 'plus-ultra' || !stateObj || typeof stateObj !== 'object') throw new Error('bad file');
        PU.ui.confirm('Импортировать данные из файла? Текущие записи на устройстве заменятся.', function () {
          S.hydrate(stateObj); S.save();
          PU.uiState.tab = 'home'; PU.uiState.renderedTab = null;
          PU.render({ top: 0 });
          PU.ui.toast('Данные импортированы', 'green');
        }, { title: 'Импорт данных', yes: 'Импортировать', danger: false, kicker: 'Настройки' });
      } catch (err) {
        PU.ui.toast('Не получилось: это не файл резервной копии «Плюс Ультра»');
      }
    };
    reader.readAsText(file);
    inp.value = '';
  });

  function resetUiToToday() {
    const t = PU.d.today();
    const u = PU.uiState;
    u.budgetMonth = t.slice(0, 7); u.plannerDate = t; u.careWeek = PU.d.weekStart(t);
    u.calMonth = t.slice(0, 7); u.calDate = t; u.foodFilter = 'all'; u.menuSeed = 0; u.menuMode = 'budget';
    u.noteSearch = ''; u.moneySub = 'budget'; u.plannerSub = 'planner'; u.studySub = 'subjects';
  }

  A['settings:demo'] = function () {
    PU.ui.confirm('Загрузить демо-данные — примеры расходов, пар, заданий и заметок? Текущие записи заменятся.', function () {
      PU.state = S.demoState();
      S.save(); resetUiToToday();
      PU.uiState.tab = 'home';
      PU.render({ top: 0 });
      PU.ui.toast('Демо-данные загружены', 'green');
    }, { title: 'Демо-режим', yes: 'Загрузить демо', danger: false, kicker: 'Настройки' });
  };

  A['settings:clear'] = function () {
    PU.ui.confirm('Удалить ВСЕ данные с этого устройства? Расходы, расписание, учёба, заметки — всё исчезнет без возможности отмены.', function () {
      S.reset();
      resetUiToToday();
      PU.uiState.tab = 'home';
      PU.render({ top: 0 });
      PU.ui.toast('Все данные удалены');
      setTimeout(function () { openOnboarding(); }, 320);
    }, { title: 'Очистить всё', yes: 'Удалить всё', kicker: 'Настройки' });
  };

  A.install = async function () {
    const ev = PU.installPrompt;
    if (ev) {
      try { ev.prompt(); const choice = await ev.userChoice; } catch (e) {}
      PU.installPrompt = null;
      return;
    }
    PU.ui.toast('Открой в Chrome на Android → меню ⋮ → «Установить приложение»');
  };

  PU.settings = { html: html, openOnboarding: openOnboarding };
})();
