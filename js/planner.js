(function () {
  const PU = window.PU, A = PU.actions, S = PU.store;
  const esc = PU.ui.esc, ic = PU.icons;
  const st = function () { return PU.state; };
  const ui = function () { return PU.uiState; };

  function habitStreak(h) {
    const t = PU.d.today();
    let day = h.log.indexOf(t) !== -1 ? t : PU.d.add(t, -1);
    if (h.log.indexOf(day) === -1) return 0;
    let n = 0;
    while (h.log.indexOf(day) !== -1) { n++; day = PU.d.add(day, -1); }
    return n;
  }
  function habitIcon(h) { return h.icon || 'star'; }

  function html() {
    const today = PU.d.today();
    const day = ui().plannerDate || today;
    const wkStart = PU.d.weekStart(day);
    const wkDates = [];
    for (let i = 0; i < 7; i++) wkDates.push(PU.d.add(wkStart, i));

    /* ---- week strip ---- */
    const strip = wkDates.map(function (d) {
      const cls = 'ws-day' + (d === day ? ' is-sel' : '') + (d === today ? ' is-today' : '');
      return '<button type="button" class="' + cls + '" data-act="planner:day" data-date="' + d + '" aria-label="' + esc(PU.d.fmtDayMonth(d)) + '">' +
        '<small>' + PU.d.wdName(d, true) + '</small><b>' + Number(d.slice(8, 10)) + '</b></button>';
    }).join('');
    const stripCard =
      '<div class="card tight">' +
        '<div class="ws-nav"><div class="ws-nav-title">' + esc(PU.chores.weekRangeLabel(wkStart)) + '</div>' +
          '<div class="btn-row">' +
            (day !== today ? '<button class="link-btn" type="button" data-act="planner:today">Сегодня</button>' : '') +
            '<button class="icon-btn" type="button" data-act="planner:week" data-dir="-1" aria-label="Предыдущая неделя" style="width:30px;height:30px">' + ic('chevronLeft', 17) + '</button>' +
            '<button class="icon-btn" type="button" data-act="planner:week" data-dir="1" aria-label="Следующая неделя" style="width:30px;height:30px">' + ic('chevronRight', 17) + '</button>' +
          '</div></div>' +
        '<div class="week-strip">' + strip + '</div>' +
      '</div>';

    /* ---- day tasks ---- */
    const tasks = st().planner.tasks.filter(function (t) { return t.date === day; })
      .sort(function (a, b) { return (a.time || '99:99').localeCompare(b.time || '99:99') || a.title.localeCompare(b.title, 'ru'); });
    const doneCount = tasks.filter(function (t) { return t.done; }).length;
    const taskRows = tasks.length ? tasks.map(function (t) {
      return '<div class="row' + (t.done ? ' is-done' : '') + '">' +
        '<button type="button" class="check' + (t.done ? ' is-on' : '') + '" data-act="planner:toggle-task" data-id="' + esc(t.id) + '" aria-label="Выполнено">' + (t.done ? ic('check', 14) : '') + '</button>' +
        '<span class="time-chip' + (t.time ? '' : ' none') + '">' + (t.time ? esc(t.time) : '—') + '</span>' +
        '<button type="button" class="row-main" style="border:0;background:none;padding:0;text-align:left;font:inherit;color:inherit;cursor:pointer" data-act="planner:task-edit" data-id="' + esc(t.id) + '">' +
          '<span class="row-title" style="display:block">' + esc(t.title) + '</span></button>' +
      '</div>';
    }).join('') : PU.ui.empty('notebook', 'На этот день дел нет', 'Добавь одно небольшое дело — например, 20 минут чтения или повторение темы.', true);

    const dayLabel = (day === today ? 'Сегодня' : day === PU.d.add(today, 1) ? 'Завтра' : day === PU.d.add(today, -1) ? 'Вчера' : PU.d.wdName(day)) + ', ' + PU.d.fmtDayMonth(day);
    const dayCard =
      '<div class="card">' +
        '<div class="sec-head"><div class="sec-title"><i></i>Дела · ' + esc(dayLabel) + '</div>' +
          '<button class="link-btn" type="button" data-act="planner:task-new" data-date="' + day + '">' + ic('plus', 13) + ' Дело</button></div>' +
        (tasks.length ? '<div class="flex between center" style="margin-bottom:2px"><span class="hint">Выполнено ' + doneCount + ' из ' + tasks.length + '</span><span class="pill soft">' + (tasks.length ? Math.round(doneCount / tasks.length * 100) : 0) + '%</span></div>' : '') +
        '<div class="rows">' + taskRows + '</div>' +
      '</div>';

    /* ---- habits ---- */
    const habits = st().planner.habits;
    const habitRows = habits.length ? habits.map(function (h) {
      const onDay = h.log.indexOf(day) !== -1;
      const weekDone = wkDates.filter(function (d) { return h.log.indexOf(d) !== -1; }).length;
      const dots = wkDates.map(function (d) {
        return '<span class="hdot' + (h.log.indexOf(d) !== -1 ? ' is-on' : '') + (d === today ? ' is-today' : '') + '"></span>';
      }).join('');
      const streak = habitStreak(h);
      return '<div class="habit">' +
        '<div class="habit-ico">' + ic(habitIcon(h), 18) + '</div>' +
        '<div class="row-main">' +
          '<button type="button" style="border:0;background:none;padding:0;text-align:left;font:inherit;color:inherit;cursor:pointer;display:block" data-act="planner:habit-edit" data-id="' + esc(h.id) + '">' +
            '<span class="row-title" style="display:block">' + esc(h.title) + '</span></button>' +
          '<div class="row-sub">' + (h.minutes ? h.minutes + ' мин · ' : '') + weekDone + ' из ' + h.target + ' на этой неделе' +
            (streak >= 2 ? ' · <span class="streak">' + ic('flame', 11) + ' ' + streak + ' ' + PU.d.plural(streak, ['день', 'дня', 'дней']) + ' подряд</span>' : '') + '</div>' +
          '<div class="habit-dots">' + dots + '</div>' +
        '</div>' +
        '<button type="button" class="big-check' + (onDay ? ' is-on' : '') + '" data-act="planner:habit-toggle" data-id="' + esc(h.id) + '" data-date="' + day + '" aria-label="Отметить привычку">' + (onDay ? ic('check', 18) : '') + '</button>' +
      '</div>';
    }).join('') : PU.ui.empty('target', 'Привычек пока нет', 'Добавь привычку — чтение, корейский или что-то своё — и отмечай выполнение.');

    const habitCard =
      '<div class="card">' +
        '<div class="sec-head"><div class="sec-title"><i></i>Привычки</div>' +
          '<button class="link-btn" type="button" data-act="planner:habit-new">' + ic('plus', 13) + ' Привычка</button></div>' +
        habitRows +
        '<div class="hint mt8">Отметка ставится на выбранный день (подсвечен в ленте). Точки — дни недели, цель — сколько раз в неделю.</div>' +
      '</div>';

    return stripCard + dayCard + habitCard;
  }

  /* ---------- task sheet ---------- */
  function openTaskSheet(task, date) {
    const edit = !!task;
    const cur = task || { title: '', time: '', date: date || ui().plannerDate || PU.d.today() };
    const htmlStr =
      '<div class="field"><label for="pt-title">Что сделать</label><input class="input" id="pt-title" name="title" maxlength="80" placeholder="Например, прочитать 20 страниц" value="' + esc(cur.title) + '"></div>' +
      '<div class="grid2">' +
        '<div class="field"><label for="pt-date">Дата</label><input class="input" id="pt-date" name="date" type="date" value="' + esc(cur.date) + '"></div>' +
        '<div class="field"><label for="pt-time">Время (необязательно)</label><input class="input" id="pt-time" name="time" type="time" value="' + esc(cur.time || '') + '"></div>' +
      '</div>' +
      (edit ? '<button type="button" class="btn btn-danger btn-block" data-act="planner:task-del" data-id="' + esc(task.id) + '">' + ic('trash', 16) + ' Удалить дело</button>' : '');

    PU.ui.sheet({
      title: edit ? 'Дело' : 'Новое дело',
      kicker: 'Планер',
      html: htmlStr,
      onSubmit: function (data) {
        const title = (data.title || '').trim();
        if (!title) { PU.ui.toast('Напиши, что нужно сделать'); return false; }
        if (!data.date) { PU.ui.toast('Укажи дату'); return false; }
        const time = data.time || '';
        if (edit) { task.title = title; task.date = data.date; task.time = time; }
        else { st().planner.tasks.push({ id: PU.uid('pt'), title: title, date: data.date, time: time, done: false }); }
        ui().plannerDate = data.date;
        S.save(); PU.render(); PU.ui.toast(edit ? 'Дело обновлено' : 'Дело добавлено', 'green');
      }
    });
  }

  /* ---------- habit sheet ---------- */
  function openHabitSheet(habit) {
    const edit = !!habit;
    const cur = habit || { title: '', minutes: 15, target: 5, icon: 'book' };
    const iconChoices = PU.HABIT_ICONS.map(function (x) {
      return '<label class="choice"><input type="radio" name="icon" value="' + x[0] + '"' + (cur.icon === x[0] ? ' checked' : '') + '><span>' + ic(x[0], 14) + ' ' + esc(x[1]) + '</span></label>';
    }).join('');
    const targetOpts = [1, 2, 3, 4, 5, 6, 7].map(function (n) {
      return '<option value="' + n + '"' + (Number(cur.target) === n ? ' selected' : '') + '>' + n + ' ' + PU.d.plural(n, ['раз', 'раза', 'раз']) + ' в неделю</option>';
    }).join('');
    const htmlStr =
      '<div class="field"><label for="hb-title">Привычка</label><input class="input" id="hb-title" name="title" maxlength="40" placeholder="Например, Чтение" value="' + esc(cur.title) + '"></div>' +
      '<div class="grid2">' +
        '<div class="field"><label for="hb-min">Сколько минут</label><input class="input" id="hb-min" name="minutes" type="number" inputmode="numeric" min="1" max="300" step="5" value="' + esc(cur.minutes || 15) + '"></div>' +
        '<div class="field"><label for="hb-target">Цель</label><select class="input" id="hb-target" name="target">' + targetOpts + '</select></div>' +
      '</div>' +
      '<div class="field"><span class="field-label">Иконка</span><div class="choices">' + iconChoices + '</div></div>' +
      (edit ? '<button type="button" class="btn btn-danger btn-block" data-act="planner:habit-del" data-id="' + esc(habit.id) + '">' + ic('trash', 16) + ' Удалить привычку</button>' : '');

    PU.ui.sheet({
      title: edit ? 'Привычка' : 'Новая привычка',
      kicker: 'Планер',
      html: htmlStr,
      onSubmit: function (data) {
        const title = (data.title || '').trim();
        if (!title) { PU.ui.toast('Напиши название привычки'); return false; }
        const minutes = Math.max(1, Math.min(300, Math.round(Number(data.minutes) || 15)));
        const target = Math.max(1, Math.min(7, Math.round(Number(data.target) || 5)));
        const icon = data.icon || 'star';
        if (edit) { habit.title = title; habit.minutes = minutes; habit.target = target; habit.icon = icon; }
        else { st().planner.habits.push({ id: PU.uid('h'), title: title, icon: icon, minutes: minutes, target: target, log: [] }); }
        S.save(); PU.render(); PU.ui.toast(edit ? 'Привычка обновлена' : 'Привычка добавлена', 'green');
      }
    });
  }

  /* ---------- actions ---------- */
  A['planner:day'] = function (el) { ui().plannerDate = el.dataset.date; PU.render(); };
  A['planner:week'] = function (el) {
    ui().plannerDate = PU.d.add(ui().plannerDate || PU.d.today(), Number(el.dataset.dir) * 7);
    PU.render();
  };
  A['planner:today'] = function () { ui().plannerDate = PU.d.today(); PU.render(); };
  A['planner:task-new'] = function (el) { openTaskSheet(null, el.dataset.date || ui().plannerDate); };
  A['planner:task-edit'] = function (el) {
    const t = st().planner.tasks.find(function (x) { return x.id === el.dataset.id; });
    if (t) openTaskSheet(t);
  };
  A['planner:task-del'] = function (el) {
    const id = el.dataset.id;
    PU.ui.confirm('Удалить это дело?', function () {
      st().planner.tasks = st().planner.tasks.filter(function (x) { return x.id !== id; });
      S.save(); PU.render(); PU.ui.toast('Дело удалено');
    }, { kicker: 'Планер' });
  };
  A['planner:toggle-task'] = function (el) {
    const t = st().planner.tasks.find(function (x) { return x.id === el.dataset.id; });
    if (!t) return;
    t.done = !t.done; S.save();
    if (t.done) PU.ui.toast('Дело выполнено', 'green');
    PU.render();
  };
  A['planner:habit-new'] = function () { openHabitSheet(null); };
  A['planner:habit-edit'] = function (el) {
    const h = st().planner.habits.find(function (x) { return x.id === el.dataset.id; });
    if (h) openHabitSheet(h);
  };
  A['planner:habit-del'] = function (el) {
    const id = el.dataset.id;
    const h = st().planner.habits.find(function (x) { return x.id === id; });
    if (!h) return;
    PU.ui.confirm('Удалить привычку «' + h.title + '» вместе с историей отметок?', function () {
      st().planner.habits = st().planner.habits.filter(function (x) { return x.id !== id; });
      S.save(); PU.render(); PU.ui.toast('Привычка удалена');
    }, { kicker: 'Планер' });
  };
  A['planner:habit-toggle'] = function (el) {
    const h = st().planner.habits.find(function (x) { return x.id === el.dataset.id; });
    if (!h) return;
    const date = el.dataset.date || PU.d.today();
    const i = h.log.indexOf(date);
    if (i >= 0) { h.log.splice(i, 1); S.save(); PU.render(); return; }
    h.log.push(date);
    const wkStart = PU.d.weekStart(date);
    let n = 0;
    for (let k = 0; k < 7; k++) if (h.log.indexOf(PU.d.add(wkStart, k)) !== -1) n++;
    S.save(); PU.render();
    if (n === Number(h.target)) PU.ui.toast('Цель недели по привычке «' + h.title + '» выполнена!', 'green');
    else if (n > Number(h.target)) PU.ui.toast('«' + h.title + '»: уже ' + n + ' за неделю — так держать!', 'green');
    else PU.ui.toast('«' + h.title + '»: отмечено', 'green');
  };

  PU.planner = { html: html, habitStreak: habitStreak };
})();
