'use strict';

(() => {
  const APP_ID = 'skincare-routine';
  const LANG_KEY = APP_ID + '.language';
  const DATA_KEY = APP_ID + '.state.v1';
  const SCHEMA_VERSION = 1;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const el = id => document.getElementById(id);

  // Safe browser storage wrappers compatible with history.mjs isolation regex.
  function storeGet(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function storeSet(key, value) {
    try { localStorage.setItem(key, value); return true; } catch { return false; }
  }
  function storeRemove(key) {
    try { localStorage.removeItem(key); return true; } catch { return false; }
  }

  // Date helpers (local timezone YYYY-MM-DD)
  function todayIso() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  function parseIso(iso) {
    if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
    return dt;
  }
  function addDaysIso(iso, offset) {
    const dt = parseIso(iso) || new Date();
    dt.setDate(dt.getDate() + offset);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  function dayDiff(fromIso, toIso) {
    const a = parseIso(fromIso);
    const b = parseIso(toIso);
    if (!a || !b) return 0;
    const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
    const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
    return Math.floor((utcB - utcA) / 86400000);
  }

  // DOM & SVG tiny helpers
  function mk(tag, attrs, text) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v === undefined || v === null || v === false) continue;
        if (k === 'class') node.className = v;
        else if (k === 'hidden') node.hidden = Boolean(v);
        else node.setAttribute(k, String(v));
      }
    }
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }
  function mkIcon(pathList) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'ic');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    for (const d of pathList) {
      const p = document.createElementNS(SVG_NS, 'path');
      p.setAttribute('d', d);
      svg.appendChild(p);
    }
    return svg;
  }

  const ICONS = {
    check: ['M5 12.5l4.2 4.2L19 7'],
    up: ['M6 15l6-6 6 6'],
    down: ['M6 9l6 6 6-6'],
    edit: ['M12 20h9', 'M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z'],
    shield: ['M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-3z'],
    alert: ['M12 9v4', 'M12 17h.01', 'M10.3 3.9L1.8 18.5A2 2 0 0 0 3.5 21h17a2 2 0 0 0 1.7-2.5L13.7 3.9a2 2 0 0 0-3.4 0Z'],
    ok: ['M22 11.1V12a10 10 0 1 1-5.9-9.1', 'M22 4L12 14.1l-3-3'],
    plus: ['M12 5v14', 'M5 12h14'],
    trash: ['M3 6h18', 'M8 6V4h8v2', 'M19 6l-1 14H6L5 6']
  };

  // Language state
  let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
  if (!choice) choice = matchLanguage(storeGet(LANG_KEY));

  function langCode() {
    return resolveAppLanguage(choice);
  }
  function T(key, vars) {
    const code = langCode();
    let str = messages[code]?.[key] ?? messages.en[key] ?? key;
    if (vars) {
      for (const [k, v] of Object.entries(vars)) str = str.replaceAll(`{${k}}`, String(v));
    }
    return str;
  }
  function stepDisplayName(step) {
    if (!step) return '';
    return (langCode() === 'zh-TW' && step.nameZh) ? step.nameZh : step.name;
  }
  function ingShort(id) {
    const ing = INGREDIENT_MAP[id];
    if (!ing) return id;
    return langCode() === 'zh-TW' ? ing.shortZh : ing.shortEn;
  }
  function ingName(id) {
    const ing = INGREDIENT_MAP[id];
    if (!ing) return id;
    return langCode() === 'zh-TW' ? ing['zh-TW'] : ing.en;
  }
  function catName(id) {
    const cat = CATEGORY_MAP[id];
    if (!cat) return id;
    return langCode() === 'zh-TW' ? cat['zh-TW'] : cat.en;
  }
  function nightLabel(id, short = false) {
    const nt = NIGHT_TYPES[id] || NIGHT_TYPES.recovery;
    if (short) return langCode() === 'zh-TW' ? nt.shortZh : nt.shortEn;
    return langCode() === 'zh-TW' ? nt['zh-TW'] : nt.en;
  }
  function renderRichBold(target, text) {
    target.replaceChildren();
    const parts = String(text).split(/(\*\*[^*]+\*\*)/g);
    for (const part of parts) {
      if (part.startsWith('**') && part.endsWith('**')) {
        target.appendChild(mk('strong', null, part.slice(2, -2)));
      } else if (part) {
        target.appendChild(document.createTextNode(part));
      }
    }
  }

  // Toast with optional Undo (R098 + R099)
  const toastEl = el('toast');
  const toastMsg = el('toastMsg');
  const toastUndo = el('toastUndo');
  let toastTimer = 0;
  let undoAction = null;

  function hideToast() {
    clearTimeout(toastTimer);
    undoAction = null;
    toastEl.classList.remove('show');
    if (typeof toastEl.hidePopover === 'function') {
      try { if (toastEl.matches(':popover-open')) toastEl.hidePopover(); } catch {}
    }
  }

  function showToast(message, options = {}) {
    const { undo = null, durationMs = undo ? 4500 : 1900 } = options;
    clearTimeout(toastTimer);
    toastMsg.textContent = String(message ?? '');
    undoAction = typeof undo === 'function' ? undo : null;
    toastUndo.hidden = !undoAction;
    toastUndo.textContent = T('undo');
    if (typeof toastEl.showPopover === 'function') {
      try { if (toastEl.matches(':popover-open')) toastEl.hidePopover(); } catch {}
      try { toastEl.showPopover(); } catch {}
    }
    toastEl.classList.add('show');
    toastTimer = setTimeout(hideToast, durationMs);
  }

  toastUndo.onclick = () => {
    const fn = undoAction;
    hideToast();
    if (fn) {
      fn();
      showToast(T('restored'));
    }
  };

  // App state
  function makeId() {
    return 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  function defaultState() {
    const starter = makePresets().starter;
    return {
      schemaVersion: SCHEMA_VERSION,
      steps: starter.steps,
      slot: 'pm',
      activeTab: 'routine',
      checksDate: todayIso(),
      checkedIds: {},
      cycleId: starter.cycleId,
      cycleStartDate: todayIso(),
      cycleOverrides: {}
    };
  }

  function normalizeStep(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 80) : '';
    if (!name) return null;
    const time = ['am', 'pm', 'both'].includes(raw.time) ? raw.time : 'pm';
    const category = Object.hasOwn(CATEGORY_MAP, raw.category) ? raw.category : 'serum';
    const ingredients = Array.isArray(raw.ingredients)
      ? [...new Set(raw.ingredients.filter(id => Object.hasOwn(INGREDIENT_MAP, id)))]
      : [];
    return {
      id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim().slice(0, 40) : makeId(),
      name,
      nameZh: typeof raw.nameZh === 'string' && raw.nameZh.trim() ? raw.nameZh.trim().slice(0, 80) : '',
      time,
      category,
      ingredients,
      enabled: raw.enabled !== false,
      note: typeof raw.note === 'string' ? raw.note.trim().slice(0, 140) : ''
    };
  }

  function sanitizeState(parsed) {
    const base = defaultState();
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.steps)) return base;
    const steps = parsed.steps.map(normalizeStep).filter(Boolean);
    const today = todayIso();
    const checksValid = parsed.checksDate === today && parsed.checkedIds && typeof parsed.checkedIds === 'object';
    const overrides = {};
    if (parsed.cycleOverrides && typeof parsed.cycleOverrides === 'object') {
      for (const [k, v] of Object.entries(parsed.cycleOverrides)) {
        if (parseIso(k) && Object.hasOwn(NIGHT_TYPES, v)) overrides[k] = v;
      }
    }
    return {
      schemaVersion: SCHEMA_VERSION,
      steps,
      slot: parsed.slot === 'am' ? 'am' : 'pm',
      activeTab: ['routine', 'cycle', 'library'].includes(parsed.activeTab) ? parsed.activeTab : 'routine',
      checksDate: today,
      checkedIds: checksValid ? Object.fromEntries(Object.entries(parsed.checkedIds).filter(([, v]) => Boolean(v))) : {},
      cycleId: Object.hasOwn(CYCLE_TEMPLATES, parsed.cycleId) ? parsed.cycleId : 'classic4',
      cycleStartDate: parseIso(parsed.cycleStartDate) ? parsed.cycleStartDate : today,
      cycleOverrides: overrides
    };
  }

  function loadState() {
    const raw = storeGet(DATA_KEY);
    if (!raw) return defaultState();
    try {
      return sanitizeState(JSON.parse(raw));
    } catch {
      return defaultState();
    }
  }

  let state = loadState();
  let selectedCycleDate = todayIso();
  let libGroup = 'all';
  let editingStepId = null;
  let storageWarned = false;

  function saveState() {
    state.schemaVersion = SCHEMA_VERSION;
    const ok = storeSet(DATA_KEY, JSON.stringify(state));
    if (!ok && !storageWarned) {
      storageWarned = true;
      showToast(T('storageError'), { durationMs: 3600 });
    }
  }

  function cloneSteps() {
    return state.steps.map(s => ({ ...s, ingredients: [...s.ingredients] }));
  }

  function snapshotState() {
    return JSON.stringify(state);
  }

  function restoreSnapshot(snap) {
    try {
      state = sanitizeState(JSON.parse(snap));
      saveState();
      renderAll();
    } catch {}
  }

  // Night calculation
  function getNightInfo(isoDate) {
    const tpl = CYCLE_TEMPLATES[state.cycleId] || CYCLE_TEMPLATES.classic4;
    const len = tpl.pattern.length;
    const diff = dayDiff(state.cycleStartDate, isoDate);
    const idx = ((diff % len) + len) % len;
    const patternNight = tpl.pattern[idx];
    const override = state.cycleOverrides[isoDate];
    return {
      iso: isoDate,
      nightNumber: idx + 1,
      patternLength: len,
      patternNight,
      override: override || '',
      effectiveNight: override || patternNight
    };
  }

  // Language dropdown (only clean complete Beta locales: Auto / English / 繁體中文)
  const languageSelect = el('language');
  languageSelect.add(new Option('', 'auto'));
  for (const code of APP_LANGS) {
    languageSelect.add(new Option(messages[code].name, code));
  }

  function applyTranslations() {
    const code = langCode();
    const t = messages[code];
    document.documentElement.lang = code;
    document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
    document.title = t.appTitle;
    languageSelect.options[0].textContent = t.auto;
    languageSelect.value = choice && APP_LANGS.includes(choice) ? choice : 'auto';
    el('versionCode').textContent = typeof RELEASE === 'string' ? RELEASE : 'v001';
    el('help').setAttribute('aria-label', t.help);
    el('close').setAttribute('aria-label', t.close);
    el('stepCloseBtn').setAttribute('aria-label', t.close);
    el('presetCloseBtn').setAttribute('aria-label', t.close);
    el('libSearch').placeholder = t.searchPlaceholder;
    el('stepName').placeholder = t.fieldNamePlaceholder;
    el('stepNote').placeholder = t.fieldNotePlaceholder;
    for (const node of document.querySelectorAll('[data-text]')) {
      const key = node.dataset.text;
      if (t[key] !== undefined) node.textContent = t[key];
      else if (messages.en[key] !== undefined) node.textContent = messages.en[key];
    }
    for (const node of document.querySelectorAll('[data-rich]')) {
      renderRichBold(node, T(node.dataset.rich));
    }
    const fb = el('feedback');
    if (fb) {
      const params = new URLSearchParams({
        app: APP_ID,
        v: typeof RELEASE === 'string' ? RELEASE : 'v001',
        lang: code
      });
      fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
    }
    // Keep offline download link updated with language-safe version label
    const activeVer = el('activeVersion');
    if (activeVer && typeof RELEASE === 'string') activeVer.textContent = RELEASE;
  }

  languageSelect.onchange = () => {
    const val = languageSelect.value;
    choice = val === 'auto' ? null : (APP_LANGS.includes(val) ? val : 'en');
    if (choice) storeSet(LANG_KEY, choice);
    else storeRemove(LANG_KEY);
    if (location.protocol !== 'file:') {
      try {
        const url = new URL(location.href);
        url.searchParams.delete('lang');
        history.replaceState(null, '', url);
      } catch {}
    }
    applyTranslations();
    populateCategorySelect();
    populatePairSelects();
    renderAll();
  };
  window.addEventListener('languagechange', () => {
    if (!choice) {
      applyTranslations();
      populateCategorySelect();
      populatePairSelects();
      renderAll();
    }
  });

  // Tab switching
  const tabs = {
    routine: { btn: el('tabRoutine'), panel: el('viewRoutine') },
    cycle: { btn: el('tabCycle'), panel: el('viewCycle') },
    library: { btn: el('tabLibrary'), panel: el('viewLibrary') }
  };

  function switchTab(name, persist = true) {
    if (!Object.hasOwn(tabs, name)) name = 'routine';
    state.activeTab = name;
    for (const [k, { btn, panel }] of Object.entries(tabs)) {
      const active = k === name;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
      panel.hidden = !active;
      panel.classList.toggle('active', active);
    }
    if (persist) saveState();
    if (name === 'cycle') renderCycle();
    else if (name === 'library') renderLibrary();
    else renderRoutine();
  }

  for (const [name, { btn }] of Object.entries(tabs)) {
    btn.onclick = () => switchTab(name);
  }

  // Slot switching
  el('slotAm').onclick = () => { state.slot = 'am'; saveState(); renderRoutine(); };
  el('slotPm').onclick = () => { state.slot = 'pm'; saveState(); renderRoutine(); };

  // Check date rollover safety
  function ensureTodayChecks() {
    const today = todayIso();
    if (state.checksDate !== today) {
      state.checksDate = today;
      state.checkedIds = {};
    }
  }

  // Render Routine View
  function renderRoutine() {
    ensureTodayChecks();
    const amActive = state.steps.filter(s => s.time === 'am' || s.time === 'both');
    const pmActive = state.steps.filter(s => s.time === 'pm' || s.time === 'both');
    el('amCount').textContent = String(amActive.filter(s => s.enabled).length);
    el('pmCount').textContent = String(pmActive.filter(s => s.enabled).length);

    el('slotAm').classList.toggle('active', state.slot === 'am');
    el('slotAm').setAttribute('aria-pressed', String(state.slot === 'am'));
    el('slotPm').classList.toggle('active', state.slot === 'pm');
    el('slotPm').setAttribute('aria-pressed', String(state.slot === 'pm'));

    // Tonight cycle mini-bar (shown on PM slot)
    const tonightBar = el('tonightBar');
    if (state.slot === 'pm') {
      const info = getNightInfo(todayIso());
      tonightBar.hidden = false;
      tonightBar.replaceChildren();
      const meta = mk('div', { class: 'tonight-meta' });
      meta.append(
        mk('span', { class: 'muted' }, T('tonightLabel')),
        mk('span', { class: info.effectiveNight === 'recovery' ? 'badge badge-safe' : (info.effectiveNight === 'exfoliate' ? 'badge badge-warn' : 'badge badge-pm') },
          `${nightLabel(info.effectiveNight)} (${info.nightNumber}/${info.patternLength})`)
      );
      const jump = mk('button', { type: 'button', class: 'btn-ghost small' }, T('tonightViewCycle'));
      jump.onclick = () => switchTab('cycle');
      tonightBar.append(meta, jump);
    } else {
      tonightBar.hidden = true;
    }

    const analysis = analyzeRoutine(state.steps, state.slot);
    const slotSteps = state.steps.filter(s => s.time === state.slot || s.time === 'both');
    const todayNight = getNightInfo(todayIso()).effectiveNight;

    // Render Step List
    const list = el('stepList');
    list.replaceChildren();
    el('emptyState').hidden = slotSteps.length > 0;
    el('sortBtn').disabled = slotSteps.length < 2;
    const anyChecked = slotSteps.some(s => state.checkedIds[s.id]);
    el('resetChecksBtn').disabled = !anyChecked;

    slotSteps.forEach((step, idx) => {
      const isAvoid = step.enabled && analysis.flaggedIds.has(step.id);
      const isOffPlan = state.slot === 'pm' && step.enabled && !stepMatchesNight(step, todayNight);
      const isDone = Boolean(state.checkedIds[step.id]);
      const card = mk('li', {
        class: [
          'step-card',
          isAvoid ? 'has-avoid' : '',
          !step.enabled ? 'is-paused' : '',
          isDone ? 'is-done' : ''
        ].filter(Boolean).join(' ')
      });

      // Check + Index
      const checkCol = mk('div', { class: 'check-col' });
      const checkBtn = mk('button', {
        type: 'button',
        class: 'step-check',
        'aria-pressed': String(isDone),
        'aria-label': `${T('markDone')}: ${stepDisplayName(step)}`
      });
      checkBtn.appendChild(mkIcon(ICONS.check));
      checkBtn.onclick = () => {
        if (state.checkedIds[step.id]) delete state.checkedIds[step.id];
        else state.checkedIds[step.id] = true;
        saveState();
        renderRoutine();
      };
      checkCol.append(
        mk('span', { class: 'step-num', dir: 'ltr' }, String(idx + 1).padStart(2, '0')),
        checkBtn
      );

      // Body
      const body = mk('div', { class: 'step-body' });
      const nameRow = mk('div', { class: 'step-name-row' });
      nameRow.appendChild(mk('span', { class: 'step-name' }, stepDisplayName(step)));
      if (!step.enabled) {
        nameRow.appendChild(mk('span', { class: 'badge badge-cat' }, T('badgeInactive')));
      } else if (isAvoid) {
        nameRow.appendChild(mk('span', { class: 'badge badge-avoid' }, T('badgeAvoid')));
      } else if (isOffPlan) {
        nameRow.appendChild(mk('span', { class: 'badge badge-warn' }, T('tonightOffPlan')));
      }

      const metaRow = mk('div', { class: 'step-meta' });
      metaRow.appendChild(mk('span', { class: 'badge badge-cat' }, catName(step.category)));
      if (step.time === 'both') {
        metaRow.appendChild(mk('span', { class: 'badge badge-am' }, T('bothShort')));
      }
      for (const ingId of step.ingredients) {
        metaRow.appendChild(mk('span', { class: 'badge badge-ing' }, ingShort(ingId)));
      }
      body.append(nameRow, metaRow);
      if (step.note) body.appendChild(mk('p', { class: 'step-note' }, step.note));

      // Actions (Reorder + Edit)
      const actions = mk('div', { class: 'step-actions' });
      const orderBtns = mk('div', { class: 'order-btns' });
      const upBtn = mk('button', {
        type: 'button',
        class: 'mini-btn',
        'aria-label': `${T('moveUp')}: ${stepDisplayName(step)}`,
        disabled: idx === 0
      });
      upBtn.appendChild(mkIcon(ICONS.up));
      upBtn.onclick = () => moveStepInSlot(step.id, -1);

      const downBtn = mk('button', {
        type: 'button',
        class: 'mini-btn',
        'aria-label': `${T('moveDown')}: ${stepDisplayName(step)}`,
        disabled: idx === slotSteps.length - 1
      });
      downBtn.appendChild(mkIcon(ICONS.down));
      downBtn.onclick = () => moveStepInSlot(step.id, 1);
      orderBtns.append(upBtn, downBtn);

      const editBtn = mk('button', {
        type: 'button',
        class: 'btn-secondary btn-inline',
        'aria-label': `${T('editStep')}: ${stepDisplayName(step)}`
      }, T('editStep'));
      editBtn.onclick = () => openStepDialog(step);

      actions.append(orderBtns, editBtn);
      card.append(checkCol, body, actions);
      list.appendChild(card);
    });

    renderAnalysisPanel(analysis);
  }

  function moveStepInSlot(stepId, delta) {
    const slotSteps = state.steps.filter(s => s.time === state.slot || s.time === 'both');
    const localIdx = slotSteps.findIndex(s => s.id === stepId);
    const swapIdx = localIdx + delta;
    if (localIdx < 0 || swapIdx < 0 || swapIdx >= slotSteps.length) return;
    const idA = slotSteps[localIdx].id;
    const idB = slotSteps[swapIdx].id;
    const globalA = state.steps.findIndex(s => s.id === idA);
    const globalB = state.steps.findIndex(s => s.id === idB);
    [state.steps[globalA], state.steps[globalB]] = [state.steps[globalB], state.steps[globalA]];
    saveState();
    renderRoutine();
  }

  function renderAnalysisPanel(analysis) {
    const target = el('analysisPanel');
    target.replaceChildren();

    const avoidTips = analysis.tips.filter(t => t.severity === 'avoid');
    const cautionTips = analysis.tips.filter(t => t.severity === 'caution');
    const totalAvoid = analysis.avoid.length + avoidTips.length;
    const totalCaution = analysis.caution.length + cautionTips.length;

    // 1. All-clear card
    if (totalAvoid === 0 && totalCaution === 0 && analysis.orderIssues === 0) {
      const card = mk('div', { class: 'analysis-card safe' });
      const title = mk('p', { class: 'analysis-title' });
      title.append(mkIcon(ICONS.ok), mk('span', null, T('statusAllClear')));
      card.append(title, mk('p', { class: 'small muted', style: 'margin:0' }, T('statusAllClearSub')));
      if (analysis.synergy.length > 0) {
        const syn = mk('div', { class: 'synergy-list' });
        const names = analysis.synergy.slice(0, 3).map(s => `${ingShort(s.ingA)} + ${ingShort(s.ingB)}`);
        syn.appendChild(mk('span', null, `${T('statusSynergy')} ${names.join(' · ')}`));
        card.appendChild(syn);
      }
      target.appendChild(card);
      return;
    }

    // 2. High-risk avoid card
    if (totalAvoid > 0) {
      const card = mk('div', { class: 'analysis-card avoid' });
      const title = mk('p', { class: 'analysis-title' });
      title.append(mkIcon(ICONS.shield), mk('span', null, T('statusAvoidCount', { n: totalAvoid })));
      card.appendChild(title);

      for (const item of analysis.avoid) {
        const row = mk('div', { class: 'issue-item' });
        row.append(
          mk('div', { class: 'issue-pair' }, `${ingShort(item.ingA)} + ${ingShort(item.ingB)}`),
          mk('div', { class: 'small muted' }, `${stepDisplayName(item.stepA)} / ${stepDisplayName(item.stepB)}`),
          mk('div', null, langCode() === 'zh-TW' ? item['zh-TW'] : item.en)
        );
        const acts = mk('div', { class: 'issue-actions' });
        if (item.tip === 'cycle') {
          const btnCycle = mk('button', { type: 'button', class: 'btn-inline' }, T('fixCycle'));
          btnCycle.onclick = () => switchTab('cycle');
          acts.appendChild(btnCycle);
        }
        const moveLabel = state.slot === 'pm' ? T('fixMoveAm') : T('fixMovePm');
        const targetSlot = state.slot === 'pm' ? 'am' : 'pm';
        const moveStep = item.stepB;
        const btnMove = mk('button', { type: 'button', class: 'btn-inline' }, `${moveLabel}: ${stepDisplayName(moveStep)}`);
        btnMove.onclick = () => {
          const prev = snapshotState();
          const st = state.steps.find(s => s.id === moveStep.id);
          if (st) {
            st.time = targetSlot;
            saveState();
            renderRoutine();
            showToast(T('fixApplied'), { undo: () => restoreSnapshot(prev) });
          }
        };
        const btnPause = mk('button', { type: 'button', class: 'btn-inline' }, `${T('fixPause')}`);
        btnPause.onclick = () => {
          const prev = snapshotState();
          const st = state.steps.find(s => s.id === moveStep.id);
          if (st) {
            st.enabled = false;
            saveState();
            renderRoutine();
            showToast(T('fixApplied'), { undo: () => restoreSnapshot(prev) });
          }
        };
        acts.append(btnMove, btnPause);
        row.appendChild(acts);
        card.appendChild(row);
      }

      for (const tip of avoidTips) {
        const row = mk('div', { class: 'issue-item' });
        row.appendChild(mk('div', null, langCode() === 'zh-TW' ? tip['zh-TW'] : tip.en));
        card.appendChild(row);
      }
      target.appendChild(card);
    }

    // 3. Caution & layering tips card
    if (totalCaution > 0 || analysis.orderIssues > 0) {
      const card = mk('div', { class: 'analysis-card caution' });
      const title = mk('p', { class: 'analysis-title' });
      const heading = totalCaution > 0
        ? T('statusCautionCount', { n: totalCaution })
        : T('statusOrderTip');
      title.append(mkIcon(ICONS.alert), mk('span', null, heading));
      card.appendChild(title);

      if (analysis.orderIssues > 0) {
        const row = mk('div', { class: 'issue-item' });
        if (totalCaution > 0) row.appendChild(mk('div', null, T('statusOrderTip')));
        const btnSort = mk('button', { type: 'button', class: 'btn-inline' }, T('fixSort'));
        btnSort.onclick = autoSortSteps;
        const acts = mk('div', { class: 'issue-actions' });
        acts.appendChild(btnSort);
        row.appendChild(acts);
        card.appendChild(row);
      }

      for (const item of analysis.caution) {
        const row = mk('div', { class: 'issue-item' });
        row.append(
          mk('div', { class: 'issue-pair' }, `${ingShort(item.ingA)} + ${ingShort(item.ingB)}`),
          mk('div', null, langCode() === 'zh-TW' ? item['zh-TW'] : item.en)
        );
        card.appendChild(row);
      }

      for (const tip of cautionTips) {
        const row = mk('div', { class: 'issue-item' });
        row.appendChild(mk('div', null, langCode() === 'zh-TW' ? tip['zh-TW'] : tip.en));
        if (tip.stepId && (tip.kind === 'amRetinoid' || tip.kind === 'pmSpf')) {
          const dst = tip.kind === 'amRetinoid' ? 'pm' : 'am';
          const btn = mk('button', { type: 'button', class: 'btn-inline' }, dst === 'pm' ? T('fixMovePm') : T('fixMoveAm'));
          btn.onclick = () => {
            const prev = snapshotState();
            const st = state.steps.find(s => s.id === tip.stepId);
            if (st) {
              st.time = dst;
              saveState();
              renderRoutine();
              showToast(T('fixApplied'), { undo: () => restoreSnapshot(prev) });
            }
          };
          const acts = mk('div', { class: 'issue-actions' });
          acts.appendChild(btn);
          row.appendChild(acts);
        }
        card.appendChild(row);
      }
      target.appendChild(card);
    }

    // 4. Positive synergy mini note
    if (analysis.synergy.length > 0) {
      const card = mk('div', { class: 'analysis-card safe' });
      const names = [...new Set(analysis.synergy.map(s => `${ingShort(s.ingA)} + ${ingShort(s.ingB)}`))].slice(0, 4);
      card.appendChild(mk('div', { class: 'small' }, `${T('statusSynergy')} ${names.join(' · ')}`));
      target.appendChild(card);
    }
  }

  function autoSortSteps() {
    const prev = snapshotState();
    state.steps = sortStepsByLayer(state.steps);
    saveState();
    renderRoutine();
    showToast(T('sortedDone'), { undo: () => restoreSnapshot(prev) });
  }

  el('sortBtn').onclick = autoSortSteps;
  el('resetChecksBtn').onclick = () => {
    const prev = snapshotState();
    state.checkedIds = {};
    saveState();
    renderRoutine();
    showToast(T('checksCleared'), { undo: () => restoreSnapshot(prev) });
  };

  // Step Add/Edit Dialog
  const stepDialog = el('stepDialog');
  const stepForm = el('stepForm');
  const stepName = el('stepName');
  const stepNameError = el('stepNameError');
  const stepTime = el('stepTime');
  const stepCategory = el('stepCategory');
  const stepIngPicker = el('stepIngPicker');
  const stepNote = el('stepNote');
  const stepEnabled = el('stepEnabled');
  const stepDeleteBtn = el('stepDeleteBtn');
  let pickedIngs = new Set();

  function populateCategorySelect() {
    const current = stepCategory.value;
    stepCategory.replaceChildren();
    for (const c of CATEGORIES) {
      stepCategory.add(new Option(catName(c.id), c.id));
    }
    if (current && Object.hasOwn(CATEGORY_MAP, current)) stepCategory.value = current;
  }

  function renderIngPicker() {
    stepIngPicker.replaceChildren();
    for (const ing of INGREDIENTS) {
      const active = pickedIngs.has(ing.id);
      const btn = mk('button', {
        type: 'button',
        class: 'ing-toggle',
        'aria-pressed': String(active)
      }, ingShort(ing.id));
      btn.onclick = () => {
        if (pickedIngs.has(ing.id)) pickedIngs.delete(ing.id);
        else pickedIngs.add(ing.id);
        btn.setAttribute('aria-pressed', String(pickedIngs.has(ing.id)));
      };
      stepIngPicker.appendChild(btn);
    }
  }

  function openStepDialog(step = null, prefill = null) {
    populateCategorySelect();
    stepNameError.hidden = true;
    editingStepId = step ? step.id : null;
    el('stepDialogTitle').textContent = step ? T('dialogEditTitle') : T('dialogAddTitle');
    stepDeleteBtn.hidden = !step;
    if (step) {
      stepName.value = stepDisplayName(step);
      stepTime.value = step.time;
      stepCategory.value = step.category;
      stepNote.value = step.note || '';
      stepEnabled.checked = step.enabled;
      pickedIngs = new Set(step.ingredients || []);
    } else if (prefill) {
      stepName.value = prefill.name || '';
      stepTime.value = prefill.time || state.slot;
      stepCategory.value = prefill.category || 'serum';
      stepNote.value = '';
      stepEnabled.checked = true;
      pickedIngs = new Set(prefill.ingredients || []);
    } else {
      stepName.value = '';
      stepTime.value = state.slot;
      stepCategory.value = 'serum';
      stepNote.value = '';
      stepEnabled.checked = true;
      pickedIngs = new Set();
    }
    renderIngPicker();
    stepDialog.showModal();
    stepName.focus();
  }

  el('addStepBtn').onclick = () => openStepDialog();
  el('stepCloseBtn').onclick = () => stepDialog.close();
  el('stepCancelBtn').onclick = () => stepDialog.close();

  stepDeleteBtn.onclick = () => {
    if (!editingStepId) return;
    const prev = snapshotState();
    const target = state.steps.find(s => s.id === editingStepId);
    state.steps = state.steps.filter(s => s.id !== editingStepId);
    delete state.checkedIds[editingStepId];
    saveState();
    stepDialog.close();
    renderAll();
    if (target) showToast(T('stepDeleted', { name: stepDisplayName(target) }), { undo: () => restoreSnapshot(prev) });
  };

  stepForm.onsubmit = event => {
    event.preventDefault();
    const name = stepName.value.trim();
    if (!name) {
      stepNameError.hidden = false;
      stepName.focus();
      return;
    }
    stepNameError.hidden = true;
    const time = ['am', 'pm', 'both'].includes(stepTime.value) ? stepTime.value : 'pm';
    const category = Object.hasOwn(CATEGORY_MAP, stepCategory.value) ? stepCategory.value : 'serum';
    const ingredients = [...pickedIngs];
    const note = stepNote.value.trim();
    const enabled = stepEnabled.checked;

    if (editingStepId) {
      const idx = state.steps.findIndex(s => s.id === editingStepId);
      if (idx >= 0) {
        const old = state.steps[idx];
        const keepZh = old.nameZh && name === old.nameZh;
        state.steps[idx] = {
          ...old,
          name: keepZh ? old.name : name,
          nameZh: keepZh ? old.nameZh : '',
          time, category, ingredients, note, enabled
        };
      }
    } else {
      state.steps.push({ id: makeId(), name, nameZh: '', time, category, ingredients, note, enabled });
      if (time === 'am' || time === 'pm') state.slot = time;
    }
    saveState();
    stepDialog.close();
    switchTab('routine');
  };

  // Presets Dialog
  const presetDialog = el('presetDialog');
  function openPresetsDialog() {
    const list = el('presetList');
    list.replaceChildren();
    const presets = makePresets();
    for (const p of Object.values(presets)) {
      const item = mk('div', { class: 'preset-item' });
      const info = mk('div');
      info.append(
        mk('strong', null, langCode() === 'zh-TW' ? p['zh-TW'] : p.en),
        mk('p', null, langCode() === 'zh-TW' ? p.descZh : p.descEn)
      );
      const btn = mk('button', { type: 'button', class: 'btn-secondary' }, T('applyPreset'));
      btn.onclick = () => {
        const prev = snapshotState();
        state.steps = p.steps.map(s => ({ ...s, id: makeId(), ingredients: [...s.ingredients] }));
        state.cycleId = p.cycleId;
        state.checkedIds = {};
        state.slot = p.id === 'starter' ? 'pm' : state.slot;
        saveState();
        presetDialog.close();
        switchTab('routine');
        showToast(T('presetApplied'), { undo: () => restoreSnapshot(prev) });
      };
      item.append(info, btn);
      list.appendChild(item);
    }
    presetDialog.showModal();
  }
  el('presetsBtn').onclick = openPresetsDialog;
  el('emptyTemplateBtn').onclick = openPresetsDialog;
  el('presetCloseBtn').onclick = () => presetDialog.close();

  // Render Cycling View
  const cycleStartInput = el('cycleStartDate');
  cycleStartInput.onchange = () => {
    if (parseIso(cycleStartInput.value)) {
      state.cycleStartDate = cycleStartInput.value;
      saveState();
      renderCycle();
    }
  };
  el('cycleTodayBtn').onclick = () => {
    const today = todayIso();
    state.cycleStartDate = today;
    selectedCycleDate = today;
    saveState();
    renderCycle();
  };

  function renderCycle() {
    cycleStartInput.value = state.cycleStartDate;
    const today = todayIso();
    const todayInfo = getNightInfo(today);
    el('cycleTodayTag').textContent = T('cycleTodayIs', { n: todayInfo.nightNumber });

    const tplWrap = el('cycleTemplates');
    tplWrap.replaceChildren();
    for (const tpl of Object.values(CYCLE_TEMPLATES)) {
      const card = mk('button', {
        type: 'button',
        class: 'template-card' + (state.cycleId === tpl.id ? ' active' : ''),
        'aria-pressed': String(state.cycleId === tpl.id)
      });
      card.append(
        mk('strong', null, langCode() === 'zh-TW' ? tpl['zh-TW'] : tpl.en),
        mk('span', null, langCode() === 'zh-TW' ? tpl.descZh : tpl.descEn)
      );
      card.onclick = () => {
        state.cycleId = tpl.id;
        saveState();
        renderCycle();
      };
      tplWrap.appendChild(card);
    }

    const grid = el('cycleGrid');
    grid.replaceChildren();
    const wdFmt = new Intl.DateTimeFormat(langCode() === 'zh-TW' ? 'zh-TW' : 'en-US', { weekday: 'short' });
    for (let i = 0; i < 14; i++) {
      const iso = addDaysIso(today, i);
      const dt = parseIso(iso);
      const info = getNightInfo(iso);
      const cell = mk('button', {
        type: 'button',
        class: ['day-cell', iso === selectedCycleDate ? 'selected' : '', iso === today ? 'today' : ''].filter(Boolean).join(' '),
        'data-night': info.effectiveNight,
        'aria-pressed': String(iso === selectedCycleDate)
      });
      cell.append(
        mk('span', { class: 'day-wd' }, iso === today ? T('todayBadge') : wdFmt.format(dt)),
        mk('span', { class: 'day-date', dir: 'ltr' }, `${dt.getMonth() + 1}/${dt.getDate()}`),
        mk('span', { class: 'day-kind' }, nightLabel(info.effectiveNight, true))
      );
      cell.onclick = () => {
        selectedCycleDate = iso;
        renderCycle();
      };
      grid.appendChild(cell);
    }

    // Selected day detail
    const detail = el('cycleDayDetail');
    detail.replaceChildren();
    const selInfo = getNightInfo(selectedCycleDate);
    const head = mk('div', { class: 'section-head' });
    head.append(
      mk('h3', null, `${selectedCycleDate} · ${nightLabel(selInfo.effectiveNight)}`),
      mk('span', { class: 'badge badge-cat', dir: 'ltr' }, `${selInfo.nightNumber}/${selInfo.patternLength}`)
    );
    detail.appendChild(head);
    const nt = NIGHT_TYPES[selInfo.effectiveNight];
    detail.appendChild(mk('p', { class: 'muted small', style: 'margin:6px 0 10px' }, langCode() === 'zh-TW' ? nt.tipZh : nt.tipEn));

    const ovRow = mk('div', { class: 'inline-wrap' });
    ovRow.appendChild(mk('label', { class: 'small', for: 'overrideSelect', style: 'font-weight:600' }, T('cycleOverrideLabel')));
    const ovSelect = mk('select', { id: 'overrideSelect', class: 'input-field', style: 'max-width:14rem' });
    ovSelect.add(new Option(T('cycleFollowPattern'), ''));
    for (const k of ['exfoliate', 'retinoid', 'recovery', 'free']) {
      ovSelect.add(new Option(nightLabel(k), k));
    }
    ovSelect.value = selInfo.override;
    ovSelect.onchange = () => {
      if (ovSelect.value) state.cycleOverrides[selectedCycleDate] = ovSelect.value;
      else delete state.cycleOverrides[selectedCycleDate];
      saveState();
      renderCycle();
    };
    ovRow.appendChild(ovSelect);
    detail.appendChild(ovRow);

    const pmSteps = state.steps.filter(s => s.enabled && (s.time === 'pm' || s.time === 'both'));
    const includeList = pmSteps.filter(s => stepMatchesNight(s, selInfo.effectiveNight));
    const skipList = pmSteps.filter(s => !stepMatchesNight(s, selInfo.effectiveNight));
    const cols = mk('div', { class: 'cycle-detail-list' });
    const c1 = mk('div');
    c1.appendChild(mk('strong', { class: 'small' }, T('cycleIncluded')));
    if (includeList.length) {
      const ul = mk('ul');
      for (const s of includeList) ul.appendChild(mk('li', null, stepDisplayName(s)));
      c1.appendChild(ul);
    } else {
      c1.appendChild(mk('p', { class: 'muted small' }, T('cycleNoneIncluded')));
    }
    const c2 = mk('div');
    c2.appendChild(mk('strong', { class: 'small' }, T('cycleSkipped')));
    if (skipList.length) {
      const ul = mk('ul');
      for (const s of skipList) ul.appendChild(mk('li', { class: 'muted' }, stepDisplayName(s)));
      c2.appendChild(ul);
    } else {
      c2.appendChild(mk('p', { class: 'muted small' }, '—'));
    }
    cols.append(c1, c2);
    detail.appendChild(cols);
  }

  // Library & Pair Checker
  const pairA = el('pairA');
  const pairB = el('pairB');
  const libSearch = el('libSearch');

  function populatePairSelects() {
    const valA = pairA.value || 'retinoid';
    const valB = pairB.value || 'bha';
    pairA.replaceChildren();
    pairB.replaceChildren();
    for (const ing of INGREDIENTS) {
      pairA.add(new Option(ingName(ing.id), ing.id));
      pairB.add(new Option(ingName(ing.id), ing.id));
    }
    pairA.value = valA;
    pairB.value = valB;
  }

  function renderPairResult() {
    const res = getPairInteraction(pairA.value, pairB.value);
    const box = el('pairResult');
    box.className = 'pair-result ' + res.level;
    box.replaceChildren();
    if (res.level === 'same') {
      box.appendChild(mk('span', null, T('pairSame')));
      return;
    }
    const labelMap = { avoid: 'pairAvoid', caution: 'pairCaution', synergy: 'pairSynergy', safe: 'pairSafe' };
    box.append(
      mk('strong', null, T(labelMap[res.level] || 'pairSafe')),
      mk('p', null, langCode() === 'zh-TW' ? res['zh-TW'] : res.en)
    );
  }

  pairA.onchange = renderPairResult;
  pairB.onchange = renderPairResult;
  libSearch.oninput = renderLibrary;

  const FILTER_GROUPS = [
    { id: 'all', key: 'groupAll' },
    { id: 'exfoliant', key: 'groupExfoliant' },
    { id: 'active', key: 'groupActive' },
    { id: 'brighten', key: 'groupBrighten' },
    { id: 'acne', key: 'groupAcne' },
    { id: 'repair', key: 'groupRepair' },
    { id: 'protection', key: 'groupProtection' }
  ];

  function renderLibrary() {
    const filterRow = el('libFilters');
    filterRow.replaceChildren();
    for (const g of FILTER_GROUPS) {
      const btn = mk('button', {
        type: 'button',
        class: 'filter-chip' + (libGroup === g.id ? ' active' : ''),
        'aria-pressed': String(libGroup === g.id)
      }, T(g.key));
      btn.onclick = () => { libGroup = g.id; renderLibrary(); };
      filterRow.appendChild(btn);
    }

    const q = libSearch.value.trim().toLowerCase();
    const list = el('libList');
    list.replaceChildren();
    const items = INGREDIENTS.filter(ing => {
      if (libGroup !== 'all' && ing.group !== libGroup) return false;
      if (!q) return true;
      return [ing.en, ing.shortEn, ing['zh-TW'], ing.shortZh, ing.noteEn, ing.noteZh]
        .some(s => String(s).toLowerCase().includes(q));
    });

    for (const ing of items) {
      const card = mk('article', { class: 'ing-card' });
      const timeBadge = ing.bestTime === 'am'
        ? mk('span', { class: 'badge badge-am' }, T('bestAm'))
        : ing.bestTime === 'pm'
          ? mk('span', { class: 'badge badge-pm' }, T('bestPm'))
          : mk('span', { class: 'badge badge-cat' }, T('bestBoth'));

      const avoids = [];
      const syns = [];
      for (const other of INGREDIENTS) {
        if (other.id === ing.id) continue;
        const rel = getPairInteraction(ing.id, other.id);
        if (rel.level === 'avoid') avoids.push(ingShort(other.id));
        else if (rel.level === 'synergy') syns.push(ingShort(other.id));
      }

      const head = mk('div', { class: 'section-head' });
      head.append(mk('h3', null, ingName(ing.id)), timeBadge);
      card.append(
        head,
        mk('p', null, langCode() === 'zh-TW' ? ing.noteZh : ing.noteEn)
      );
      if (avoids.length) {
        const line = mk('div', { class: 'ing-rel' });
        line.append(mk('strong', { style: 'color:var(--danger)' }, T('conflictsWith') + ' '), document.createTextNode(avoids.join(', ')));
        card.appendChild(line);
      }
      if (syns.length) {
        const line = mk('div', { class: 'ing-rel' });
        line.append(mk('strong', { style: 'color:var(--safe)' }, T('pairsWith') + ' '), document.createTextNode(syns.join(', ')));
        card.appendChild(line);
      }
      const addBtn = mk('button', { type: 'button', class: 'btn-secondary' });
      addBtn.append(mkIcon(ICONS.plus), mk('span', null, T('addToRoutine')));
      addBtn.onclick = () => {
        openStepDialog(null, {
          name: ingShort(ing.id),
          time: ing.bestTime === 'am' ? 'am' : (ing.bestTime === 'pm' ? 'pm' : 'both'),
          category: ing.defaultCat,
          ingredients: [ing.id]
        });
      };
      card.appendChild(addBtn);
      list.appendChild(card);
    }
    renderPairResult();
  }

  // Help Dialog, Share (R053), JSON Backup / Import / Restore
  const helpDialog = el('helpDialog');
  el('help').onclick = () => helpDialog.showModal();

  el('shareBtn').onclick = async () => {
    const shareUrl = location.protocol === 'file:'
      ? 'https://peterkuo.github.io/skincare-routine/'
      : location.origin + location.pathname;
    const text = T('shareText');
    if (navigator.share) {
      try {
        await navigator.share({ title: T('appTitle'), text, url: shareUrl });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${shareUrl}`);
      showToast(T('shareCopied'));
    } catch {
      showToast(shareUrl, { durationMs: 3500 });
    }
  };

  el('exportBtn').onclick = () => {
    const payload = {
      app: APP_ID,
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      data: state
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('href', url);
    a.download = `${APP_ID}-backup-${todayIso()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(T('exportDone'));
  };

  const confirmDialog = el('confirmDialog');
  let confirmResolver = null;
  function openConfirmDialog(message, okLabel) {
    return new Promise(resolve => {
      confirmResolver = resolve;
      el('confirmMessage').textContent = message;
      el('confirmOkBtn').textContent = okLabel;
      confirmDialog.showModal();
    });
  }
  function finishConfirm(ok) {
    if (confirmDialog.open) confirmDialog.close();
    const r = confirmResolver;
    confirmResolver = null;
    if (r) r(ok);
  }
  el('confirmOkBtn').onclick = () => finishConfirm(true);
  el('confirmCancelBtn').onclick = () => finishConfirm(false);
  confirmDialog.addEventListener('close', () => { if (confirmResolver) finishConfirm(false); });

  const importFile = el('importFile');
  el('importBtn').onclick = () => {
    importFile.value = '';
    importFile.click();
  };
  importFile.onchange = async () => {
    const file = importFile.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const rawData = (json && typeof json === 'object' && json.data && Array.isArray(json.data.steps))
        ? json.data
        : json;
      if (!rawData || !Array.isArray(rawData.steps)) throw Error('Invalid structure');
      const next = sanitizeState(rawData);
      if (!(await openConfirmDialog(T('importConfirm', { cur: state.steps.length, next: next.steps.length }), T('importJson')))) return;
      const prev = snapshotState();
      state = next;
      saveState();
      helpDialog.close();
      renderAll();
      showToast(T('importSuccess', { n: next.steps.length }), { undo: () => restoreSnapshot(prev) });
    } catch {
      showToast(T('importInvalid'), { durationMs: 3200 });
    }
  };

  el('restoreBtn').onclick = async () => {
    if (!(await openConfirmDialog(T('restoreConfirm'), T('restoreDefault')))) return;
    const prev = snapshotState();
    state = defaultState();
    saveState();
    helpDialog.close();
    renderAll();
    showToast(T('presetApplied'), { undo: () => restoreSnapshot(prev) });
  };

  el('reloadBtn').onclick = () => {
    el('errorBanner').hidden = true;
    state = loadState();
    applyTranslations();
    populateCategorySelect();
    populatePairSelects();
    renderAll();
  };

  // Keyboard shortcuts (? to open Help when not typing)
  document.addEventListener('keydown', event => {
    if (event.key === '?' && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!helpDialog.open && !stepDialog.open && !presetDialog.open && !confirmDialog.open) {
        event.preventDefault();
        helpDialog.showModal();
      }
    }
  });

  // Global error escape hatch
  window.addEventListener('error', () => {
    const b = el('errorBanner');
    if (b) b.hidden = false;
  });
  window.addEventListener('unhandledrejection', () => {
    const b = el('errorBanner');
    if (b) b.hidden = false;
  });

  function renderAll() {
    switchTab(state.activeTab, false);
    if (state.activeTab !== 'routine') renderRoutine();
    if (state.activeTab !== 'cycle') renderCycle();
    if (state.activeTab !== 'library') renderLibrary();
  }

  // Initial boot
  applyTranslations();
  populateCategorySelect();
  populatePairSelects();
  renderAll();
})();
