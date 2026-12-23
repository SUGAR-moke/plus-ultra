(function () {
  const PU = window.PU;
  const ic = PU.icons;
  PU.actions = PU.actions || {};

  const esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  function root() { return document.getElementById('sheet-root'); }
  let seq = 0;
  let confirmCb = null;

  function toast(msg, kind) {
    const r = document.getElementById('toast-root');
    if (!r) return;
    const el = document.createElement('div');
    el.className = 'toast' + (kind ? ' ' + kind : '');
    el.textContent = msg;
    r.appendChild(el);
    setTimeout(function () {
      el.style.transition = 'opacity .25s';
      el.style.opacity = '0';
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 260);
    }, 2500);
  }

  function closeSheet() {
    const r = root();
    if (!r || !r.classList.contains('open')) { if (r) r.innerHTML = ''; return; }
    r.classList.remove('open');
    const my = seq;
    setTimeout(function () { if (seq === my && r) r.innerHTML = ''; }, 280);
  }

  function sheet(opts) {
    const r = root();
    if (!r) return;
    const my = ++seq;
    confirmCb = null;
    const title = opts.title || '';
    const kicker = opts.kicker || 'Плюс Ультра';
    r.innerHTML =
      '<div class="sheet-backdrop" data-act="ui:close-sheet"></div>' +
      '<section class="sheet" role="dialog" aria-modal="true" aria-label="' + esc(title) + '">' +
        '<div class="sheet-grip"></div>' +
        '<header class="sheet-head"><div>' +
          '<div class="sheet-kicker">' + esc(kicker) + '</div>' +
          '<h3>' + esc(title) + '</h3>' +
        '</div><button class="icon-btn" type="button" data-act="ui:close-sheet" aria-label="Закрыть">' + ic('x', 18) + '</button></header>' +
        '<form class="sheet-form" id="sheet-form" novalidate autocomplete="off">' +
          '<div class="sheet-body">' + (opts.html || '') + '</div>' +
          '<div class="sheet-foot">' +
            (opts.extra || '') +
            (opts.hideSubmit ? '' : '<button class="btn btn-primary btn-block" type="submit">' + esc(opts.submitLabel || 'Сохранить') + '</button>') +
          '</div>' +
        '</form>' +
      '</section>';
    const form = r.querySelector('#sheet-form');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (my !== seq) return;
      const fd = new FormData(form);
      const data = {};
      fd.forEach(function (v, k) { data[k] = typeof v === 'string' ? v.trim() : v; });
      form.querySelectorAll('input[type="checkbox"][name]').forEach(function (c) { data[c.name] = c.checked; });
      let ok = true;
      try { ok = opts.onSubmit ? opts.onSubmit(data, form) : true; } catch (err) { console.error(err); toast('Что-то пошло не так — попробуй ещё раз'); ok = false; }
      if (ok !== false) closeSheet();
    });
    requestAnimationFrame(function () { requestAnimationFrame(function () { r.classList.add('open'); }); });
    if (opts.onRender) { try { opts.onRender(form); } catch (err) { console.error(err); } }
    setTimeout(function () {
      try {
        if (window.matchMedia && window.matchMedia('(pointer: fine)').matches) {
          const f = form.querySelector('input:not([type=hidden]):not([type=checkbox]):not([type=radio]), textarea, select');
          if (f) f.focus({ preventScroll: true });
        }
      } catch (e) {}
    }, 120);
  }

  function confirm(text, onYes, opts) {
    opts = opts || {};
    const r = root();
    if (!r) return;
    ++seq;
    const my = seq;
    confirmCb = onYes || null;
    r.innerHTML =
      '<div class="sheet-backdrop" data-act="ui:close-sheet"></div>' +
      '<section class="sheet" role="alertdialog" aria-modal="true" aria-label="' + esc(opts.title || 'Подтверждение') + '">' +
        '<div class="sheet-grip"></div>' +
        '<header class="sheet-head"><div>' +
          '<div class="sheet-kicker">' + esc(opts.kicker || 'Подтверждение') + '</div>' +
          '<h3>' + esc(opts.title || 'Точно?') + '</h3>' +
        '</div><button class="icon-btn" type="button" data-act="ui:close-sheet" aria-label="Закрыть">' + ic('x', 18) + '</button></header>' +
        '<div class="sheet-body"><p class="hint" style="font-size:13px;color:var(--ink-2)">' + esc(text) + '</p></div>' +
        '<div class="sheet-foot">' +
          '<button type="button" class="btn ' + (opts.danger === false ? 'btn-primary' : 'btn-danger') + ' btn-block" data-act="ui:confirm-yes">' + esc(opts.yes || 'Удалить') + '</button>' +
          '<button type="button" class="btn btn-ghost btn-block" data-act="ui:close-sheet">' + esc(opts.no || 'Отмена') + '</button>' +
        '</div>' +
      '</section>';
    requestAnimationFrame(function () { requestAnimationFrame(function () { r.classList.add('open'); }); });
    return my;
  }

  PU.actions['ui:close-sheet'] = function () { confirmCb = null; closeSheet(); };
  PU.actions['ui:confirm-yes'] = function () {
    const cb = confirmCb;
    confirmCb = null;
    closeSheet();
    if (cb) { try { cb(); } catch (err) { console.error(err); } }
  };

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); return true; }
    } catch (e) {}
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:-9999px;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  function seg(key, items) {
    return '<div class="seg" role="tablist">' + items.map(function (it) {
      const v = it[0], l = it[1];
      return '<button type="button" class="seg-btn ' + (PU.uiState && PU.uiState[key] === v ? 'is-on' : '') + '" data-act="ui:seg" data-key="' + esc(key) + '" data-val="' + esc(v) + '">' + esc(l) + '</button>';
    }).join('') + '</div>';
  }
  PU.actions['ui:seg'] = function (el) {
    PU.uiState[el.dataset.key] = el.dataset.val;
    PU.render({ top: 0 });
  };

  function empty(icon, title, text, iconPink) {
    return '<div class="empty"><div class="empty-ico' + (iconPink ? ' pink' : '') + '">' + ic(icon, 22) + '</div>' +
      '<div class="empty-title">' + esc(title) + '</div>' +
      (text ? '<div class="empty-text">' + esc(text) + '</div>' : '') + '</div>';
  }

  function bar(pct, cls) {
    const p = Math.max(0, Math.min(100, Math.round(pct || 0)));
    return '<div class="bar ' + (cls || '') + '"><i style="width:' + p + '%"></i></div>';
  }

  PU.ui = { esc: esc, toast: toast, sheet: sheet, closeSheet: closeSheet, confirm: confirm, copyText: copyText, seg: seg, empty: empty, bar: bar, ic: ic };
})();
