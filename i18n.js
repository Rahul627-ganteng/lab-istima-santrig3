/* Language Laboratory — bahasa tampilan (Indonesia bawaan · العربية · English)
   Teks antarmuka ditulis dalam bahasa Indonesia di app.js; berkas ini menerjemahkannya saat ditampilkan.
   Materi (soal, judul unit, nama) tidak diterjemahkan. Panel admin tetap berbahasa Indonesia. */
'use strict';
(function () {
  const LANGS = { id: 'ID', ar: 'عربي', en: 'EN' };
  let cur = localStorage.getItem('lab_ui') || 'id';
  if (!LANGS[cur]) cur = 'id';
  const D = window.I18N_DICT || { ar: {}, en: {} };
  const P = window.I18N_PATTERNS || { ar: [], en: [] };
  const SKIP = '.qprompt,.opt,.ar,.ar-inline,.t,.trbox,.tr-o,.kbd,.diff,.model,.yours,.transcript,.vocab,.qobj,.qhint p,[data-noi18n],[contenteditable],script,style,textarea,code,pre';
  const isAdmin = () => location.hash.startsWith('#/admin');
  const active = () => cur !== 'id' && !isAdmin();

  function tr(str) {
    if (cur === 'id' || str == null) return str;
    const raw = String(str); const s = raw.trim(); if (!s) return raw;
    const d = D[cur] || {};
    let out = d[s];
    if (out == null) {
      for (const [re, rep] of (P[cur] || [])) {
        const m = s.match(re); if (!m) continue;
        const o = typeof rep === 'function' ? rep(m, (x) => tr(x).trim()) : s.replace(re, rep);
        if (o && o !== s) { out = o; break; }
      }
    }
    if (out == null) return raw;
    const lead = raw.match(/^\s*/)[0]; const tail = raw.match(/\s*$/)[0];
    return lead + out + tail;
  }
  window.T = (s) => (active() ? tr(s) : s);
  window.uiLang = () => cur;

  function walk(root) {
    if (!active() || !root) return;
    if (root.nodeType === 3) { node(root); return; }
    if (root.nodeType !== 1) return;
    if (root.closest && root.closest(SKIP)) return;
    attrs(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode: (n) => (n.nodeType === 1 && n.matches(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT)
    });
    let n; while ((n = w.nextNode())) { if (n.nodeType === 3) node(n); else attrs(n); }
  }
  function node(t) {
    const p = t.parentElement; if (!p || p.closest(SKIP)) return;
    const v = t.nodeValue; if (!v || !/[A-Za-z]/.test(v)) return;
    const o = tr(v); if (o !== v) t.nodeValue = o;
  }
  function attrs(el) {
    for (const a of ['placeholder', 'title', 'aria-label']) {
      const v = el.getAttribute && el.getAttribute(a);
      if (v) { const o = tr(v); if (o !== v) el.setAttribute(a, o); }
    }
  }
  const mo = new MutationObserver((ms) => {
    if (!active()) return;
    for (const m of ms) {
      if (m.type === 'characterData') node(m.target);
      else m.addedNodes.forEach((n) => walk(n));
    }
  });
  function applyDir() {
    const rtl = cur === 'ar' && !isAdmin();
    document.documentElement.lang = isAdmin() ? 'id' : cur;
    document.documentElement.dir = rtl ? 'rtl' : 'ltr';
  }
  function start() {
    applyDir();
    mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    walk(document.body);
    const t = document.title; if (active()) document.title = tr(t);
  }
  window.addEventListener('hashchange', applyDir);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  window.langPicker = () => `<div class="langpick" data-noi18n title="Bahasa tampilan">${Object.entries(LANGS).map(([k, v]) => `<button type="button" data-ui="${k}" class="${k === cur ? 'on' : ''}">${v}</button>`).join('')}</div>`;
  window.bindLangPicker = () => {
    document.querySelectorAll('[data-ui]').forEach((b) => {
      b.onclick = () => {
        if (b.dataset.ui === cur) return;
        if (typeof S !== 'undefined' && S.practice && S.practice.active && !S.practice.done) { if (typeof toast === 'function') toast(window.T('Selesaikan latihan dulu sebelum mengganti bahasa.'), 'bad'); return; }
        cur = b.dataset.ui; localStorage.setItem('lab_ui', cur); applyDir();
        if (typeof window.render === 'function') window.render(); else location.reload();
      };
    });
  };
})();
