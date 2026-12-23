(function () {
  const PU = window.PU, A = PU.actions, S = PU.store;
  const esc = PU.ui.esc, ic = PU.icons;
  const st = function () { return PU.state; };
  const ui = function () { return PU.uiState; };

  function fmtUpdated(ts) {
    const d = new Date(ts);
    const t = PU.d.today();
    const day = PU.d.ymd(d);
    const hm = PU.d.pad2(d.getHours()) + ':' + PU.d.pad2(d.getMinutes());
    if (day === t) return 'сегодня, ' + hm;
    if (day === PU.d.add(t, -1)) return 'вчера, ' + hm;
    return d.getDate() + ' ' + PU.d.MONTHS_GEN[d.getMonth()] + (d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : '');
  }

  /* ---------- notes ---------- */
  function notesHtml() {
    const q = ui().noteSearch || '';
    const notes = st().notes.slice().sort(function (a, b) {
      return (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || (b.updatedAt || 0) - (a.updatedAt || 0);
    });
    const search = '<div class="search-wrap">' + ic('search', 17) +
      '<input class="input" type="search" placeholder="Поиск по заметкам" data-input="notes:search" value="' + esc(q) + '" aria-label="Поиск по заметкам"></div>';

    const cards = notes.length ? notes.map(function (n) {
      const text = ((n.title || '') + ' ' + (n.body || '')).toLowerCase();
      return '<button type="button" class="note-card" data-act="notes:edit" data-id="' + esc(n.id) + '" data-text="' + esc(text) + '">' +
        '<div class="note-title">' + (n.pinned ? ic('pin', 13) : '') + esc(n.title || 'Без названия') + '</div>' +
        '<div class="note-snip">' + esc(n.body || 'Пустая заметка — нажми, чтобы что-то записать.') + '</div>' +
        '<div class="note-meta">' + esc(fmtUpdated(n.updatedAt || Date.now())) + (n.pinned ? ' · закреплено' : '') + '</div>' +
      '</button>';
    }).join('') : PU.ui.empty('notebook', 'Заметок пока нет', 'Записывай идеи для уроков, списки литературы, что угодно — всё останется на устройстве.', true);

    return '<div class="sec-head" style="margin-bottom:0"><div class="sec-title"><i></i>Заметки</div>' +
      '<button class="link-btn" type="button" data-act="notes:new">' + ic('plus', 13) + ' Заметка</button></div>' +
      search +
      '<div style="display:flex;flex-direction:column;gap:8px">' + cards + '</div>';
  }

  function openNoteSheet(note) {
    const edit = !!note;
    const cur = note || { title: '', body: '', pinned: false };
    const htmlStr =
      '<div class="field"><label for="nt-title">Заголовок</label><input class="input" id="nt-title" name="title" maxlength="80" placeholder="О чём заметка?" value="' + esc(cur.title) + '"></div>' +
      '<div class="field"><label for="nt-body">Текст</label><textarea class="input" id="nt-body" name="body" rows="9" placeholder="Пиши свободно…">' + esc(cur.body) + '</textarea></div>' +
      '<div class="choices"><label class="choice"><input type="checkbox" name="pinned"' + (cur.pinned ? ' checked' : '') + '><span>' + ic('pin', 13) + ' Закрепить</span></label></div>' +
      (edit ? '<button type="button" class="btn btn-danger btn-block" data-act="notes:del" data-id="' + esc(note.id) + '">' + ic('trash', 16) + ' Удалить заметку</button>' : '');

    PU.ui.sheet({
      title: edit ? 'Заметка' : 'Новая заметка',
      kicker: 'Заметки',
      html: htmlStr,
      onSubmit: function (data) {
        const title = (data.title || '').trim();
        const body = (data.body || '').trim();
        if (!title && !body) { PU.ui.toast('Заметка пустая — добавь заголовок или текст'); return false; }
        if (edit) {
          note.title = title; note.body = body; note.pinned = !!data.pinned; note.updatedAt = Date.now();
        } else {
          st().notes.unshift({ id: PU.uid('n'), title: title, body: body, pinned: !!data.pinned, updatedAt: Date.now() });
        }
        S.save(); PU.render(); PU.ui.toast(edit ? 'Заметка сохранена' : 'Заметка добавлена', 'green');
      }
    });
  }

  A['notes:new'] = function () { openNoteSheet(null); };
  A['notes:edit'] = function (el) {
    const n = st().notes.find(function (x) { return x.id === el.dataset.id; });
    if (n) openNoteSheet(n);
  };
  A['notes:del'] = function (el) {
    const id = el.dataset.id;
    PU.ui.confirm('Удалить эту заметку? Текст восстановить не получится.', function () {
      st().notes = st().notes.filter(function (x) { return x.id !== id; });
      S.save(); PU.render(); PU.ui.toast('Заметка удалена');
    }, { kicker: 'Заметки' });
  };
  A['notes:search'] = function (el) {
    const q = String(el.value || '').trim().toLowerCase();
    ui().noteSearch = el.value || '';
    const cards = document.querySelectorAll('#view .note-card');
    cards.forEach(function (c) {
      const hit = !q || (c.dataset.text || '').indexOf(q) !== -1;
      c.classList.toggle('hidden', !hit);
    });
  };

  /* ---------- lists ---------- */
  function listsHtml() {
    const lists = st().lists;
    if (!lists.length) {
      return '<div class="card">' + PU.ui.empty('list', 'Списков пока нет', 'Создай список покупок, книг или дел — и отмечай пункты.', true) +
        '<button type="button" class="btn btn-primary btn-block" data-act="lists:new">' + ic('plus', 16) + ' Новый список</button></div>';
    }
    const cards = lists.map(function (l) {
      const total = l.items.length;
      const done = l.items.filter(function (i) { return i.done; }).length;
      const rows = total ? l.items.map(function (it) {
        return '<div class="l-item' + (it.done ? ' is-done' : '') + '">' +
          '<button type="button" class="check' + (it.done ? ' is-on' : '') + '" data-act="lists:item-toggle" data-list="' + esc(l.id) + '" data-id="' + esc(it.id) + '" aria-label="Отметить пункт">' + (it.done ? ic('check', 13) : '') + '</button>' +
          '<span class="l-text">' + esc(it.text) + '</span>' +
          '<button type="button" class="l-del" data-act="lists:item-del" data-list="' + esc(l.id) + '" data-id="' + esc(it.id) + '" aria-label="Удалить пункт">' + ic('x', 15) + '</button>' +
        '</div>';
      }).join('') : '<div class="hint">Пока пусто — добавь первый пункт.</div>';

      return '<div class="card">' +
        '<div class="sec-head"><div class="sec-title"><i></i>' + esc(l.title) + '</div>' +
          '<div class="btn-row">' + (total ? '<span class="pill soft">' + done + ' / ' + total + '</span>' : '') +
          '<button class="icon-btn" type="button" data-act="lists:edit" data-id="' + esc(l.id) + '" aria-label="Изменить список" style="width:30px;height:30px">' + ic('edit', 15) + '</button></div></div>' +
        (total ? '<div style="margin-bottom:4px">' + PU.ui.bar(done / total * 100, 'is-thin') + '</div>' : '') +
        rows +
        '<form class="add-row" data-form="lists:item-add" data-id="' + esc(l.id) + '" autocomplete="off">' +
          '<input class="input grow" name="text" maxlength="90" placeholder="Добавить пункт…" aria-label="Новый пункт">' +
          '<button class="btn btn-soft" type="submit" aria-label="Добавить пункт">' + ic('plus', 16) + '</button>' +
        '</form>' +
      '</div>';
    }).join('');

    return cards + '<button type="button" class="btn btn-soft btn-block" data-act="lists:new">' + ic('plus', 15) + ' Новый список</button>';
  }

  function openListSheet(list) {
    const edit = !!list;
    const cur = list || { title: '' };
    const htmlStr =
      '<div class="field"><label for="ls-title">Название списка</label><input class="input" id="ls-title" name="title" maxlength="50" placeholder="Например, Покупки в общежитие" value="' + esc(cur.title) + '"></div>' +
      (edit ? '<button type="button" class="btn btn-danger btn-block" data-act="lists:del" data-id="' + esc(list.id) + '">' + ic('trash', 16) + ' Удалить список</button>' : '');

    PU.ui.sheet({
      title: edit ? 'Список' : 'Новый список',
      kicker: 'Списки',
      html: htmlStr,
      onSubmit: function (data) {
        const title = (data.title || '').trim();
        if (!title) { PU.ui.toast('Введи название списка'); return false; }
        if (edit) { list.title = title; }
        else { st().lists.push({ id: PU.uid('l'), title: title, items: [] }); }
        S.save(); PU.render(); PU.ui.toast(edit ? 'Список переименован' : 'Список создан', 'green');
      }
    });
  }

  A['lists:new'] = function () { openListSheet(null); };
  A['lists:edit'] = function (el) {
    const l = st().lists.find(function (x) { return x.id === el.dataset.id; });
    if (l) openListSheet(l);
  };
  A['lists:del'] = function (el) {
    const id = el.dataset.id;
    const l = st().lists.find(function (x) { return x.id === id; });
    if (!l) return;
    PU.ui.confirm('Удалить список «' + l.title + '» со всеми пунктами?', function () {
      st().lists = st().lists.filter(function (x) { return x.id !== id; });
      S.save(); PU.render(); PU.ui.toast('Список удалён');
    }, { kicker: 'Списки' });
  };
  A['lists:item-add'] = function (form, data) {
    const list = st().lists.find(function (x) { return x.id === form.dataset.id; });
    if (!list) return;
    const text = (data.text || '').trim();
    if (!text) return;
    list.items.push({ id: PU.uid('li'), text: text, done: false });
    S.save(); PU.render();
    try {
      const inp = document.querySelector('form[data-form="lists:item-add"][data-id="' + list.id + '"] input[name="text"]');
      if (inp) inp.focus({ preventScroll: true });
    } catch (e) {}
  };
  A['lists:item-toggle'] = function (el) {
    const list = st().lists.find(function (x) { return x.id === el.dataset.list; });
    if (!list) return;
    const it = list.items.find(function (x) { return x.id === el.dataset.id; });
    if (!it) return;
    it.done = !it.done; S.save(); PU.render();
  };
  A['lists:item-del'] = function (el) {
    const list = st().lists.find(function (x) { return x.id === el.dataset.list; });
    if (!list) return;
    list.items = list.items.filter(function (x) { return x.id !== el.dataset.id; });
    S.save(); PU.render();
  };

  PU.notes = { notesHtml: notesHtml, listsHtml: listsHtml };
})();
