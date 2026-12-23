(function () {
  const PU = window.PU, A = PU.actions, S = PU.store;
  const esc = PU.ui.esc, ic = PU.icons;
  const st = function () { return PU.state; };
  const ui = function () { return PU.uiState; };

  function assigneeFor(task, date) {
    if (task.assignee === 'alt') {
      const idx = PU.d.weekIndex(date);
      return (((idx % 2) + 2) % 2 === 0) ? 'me' : 'roommate';
    }
    return task.assignee || 'me';
  }
  function assigneeLabel(kind) {
    const p = st().profile;
    if (kind === 'me') return 'Ты';
    if (kind === 'roommate') return p.roommate ? p.roommate : 'Соседка';
    return 'Вместе';
  }
  function assigneeClass(kind) { return kind === 'me' ? 'me' : kind === 'roommate' ? 'rm' : 'both'; }

  function isDone(taskId, date) {
    const arr = st().chores.log[date];
    return !!arr && arr.indexOf(taskId) !== -1;
  }
  function toggle(taskId, date) {
    const log = st().chores.log;
    const arr = log[date] || (log[date] = []);
    const i = arr.indexOf(taskId);
    if (i >= 0) arr.splice(i, 1); else arr.push(taskId);
    if (!arr.length) delete log[date];
  }
  function todays(date) {
    const wd = PU.d.wd(date);
    return st().chores.tasks
      .filter(function (t) { return Array.isArray(t.days) && t.days.indexOf(wd) !== -1; })
      .map(function (t) { return { task: t, kind: assigneeFor(t, date) }; })
      .sort(function (a, b) { return (a.task.time || '99:99').localeCompare(b.task.time || '99:99') || a.task.title.localeCompare(b.task.title, 'ru'); });
  }
  function sortedTasks() {
    return st().chores.tasks.slice().sort(function (a, b) {
      return (a.time || '99:99').localeCompare(b.time || '99:99') || a.title.localeCompare(b.title, 'ru');
    });
  }
  function weekRangeLabel(start) {
    const end = PU.d.add(start, 6);
    const d1 = PU.d.parse(start), d2 = PU.d.parse(end);
    if (d1.getMonth() === d2.getMonth()) return d1.getDate() + '–' + d2.getDate() + ' ' + PU.d.MONTHS_GEN[d1.getMonth()];
    return d1.getDate() + ' ' + PU.d.MONTHS_GEN[d1.getMonth()] + ' – ' + d2.getDate() + ' ' + PU.d.MONTHS_GEN[d2.getMonth()];
  }
  function planMessage(date) {
    const list = todays(date).filter(function (x) { return x.kind === 'roommate' || x.kind === 'both'; });
    if (!list.length) return null;
    const rm = st().profile.roommate;
    const lines = ['Привет' + (rm ? ', ' + rm : '') + '! План по общежитию на ' + PU.d.fmtDayMonth(date) + ' (' + PU.d.wdName(date) + '):'];
    list.forEach(function (x) {
      lines.push('• ' + x.task.title + ' — ' + (x.kind === 'both' ? 'вместе' : 'на тебе'));
    });
    return lines.join('\n');
  }

  function html() {
    const today = PU.d.today();
    const wkStart = ui().careWeek || PU.d.weekStart(today);
    const tasks = sortedTasks();
    const todayList = todays(today);
    const doneToday = todayList.filter(function (x) { return isDone(x.task.id, today); }).length;

    /* ---- today ---- */
    const todayRows = todayList.length ? todayList.map(function (x) {
      const t = x.task, done = isDone(t.id, today);
      const area = PU.AREAS[t.area] || PU.AREAS.other;
      return '<div class="row' + (done ? ' is-done' : '') + '">' +
        '<button type="button" class="check' + (done ? ' is-on' : '') + '" data-act="care:toggle" data-task="' + esc(t.id) + '" data-date="' + today + '" aria-label="Отметить выполненным">' + (done ? ic('check', 14) : '') + '</button>' +
        '<div class="row-main"><div class="row-title">' + esc(t.title) + '</div>' +
          '<div class="row-sub">' + ic(area.icon, 11) + ' ' + esc(area.label) + (t.time ? ' · ' + esc(t.time) : '') + '</div></div>' +
        '<span class="assignee ' + assigneeClass(x.kind) + '">' + esc(assigneeLabel(x.kind)) + '</span>' +
      '</div>';
    }).join('') : PU.ui.empty('broom', 'На сегодня дел нет', 'Отдыхай или добавь задачу в недельный план — например, уборку или готовку.', true);

    const todayCard =
      '<div class="card">' +
        '<div class="sec-head"><div class="sec-title"><i></i>Сегодня · ' + esc(PU.d.fmtDayMonth(today)) + '</div>' +
          '<span class="pill soft">' + doneToday + ' из ' + todayList.length + '</span></div>' +
        (todayList.length ? '<div style="margin-bottom:4px">' + PU.ui.bar(todayList.length ? doneToday / todayList.length * 100 : 0, 'is-thin') + '</div>' : '') +
        '<div class="rows">' + todayRows + '</div>' +
        '<button type="button" class="btn btn-soft btn-block mt12" data-act="care:copy-plan">' + ic('copy', 15) + ' Скопировать план для соседки</button>' +
      '</div>';

    /* ---- week table ---- */
    const wkDates = [];
    for (let i = 0; i < 7; i++) wkDates.push(PU.d.add(wkStart, i));
    const head = '<div class="wt-head"><div class="wt-name">Задача</div>' + wkDates.map(function (d) {
      return '<div class="wt-h' + (d === today ? ' is-today' : '') + '">' + PU.d.wdName(d, true) + '<b>' + Number(d.slice(8, 10)) + '</b></div>';
    }).join('') + '</div>';

    let table;
    if (!tasks.length) {
      table = PU.ui.empty('broom', 'Задач пока нет', 'Добавь первое дело: вынос мусора, полы, готовка — и назначь, кто отвечает.');
    } else {
      table = '<div class="wt">' + head + tasks.map(function (t) {
        const area = PU.AREAS[t.area] || PU.AREAS.other;
        const cells = wkDates.map(function (d) {
          const planned = t.days.indexOf(PU.d.wd(d)) !== -1;
          if (!planned) return '<span class="wt-cell is-off">·</span>';
          const done = isDone(t.id, d);
          return '<button type="button" class="wt-cell can' + (done ? ' is-done' : '') + (d === today ? ' is-today-col' : '') + '" data-act="care:toggle" data-task="' + esc(t.id) + '" data-date="' + d + '" aria-label="' + (done ? 'Снять отметку' : 'Отметить') + '">' + (done ? ic('check', 14) : '') + '</button>';
        }).join('');
        return '<div class="wt-row"><button type="button" class="wt-name" data-act="care:task-edit" data-id="' + esc(t.id) + '">' + esc(t.title) + '<small>' + esc(area.label) + (t.time ? ' · ' + esc(t.time) : '') + '</small></button>' + cells + '</div>';
      }).join('') + '</div>' +
        '<div class="wt-legend">✓ — выполнено · · — не запланировано. Нажми на название задачи, чтобы изменить дни или ответственного.</div>';
    }

    const weekCard =
      '<div class="card">' +
        '<div class="sec-head" style="margin-bottom:4px"><div class="sec-title"><i></i>Неделя</div>' +
          '<div class="btn-row">' +
            '<button class="icon-btn" type="button" data-act="care:week" data-dir="-1" aria-label="Предыдущая неделя" style="width:30px;height:30px">' + ic('chevronLeft', 17) + '</button>' +
            '<button class="link-btn" type="button" data-act="care:week-now">Эта неделя</button>' +
            '<button class="icon-btn" type="button" data-act="care:week" data-dir="1" aria-label="Следующая неделя" style="width:30px;height:30px">' + ic('chevronRight', 17) + '</button>' +
          '</div></div>' +
        '<div class="ws-nav"><div class="ws-nav-title">' + esc(weekRangeLabel(wkStart)) + '</div>' +
          '<button class="link-btn" type="button" data-act="care:task-new">' + ic('plus', 13) + ' Задача</button></div>' +
        table +
      '</div>';

    /* ---- balance ---- */
    const stats = { me: 0, roommate: 0, both: 0 };
    wkDates.forEach(function (d) {
      (st().chores.log[d] || []).forEach(function (id) {
        const t = tasks.find(function (x) { return x.id === id; });
        if (!t) return;
        const k = assigneeFor(t, d);
        stats[k] = (stats[k] || 0) + 1;
      });
    });
    const totalDone = stats.me + stats.roommate + stats.both;
    const balanceCard = totalDone > 0 ?
      '<div class="card tight"><div class="flex between center wrap gap6">' +
        '<span class="small strong muted">Сделано за неделю</span>' +
        '<div class="btn-row">' +
          '<span class="assignee me">Ты: ' + stats.me + '</span>' +
          '<span class="assignee rm">' + esc(assigneeLabel('roommate')) + ': ' + stats.roommate + '</span>' +
          '<span class="assignee both">Вместе: ' + stats.both + '</span>' +
        '</div></div></div>' : '';

    return todayCard + weekCard + balanceCard;
  }

  /* ---------- task sheet ---------- */
  function openTaskSheet(task) {
    const edit = !!task;
    const cur = task || {
      title: '', area: 'room', days: [PU.d.wd(PU.d.today())],
      assignee: 'alt', time: '', note: ''
    };
    const dayChoices = PU.d.WD_SHORT.map(function (lbl, i) {
      return '<label class="choice"><input type="checkbox" name="days" value="' + (i + 1) + '"' + (cur.days.indexOf(i + 1) !== -1 ? ' checked' : '') + '><span>' + lbl + '</span></label>';
    }).join('');
    const areaOpts = Object.keys(PU.AREAS).map(function (k) {
      return '<option value="' + k + '"' + (cur.area === k ? ' selected' : '') + '>' + esc(PU.AREAS[k].label) + '</option>';
    }).join('');
    const asg = [['me', 'Ты'], ['roommate', st().profile.roommate || 'Соседка'], ['both', 'Вместе'], ['alt', 'По очереди']];
    const asgChoices = asg.map(function (x) {
      const v = x[0], l = x[1];
      return '<label class="choice"><input type="radio" name="assignee" value="' + v + '"' + (cur.assignee === v ? ' checked' : '') + '><span>' + esc(l) + '</span></label>';
    }).join('');
    const htmlStr =
      '<div class="field"><label for="ch-title">Что сделать</label><input class="input" id="ch-title" name="title" maxlength="60" placeholder="Например, протереть полы в комнате" value="' + esc(cur.title) + '"></div>' +
      '<div class="grid2">' +
        '<div class="field"><label for="ch-area">Зона</label><select class="input" id="ch-area" name="area">' + areaOpts + '</select></div>' +
        '<div class="field"><label for="ch-time">Время (необязательно)</label><input class="input" id="ch-time" name="time" type="time" value="' + esc(cur.time || '') + '"></div>' +
      '</div>' +
      '<div class="field"><span class="field-label">Дни недели</span><div class="choices">' + dayChoices + '</div></div>' +
      '<div class="field"><span class="field-label">Кто отвечает</span><div class="choices">' + asgChoices + '</div>' +
        '<div class="hint">«По очереди» — неделя на тебе, следующая на соседке.</div></div>' +
      '<div class="field"><label for="ch-note">Заметка</label><input class="input" id="ch-note" name="note" maxlength="80" placeholder="Например, средство для пола в шкафчике" value="' + esc(cur.note || '') + '"></div>' +
      (edit ? '<button type="button" class="btn btn-danger btn-block" data-act="care:task-del" data-id="' + esc(task.id) + '">' + ic('trash', 16) + ' Удалить задачу</button>' : '');

    PU.ui.sheet({
      title: edit ? 'Задача по быту' : 'Новая задача',
      kicker: 'Быт',
      html: htmlStr,
      onSubmit: function (data, form) {
        const title = (data.title || '').trim();
        if (!title) { PU.ui.toast('Напиши, что нужно сделать'); return false; }
        const days = Array.prototype.slice.call(form.querySelectorAll('input[name="days"]:checked')).map(function (x) { return Number(x.value); }).sort();
        if (!days.length) { PU.ui.toast('Выбери хотя бы один день недели'); return false; }
        const obj = {
          title: title, area: data.area || 'room', days: days,
          assignee: data.assignee || 'me', time: data.time || '', note: (data.note || '').trim()
        };
        if (edit) { Object.assign(task, obj); }
        else { obj.id = PU.uid('ch'); st().chores.tasks.push(obj); }
        S.save(); PU.render(); PU.ui.toast(edit ? 'Задача обновлена' : 'Задача добавлена', 'green');
      }
    });
  }

  /* ---------- actions ---------- */
  A['care:week'] = function (el) {
    const cur = ui().careWeek || PU.d.weekStart(PU.d.today());
    ui().careWeek = PU.d.add(cur, Number(el.dataset.dir) * 7);
    PU.render();
  };
  A['care:week-now'] = function () { ui().careWeek = PU.d.weekStart(PU.d.today()); PU.render(); };
  A['care:toggle'] = function (el) {
    const taskId = el.dataset.task, date = el.dataset.date;
    toggle(taskId, date);
    S.save();
    if (date === PU.d.today()) {
      const list = todays(date);
      const allDone = list.length > 0 && list.every(function (x) { return isDone(x.task.id, date); });
      if (allDone) PU.ui.toast('Все дела по быту на сегодня сделаны!', 'green');
    }
    PU.render();
  };
  A['care:task-new'] = function () { openTaskSheet(null); };
  A['care:task-edit'] = function (el) {
    const t = st().chores.tasks.find(function (x) { return x.id === el.dataset.id; });
    if (t) openTaskSheet(t);
  };
  A['care:task-del'] = function (el) {
    const id = el.dataset.id;
    const t = st().chores.tasks.find(function (x) { return x.id === id; });
    if (!t) return;
    PU.ui.confirm('Удалить задачу «' + t.title + '» из расписания?', function () {
      const c = st().chores;
      c.tasks = c.tasks.filter(function (x) { return x.id !== id; });
      Object.keys(c.log).forEach(function (d) { c.log[d] = c.log[d].filter(function (x) { return x !== id; }); if (!c.log[d].length) delete c.log[d]; });
      S.save(); PU.render(); PU.ui.toast('Задача удалена');
    }, { kicker: 'Быт' });
  };
  A['care:copy-plan'] = async function () {
    const msg = planMessage(PU.d.today());
    if (!msg) { PU.ui.toast('Сегодня на соседке ничего нет — можно отдыхать'); return; }
    const ok = await PU.ui.copyText(msg);
    if (ok) { PU.ui.toast('План скопирован — вставь его в чат соседке', 'green'); return; }
    PU.ui.sheet({
      title: 'План для соседки', kicker: 'Быт', hideSubmit: true,
      html: '<div class="field"><label for="plan-msg">Скопируй текст и отправь соседке</label><textarea class="input" id="plan-msg" rows="6" readonly>' + esc(msg) + '</textarea></div>'
    });
  };

  PU.chores = {
    html: html, todays: todays, isDone: isDone, assigneeFor: assigneeFor,
    assigneeLabel: assigneeLabel, assigneeClass: assigneeClass, weekRangeLabel: weekRangeLabel, planMessage: planMessage
  };
})();
