(function () {
  const PU = window.PU, A = PU.actions, S = PU.store;
  const esc = PU.ui.esc, ic = PU.icons;
  const st = function () { return PU.state; };
  const ui = function () { return PU.uiState; };

  const EVENT_KINDS = {
    event: { label: 'Событие', color: '#ff5c9a', cls: 'pink' },
    study: { label: 'Учёба', color: '#10a374', cls: '' },
    personal: { label: 'Личное', color: '#f2a33c', cls: 'amber' }
  };

  function shiftMonth(mk, dir) {
    const p = mk.split('-').map(Number);
    const d = new Date(p[0], p[1] - 1 + dir, 1);
    return d.getFullYear() + '-' + PU.d.pad2(d.getMonth() + 1);
  }
  function holidaysOn(date) {
    return st().study.holidays.filter(function (h) { return h.start <= date && date <= h.end; });
  }
  function eventsOn(date) {
    return st().calendar.events.filter(function (e) { return e.date === date; })
      .sort(function (a, b) { return (a.time || '99:99').localeCompare(b.time || '99:99'); });
  }
  function examsOn(date) {
    return st().study.exams.filter(function (e) { return e.date === date; })
      .sort(function (a, b) { return (a.time || '99:99').localeCompare(b.time || '99:99'); });
  }
  function hwOn(date) {
    return st().study.homework.filter(function (h) { return h.due === date; });
  }
  function tasksOn(date) {
    return st().planner.tasks.filter(function (t) { return t.date === date; })
      .sort(function (a, b) { return (a.time || '99:99').localeCompare(b.time || '99:99'); });
  }
  function subjectName(id) {
    return (PU.study && PU.study.subjectName) ? PU.study.subjectName(id) : '';
  }
  function upcoming(days) {
    const t = PU.d.today();
    const end = PU.d.add(t, days);
    const out = [];
    st().study.exams.filter(function (e) { return !e.done && e.date >= t && e.date <= end; }).forEach(function (e) {
      out.push({ type: 'exam', date: e.date, time: e.time || '', title: subjectName(e.subjectId) || 'Экзамен', sub: e.kind, kind: 'exam' });
    });
    st().calendar.events.filter(function (e) { return e.date >= t && e.date <= end; }).forEach(function (e) {
      out.push({ type: 'event', date: e.date, time: e.time || '', title: e.title, sub: (EVENT_KINDS[e.kind] || EVENT_KINDS.event).label, kind: 'event' });
    });
    return out.sort(function (a, b) { return (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')); });
  }

  function html() {
    const today = PU.d.today();
    const mk = ui().calMonth || today.slice(0, 7);
    const sel = ui().calDate || today;
    const p = mk.split('-').map(Number);
    const dim = PU.d.daysInMonth(mk);
    const first = mk + '-01';
    const offset = PU.d.wd(first) - 1;
    const rows = Math.ceil((offset + dim) / 7);
    const start = PU.d.add(first, -offset);
    const cells = [];
    for (let i = 0; i < rows * 7; i++) cells.push(PU.d.add(start, i));

    const cellHtml = cells.map(function (d) {
      const inMonth = d.slice(0, 7) === mk;
      const hol = holidaysOn(d).length > 0;
      const hasEv = eventsOn(d).length > 0;
      const hasEx = examsOn(d).length > 0;
      const hasHw = hwOn(d).some(function (h) { return !h.done; });
      const hasTask = tasksOn(d).length > 0;
      const cls = 'cal-cell' + (!inMonth ? ' is-other' : '') + (hol ? ' is-holiday' : '') + (d === today ? ' is-today' : '') + (d === sel ? ' is-sel' : '');
      let dots = '';
      if (hasEv) dots += '<span class="cal-dot ev"></span>';
      if (hasEx) dots += '<span class="cal-dot ex"></span>';
      if (hasHw) dots += '<span class="cal-dot hw"></span>';
      if (hasTask) dots += '<span class="cal-dot task"></span>';
      return '<button type="button" class="' + cls + '" data-act="cal:day" data-date="' + d + '" aria-label="' + esc(PU.d.fmtFull(d)) + '">' +
        '<span>' + Number(d.slice(8, 10)) + '</span><span class="cal-dots">' + dots + '</span></button>';
    }).join('');

    const calCard =
      '<div class="card">' +
        '<div class="cal-head">' +
          '<button class="icon-btn" type="button" data-act="cal:prev" aria-label="Предыдущий месяц">' + ic('chevronLeft', 20) + '</button>' +
          '<div class="cal-title">' + esc(PU.d.monthName(mk)) + '</div>' +
          '<div class="btn-row">' +
            (mk !== today.slice(0, 7) || sel !== today ? '<button class="link-btn" type="button" data-act="cal:today">Сегодня</button>' : '') +
            '<button class="icon-btn" type="button" data-act="cal:next" aria-label="Следующий месяц">' + ic('chevronRight', 20) + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="cal-grid">' + PU.d.WD_SHORT.map(function (w) { return '<div class="cal-wd">' + w + '</div>'; }).join('') + cellHtml + '</div>' +
        '<div class="cal-legend">' +
          '<span><span class="cal-dot ev"></span> событие</span>' +
          '<span><span class="cal-dot ex"></span> зачёт / экзамен</span>' +
          '<span><span class="cal-dot hw"></span> ДЗ</span>' +
          '<span><span class="cal-dot task"></span> дело планера</span>' +
        '</div>' +
      '</div>';

    /* ---- selected day ---- */
    const hols = holidaysOn(sel);
    const evs = eventsOn(sel);
    const exs = examsOn(sel);
    const hws = hwOn(sel);
    const tks = tasksOn(sel);
    const blocks = [];

    if (hols.length) {
      blocks.push('<div class="info-box green">' + ic('sun', 15) + '<span>Каникулы: ' + esc(hols.map(function (h) { return h.name; }).join(', ')) + '</span></div>');
    }

    blocks.push('<div class="sec-head" style="margin-bottom:2px"><div class="sec-title"><i></i>События</div>' +
      '<button class="link-btn" type="button" data-act="cal:ev-new" data-date="' + sel + '">' + ic('plus', 13) + ' Событие</button></div>');
    if (evs.length) {
      blocks.push('<div class="rows">' + evs.map(function (e) {
        const k = EVENT_KINDS[e.kind] || EVENT_KINDS.event;
        return '<button type="button" class="tx" data-act="cal:ev-edit" data-id="' + esc(e.id) + '">' +
          '<span class="tx-ico" style="--c:' + k.color + '">' + ic('calendar', 16) + '</span>' +
          '<span class="row-main"><span class="row-title" style="display:block">' + esc(e.title) + '</span>' +
            '<span class="row-sub" style="display:block">' + esc(k.label) + (e.time ? ' · ' + esc(e.time) : '') + (e.note ? ' · ' + esc(e.note) : '') + '</span></span></button>';
      }).join('') + '</div>');
    } else {
      blocks.push('<div class="hint">Событий на этот день нет.</div>');
    }

    if (exs.length) {
      blocks.push('<div class="group-lbl">Зачёты и экзамены</div><div class="rows">' + exs.map(function (e) {
        return '<button type="button" class="tx" data-act="go-sub" data-tab="study" data-key="studySub" data-val="session">' +
          '<span class="tx-ico" style="--c:#f2a33c">' + ic('cap', 16) + '</span>' +
          '<span class="row-main"><span class="row-title" style="display:block">' + esc(subjectName(e.subjectId) || 'Предмет') + '</span>' +
            '<span class="row-sub" style="display:block">' + esc(e.kind) + (e.time ? ' · ' + esc(e.time) : '') + (e.place ? ' · ' + esc(e.place) : '') + '</span></span>' +
          (e.done ? '<span class="pill">сдано</span>' : '') + '</button>';
      }).join('') + '</div>');
    }

    if (hws.length) {
      blocks.push('<div class="group-lbl">Домашние задания</div><div class="rows">' + hws.map(function (h) {
        return '<button type="button" class="tx" data-act="go-sub" data-tab="study" data-key="studySub" data-val="homework">' +
          '<span class="tx-ico" style="--c:' + (h.done ? '#5d766c' : '#10a374') + '">' + ic(h.done ? 'check' : 'book', 16) + '</span>' +
          '<span class="row-main"><span class="row-title' + (h.done ? ' muted' : '') + '" style="display:block' + (h.done ? ';text-decoration:line-through' : '') + '">' + esc(h.text) + '</span>' +
            '<span class="row-sub" style="display:block">' + esc(subjectName(h.subjectId) || 'Предмет') + (h.done ? ' · выполнено' : '') + '</span></span></button>';
      }).join('') + '</div>');
    }

    if (tks.length) {
      blocks.push('<div class="group-lbl">Дела планера</div><div class="rows">' + tks.map(function (t) {
        return '<div class="row' + (t.done ? ' is-done' : '') + '">' +
          '<span class="check' + (t.done ? ' is-on' : '') + '" style="pointer-events:none">' + (t.done ? ic('check', 14) : '') + '</span>' +
          '<span class="row-main"><span class="row-title" style="display:block">' + esc(t.title) + '</span>' +
            (t.time ? '<span class="row-sub" style="display:block">' + esc(t.time) + '</span>' : '') + '</span></div>';
      }).join('') + '</div>');
    }

    const selCard =
      '<div class="card">' +
        '<div class="sec-head"><div class="sec-title"><i></i>' + esc(PU.d.fmtDayMonth(sel)) + ' · ' + esc(PU.d.wdName(sel)) + '</div>' +
          (sel !== today ? '<span class="pill soft">' + esc(PU.d.relDay(sel)) + '</span>' : '<span class="pill pink">сегодня</span>') + '</div>' +
        blocks.join('') +
      '</div>';

    return calCard + selCard;
  }

  /* ---------- event sheet ---------- */
  function openEventSheet(ev, date) {
    const edit = !!ev;
    const cur = ev || { title: '', date: date || ui().calDate || PU.d.today(), time: '', kind: 'event', note: '' };
    const kindChoices = Object.keys(EVENT_KINDS).map(function (k) {
      return '<label class="choice"><input type="radio" name="kind" value="' + k + '"' + (cur.kind === k ? ' checked' : '') + '><span>' + ic('dot', 12) + ' ' + esc(EVENT_KINDS[k].label) + '</span></label>';
    }).join('');
    const htmlStr =
      '<div class="field"><label for="ev-title">Название</label><input class="input" id="ev-title" name="title" maxlength="80" placeholder="Например, встреча с куратором" value="' + esc(cur.title) + '"></div>' +
      '<div class="grid2">' +
        '<div class="field"><label for="ev-date">Дата</label><input class="input" id="ev-date" name="date" type="date" value="' + esc(cur.date) + '"></div>' +
        '<div class="field"><label for="ev-time">Время</label><input class="input" id="ev-time" name="time" type="time" value="' + esc(cur.time || '') + '"></div>' +
      '</div>' +
      '<div class="field"><span class="field-label">Тип</span><div class="choices">' + kindChoices + '</div></div>' +
      '<div class="field"><label for="ev-note">Заметка</label><input class="input" id="ev-note" name="note" maxlength="120" placeholder="Место или детали" value="' + esc(cur.note || '') + '"></div>' +
      (edit ? '<button type="button" class="btn btn-danger btn-block" data-act="cal:ev-del" data-id="' + esc(ev.id) + '">' + ic('trash', 16) + ' Удалить событие</button>' : '');

    PU.ui.sheet({
      title: edit ? 'Событие' : 'Новое событие',
      kicker: 'Календарь',
      html: htmlStr,
      onSubmit: function (data) {
        const title = (data.title || '').trim();
        if (!title) { PU.ui.toast('Введи название события'); return false; }
        if (!data.date) { PU.ui.toast('Укажи дату'); return false; }
        const obj = { title: title, date: data.date, time: data.time || '', kind: data.kind || 'event', note: (data.note || '').trim() };
        if (edit) { Object.assign(ev, obj); }
        else { obj.id = PU.uid('ev'); st().calendar.events.push(obj); }
        ui().calMonth = data.date.slice(0, 7); ui().calDate = data.date;
        S.save(); PU.render(); PU.ui.toast(edit ? 'Событие обновлено' : 'Событие добавлено', 'green');
      }
    });
  }

  /* ---------- actions ---------- */
  function goMonth(dir) {
    const today = PU.d.today();
    const cur = ui().calMonth || today.slice(0, 7);
    const next = shiftMonth(cur, dir);
    ui().calMonth = next;
    ui().calDate = next === today.slice(0, 7) ? today : next + '-01';
    PU.render();
  }
  A['cal:prev'] = function () { goMonth(-1); };
  A['cal:next'] = function () { goMonth(1); };
  A['cal:today'] = function () {
    const t = PU.d.today();
    ui().calMonth = t.slice(0, 7); ui().calDate = t; PU.render();
  };
  A['cal:day'] = function (el) {
    const d = el.dataset.date;
    ui().calDate = d; ui().calMonth = d.slice(0, 7); PU.render();
  };
  A['cal:ev-new'] = function (el) { openEventSheet(null, el.dataset.date); };
  A['cal:ev-edit'] = function (el) {
    const e = st().calendar.events.find(function (x) { return x.id === el.dataset.id; });
    if (e) openEventSheet(e);
  };
  A['cal:ev-del'] = function (el) {
    const id = el.dataset.id;
    PU.ui.confirm('Удалить это событие?', function () {
      st().calendar.events = st().calendar.events.filter(function (x) { return x.id !== id; });
      S.save(); PU.render(); PU.ui.toast('Событие удалено');
    }, { kicker: 'Календарь' });
  };

  PU.calendar = { html: html, upcoming: upcoming, eventsOn: eventsOn, examsOn: examsOn, hwOn: hwOn, tasksOn: tasksOn, holidaysOn: holidaysOn, EVENT_KINDS: EVENT_KINDS };
})();
