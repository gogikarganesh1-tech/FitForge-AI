'use strict';
function blank() {
  return { profile: { ...defaults(), name: 'You' }, days: {}, version: 1, example: false };
}
function decode(value) {
  const raw = JSON.parse(value),
    out = blank();
  const fail = () => {
    throw new Error('Invalid or incompatible journal');
  };
  const num = (x, min = 0, max = 20000) => (Number.isFinite(x) && x >= min && x <= max ? x : fail());
  const idx = (x, len) => (Number.isInteger(x) ? num(x, 0, len - 1) : fail());
  const obj = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : fail());
  const list = (x) => (Array.isArray(x) ? x : fail());
  const str = (x, max = 60) => (typeof x === 'string' && x.trim() && x.length <= max ? x : fail());
  const one = (x, choices) => (choices.includes(x) ? x : fail());
  const dayKey = (k) => /^\d{4}-\d\d-\d\d$/.test(k) && k >= '2000-01-01' && offset(k, 0) === k;
  if (obj(raw).version !== 1) fail();
  const p = obj(raw.profile),
    q = out.profile;
  q.name = str(p.name, 32).trim();
  if (p.setup !== undefined) q.setup = one(p.setup, [true, false]);
  if (p.layout !== undefined) {
    q.layout = list(p.layout).map((x) => one(x, ['workout', 'steps', 'nutrition', 'meals', 'weight']));
    if (!q.layout.length || new Set(q.layout).size !== q.layout.length) fail();
  }
  q.diet = one(p.diet, ['All foods', 'Vegetarian', 'Vegetarian + eggs']);
  q.goal = one(p.goal, ['Build muscle', 'Improve fitness', 'Maintain weight', 'Lose fat']);
  q.activity = one(p.activity ?? 'Moderate', ['Light', 'Moderate', 'Active', 'Very active']);
  for (const [key, max] of Object.entries({
    kcal: 20000,
    water: 15000,
    protein: 1000,
    carbs: 2000,
    fat: 1000,
    budget: 5000,
  }))
    q[key] = num(p[key], key === 'budget' ? 0 : 1, max);
  q.age = p.age === '' ? '' : num(p.age, 1, 120);
  q.height = p.height === '' ? '' : num(p.height, 60, 260);
  if (![27, 160, foods.length].includes(list(p.prices).length)) fail();
  p.prices.forEach((v, i) => (q.prices[i] = num(v, 0, 5000)));
  out.exclude = list(raw.exclude ?? []).map((x) => idx(x, foods.length));
  out.dayLimit = num(raw.dayLimit ?? 200);
  if (raw.example === true || raw.legacyExamples === true) out.legacyExamples = true;
  for (const [date, v] of Object.entries(obj(raw.days))) {
    if (!dayKey(date)) fail();
    const d = (out.days[date] = {
      routine: idx(obj(v).routine, routines.length),
      water: num(v.water),
      steps: idx(v.steps === undefined ? 0 : v.steps, 200001),
      finished: one(v.finished ?? false, [true, false]),
    });
    if (v.weight != null) d.weight = num(v.weight, 1, 500);
    d.meals = list(v.meals).map((row) => {
      const [id, qty, g, custom] = list(row);
      if (row.length !== (id === -1 ? 4 : 3)) fail();
      const r = [id === -1 ? -1 : idx(id, foods.length), num(qty, 0.00001, 30), idx(g, 4)];
      if (id === -1) {
        if (list(custom).length !== 6) fail();
        r.push([str(custom[0]), str(custom[1]), ...custom.slice(2).map((x) => num(x, 0, 5000))]);
      }
      return r;
    });
    if (v.plan != null) {
      if (!list(v.plan).length || v.plan.length > 12) fail();
      d.plan = v.plan.map((row) => {
        if (list(row).length !== 3 || !row.every(Number.isInteger)) fail();
        return [idx(row[0], exerciseLibrary.length), idx(row[1] - 1, 10) + 1, idx(row[2] - 1, 999) + 1];
      });
    }
    const size = d.plan?.length ?? routines[d.routine][4].length;
    function sets(a) {
      if (a == null) return [];
      if (list(a).length > size) fail();
      return a.map((row, i) => {
        if (list(row).length > 10) fail();
        return row.map((x) => (x === null ? null : num(x, 1, 999)));
      });
    }
    if (v.duration != null) d.duration = num(v.duration, 0, 1e15);
    if (v.completedSets) d.completedSets = sets(v.completedSets);
    if (v.run != null) {
      if (d.finished) fail();
      const x = obj(v.run);
      d.run = {
        start: x.start === null ? null : num(x.start, 1, 1e15),
        elapsed: num(x.elapsed, 0, 1e15),
        done: [...new Set(list(x.done).map((m) => idx(m, size)))],
        sets: sets(x.sets),
        rest: num(x.rest ?? 0, 0, 1e15),
      };
    }
  }
  return out;
}
function exportFile(data, name = 'fitforge') {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name + '-' + localDay() + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}
let demo = false,
  restoreCandidate = null,
  previous = null,
  unsent = null,
  flushing = false,
  baseText = null,
  conflict = false,
  personal = null,
  exampleCopy;
const demoKey = 'fitforge-demo-11';
function warning(reason = '') {
  const box = $('#sync');
  box.hidden = !reason;
  box.innerHTML = reason
    ? `<span>${esc(reason)}</span>${button('download', 'Export', 'Download', 'text')}${conflict ? button('reopen', 'Reload saved', '', 'text') : button('retry', 'Retry', 'RefreshCw', 'text')}`
    : '';
}
function commitLocal(text) {
  const existing = localStorage.getItem(key);
  if (existing !== baseText && existing !== text) {
    conflict = true;
    throw Error('Conflict');
  }
  localStorage.setItem(key, text);
  baseText = text;
}
// The browser may cancel a pending Web Lock when the page is unloaded.
window.addEventListener('pagehide', () => {
  if (backend || demo || conflict || !unsent) return;
  try {
    commitLocal(unsent.text);
  } catch {
    /* The normal save path reports failures. */
  }
});
async function saveSnapshot(text) {
  if (demo) {
    sessionStorage.setItem(demoKey, text);
    return;
  }
  if (backend) {
    const ctl = new AbortController(),
      alarm = setTimeout(() => ctl.abort(), 12000);
    try {
      const r = await fetch('/api/journal', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'If-Match': String(revision) },
        body: text,
        signal: ctl.signal,
      });
      if (r.status === 409) {
        const current = await fetch('/api/journal', { cache: 'no-store' }).then((r) => r.json());
        if (JSON.stringify(decode(JSON.stringify(current.journal))) !== JSON.stringify(decode(text))) {
          conflict = true;
          throw Error('Conflict');
        }
        revision = current.revision;
        return;
      }
      if (!r.ok) throw Error('Write failed');
      revision = (await r.json()).revision;
    } finally {
      clearTimeout(alarm);
    }
  } else {
    const commit = () => {
      if (unsent?.text === text) commitLocal(text);
    };
    if (navigator.locks) await navigator.locks.request('fitforge-write', commit);
    else commit();
  }
}
async function flush() {
  if (flushing || conflict || !unsent) return;
  flushing = true;
  try {
    while (unsent) {
      const job = unsent;
      await saveSnapshot(job.text);
      if (job === unsent) {
        unsent = null;
        warning();
        if (job.message) notice(job.message);
      }
    }
  } catch (err) {
    warning(
      conflict
        ? 'Another tab saved first. Export your changes before reloading.'
        : 'Changes unsaved. Check storage or connection, then retry.',
    );
  } finally {
    flushing = false;
  }
}
function persist(message) {
  if (demo && message) message = 'Sample · ' + message;
  unsent = { text: JSON.stringify(db), message };
  flush();
}
function readyToChange() {
  if (unsent || flushing || conflict) {
    if (dialog.open) dialog.close();
    notice('Resolve pending saves first');
    return false;
  }
  return true;
}
function switchBook(toDemo) {
  stopWalk();
  if (!readyToChange()) return;
  if (toDemo) {
    personal = db;
    db = exampleCopy ?? sample();
  } else {
    exampleCopy = db;
    db = personal ?? blank();
  }
  demo = toDemo;
  sessionStorage.setItem('fit-mode', demo ? 'demo' : 'personal');
  if (!demo && !(backend ? revision : baseText)) persist('Personal journal ready');
  exclude = db.exclude || [];
  previous = null;
  historyChat = [];
  goDate(localDay());
  if (!demo && !Object.keys(db.days).length) profileForm();
}
function loadBook(data) {
  previous = db;
  db = data;
  exclude = data.exclude || [];
  historyChat = [];
  restoreCandidate = null;
  persist('Journal updated');
  goDate(localDay());
}
async function readBackup(file) {
  if (!file) return;
  try {
    if (file.size > 4194304) throw Error();
    restoreCandidate = decode(await file.text());
    const count = Object.keys(restoreCandidate.days).length;
    if (new Blob([JSON.stringify(restoreCandidate)]).size > 4194304) throw Error();
    if (demo) {
      act('settings');
      return;
    }
    modal(
      'Restore this journal?',
      `<div class="stack"><p>${esc(restoreCandidate.profile.name)} · ${count} logged days. This replaces your personal journal. Download a backup first. You can undo until you switch journals or refresh.</p>${restoreCandidate.legacyExamples ? '<small>Older sample entries may be mixed with personal entries. All will be kept.</small>' : ''}${button('download', 'Back up current journal', 'Download', 'secondary')}${button('restore', 'Replace with selected backup')}${button('close', 'Cancel', '', 'text')}</div>`,
    );
  } catch {
    restoreCandidate = null;
    modal(
      'Cannot import',
      `<p>Select a valid FitForge AI JSON file under 4 MB. No entries changed.</p>${button('settings', 'Back to settings')}`,
    );
  }
}
async function init() {
  try {
    let raw;
    if (backend) {
      const r = await fetch('/api/journal', { cache: 'no-store' });
      if (!r.ok) throw Error();
      const body = await r.json();
      revision = body.revision;
      raw = body.journal ? JSON.stringify(body.journal) : null;
    } else raw = baseText = localStorage.getItem(key);
    personal = raw ? decode(raw) : blank();
    const exampleText = sessionStorage.getItem(demoKey);
    if (exampleText) {
      try {
        exampleCopy = decode(exampleText);
        exampleCopy.example = true;
        delete exampleCopy.legacyExamples;
      } catch {}
    }
    demo = sessionStorage.getItem('fit-mode') === 'demo';
    db = demo ? (exampleCopy ?? sample()) : personal;
    exclude = db.exclude || [];
    document.body.classList.toggle('light', localStorage.getItem('fit-theme') === 'light');
    navigate();
    window.addEventListener('hashchange', navigate);
    window.addEventListener('beforeunload', (e) => {
      if (unsent) {
        e.preventDefault();
        e.returnValue = '';
      }
    });
    window.addEventListener('online', flush);
    window.addEventListener('storage', (e) => {
      if (!backend && e.key === key && e.newValue !== baseText) {
        if (demo) {
          baseText = e.newValue;
          personal = baseText ? decode(baseText) : blank();
          return;
        }
        conflict = true;
        warning('Journal updated elsewhere. Export local changes or reload the saved journal.');
      }
    });
    function roll() {
      if (localDay() !== midnight && !dialog.open) {
        stopWalk();
        if (day === midnight) goDate(localDay());
        midnight = localDay();
      }
    }
    setInterval(roll, 15000);
    document.addEventListener('visibilitychange', roll);
  } catch {
    $('#content').innerHTML =
      '<h1>Journal unavailable</h1><p>No entries were changed. Enable browser storage or check the Flask server and try again.</p>' +
      button('reload', 'Try again', 'RefreshCw');
  }
}
