'use strict';
function completion(n, target) {
  return Math.round((100 * n) / target) + '%';
}
function review() {
  const dates = week(),
    days = dates.map((k) => getDay(k));
  const plots = [
    ['Calories', 'kcal', db.profile.kcal],
    ['Protein', 'g', db.profile.protein],
    ['Water', 'ml', db.profile.water],
  ];
  const logs = days.map((d) => [...totals(d.meals).slice(0, 2), d.water]);
  const charts = plots
    .map(([name, unit, target], i) => {
      const vals = logs.map((a) => a[i]),
        max = Math.max(target, ...vals);
      return `<div class="historyPlot"><div class="row"><b>${name}</b><small>${vals.filter((n) => n >= target).length} / ${range} days at goal</small></div>
   <div class="columns" style="--target:${(100 * target) / max}%">${vals.map((n, j) => `<button data-action="day:${dates[j]}" title="${dateText(dates[j])} · ${dec(n)} ${unit}" aria-label="${dateText(dates[j])} · ${name} ${dec(n)} ${unit}"><i style="height:${n ? Math.max(2, (n * 100) / max) : 0}%"></i></button>`).join('')}</div>
   <div class="row"><small>${dateText(dates[0], { month: 'short', day: 'numeric' })}</small><small>Goal ${fmt(target)} ${unit}</small><small>${dateText(day, { month: 'short', day: 'numeric' })}</small></div></div>`;
    })
    .join('');
  const first = new Date(dates[0] + 'T12:00:00').getDay();
  const history = dates
    .map((k, i) => {
      const d = days[i];
      return `<button title="${dateText(k)}" aria-label="${dateText(k)} ${d.finished ? 'workout complete' : d.run ? 'started' : 'no session'}" class="${d.finished ? 'complete' : d.run ? 'ongoing' : ''}" data-action="day:${k}">${+k.slice(-2)}</button>`;
    })
    .join('');
  const summary = Array.from({ length: Math.ceil(range / 7) }, (_, i) => {
    const b = days.length - i * 7,
      a = Math.max(0, b - 7),
      rows = days.slice(a, b),
      tot = totals(rows.flatMap((d) => d.meals));
    const label = (k) => dateText(k, { day: 'numeric', month: 'short' });
    return `<div class="row weekReview"><span>${label(dates[a])} – ${label(dates[b - 1])}<small>${fmt(tot[0])} kcal · ${dec(tot[1])} g protein · ${litres(rows.reduce((s, d) => s + d.water, 0))} L</small></span><b>${rows.filter((d) => d.finished).length} workouts</b></div>`;
  }).join('');
  return `<section class="card">${heading('Daily totals', 'ChartNoAxesColumn')}<p>Select a day to see its entries. The dotted line marks your current goal.</p><div class="historyGrid">${charts}</div></section>
 <div class="split"><section class="card">${heading('Workout calendar', 'CalendarCheck')}<p>Violet marks completed sessions. Cyan marks open sessions.</p><div class="calendar">${['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((s) => `<small>${s}</small>`).join('')}${'<span></span>'.repeat(first)}${history}</div></section>
 <section class="card">${heading('Weekly totals', 'CalendarRange')}<p>Logged entries only, grouped back from the selected day.</p>${summary}</section></div>`;
}
function enhance() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const shell = $('#content');
  if (!reduced && shell.animate) {
    shell.animate(
      [
        { opacity: 0.75, transform: 'translateY(4px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 175, easing: 'ease-out' },
    );
  }
  const ring = $('.ring strong');
  if (ring && !reduced) {
    const end = totals(getDay().meals)[0],
      start = performance.now();
    function frame(now) {
      if (!ring.isConnected) return;
      const t = Math.min(1, Math.max(0, (now - start) / 450));
      ring.textContent = fmt(end * (1 - (1 - t) ** 3));
      if (t < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
}
function showMacroCheck() {
  const f = $('#profileForm').elements;
  const n = 4 * (+f.protein.value + +f.carbs.value) + 9 * f.fat.value;
  $('#macroCheck').textContent =
    `Macros add up to ${fmt(n)} kcal. ${n === +f.kcal.value ? 'Targets match.' : 'Use the calculated value or adjust the grams before saving.'}`;
  return n;
}
function pickUnit(form) {
  const qty = form.elements.qty,
    unit = form.elements.unit;
  const factor = Number(unit.value);
  qty.value = +((qty.value * factor) / draftMeal.factor).toFixed(5);
  draftMeal.factor = factor;
  qty.min = 0.00001 * factor;
  qty.max = 30 * factor;
  preview();
}
function quantityText(id, q, f) {
  if (id === -1) return (q === 1 ? '' : q + ' × ') + esc(f[1]);
  const [, amt, unit] = portions[id];
  if (q === 1) return f[1];
  return (
    (unit > 0 ? dec(q * unit) + ' pc · ' : '') +
    dec(q * amt) +
    (unit === -1 ? ' ml' : ' g') +
    (f[1].includes('dry') ? ' dry' : f[1].includes('raw') ? ' raw' : '')
  );
}
function unitSelector(id) {
  if (id < 0) return '';
  const [, amount, count] = portions[id];
  return `<label>Unit<select name="unit"><option value="1">Servings</option><option value="${amount}">${count === -1 ? 'Millilitres' : 'Grams'}</option>${count > 0 ? `<option value="${count}">Pieces</option>` : ''}</select></label>`;
}
function presets(name) {
  return `<div class="chips prices">${[20, 50, 100].map((x) => button(`amount:${name}-${x}`, '₹' + x, '', 'secondary')).join('')}<small>or enter your own</small></div>`;
}
function checkPrice() {
  const form = $('#budget');
  if (!form) return;
  const query = form.elements.pantry.value.trim().toLowerCase();
  for (const row of form.querySelectorAll('.price'))
    row.hidden = !row.textContent.toLowerCase().includes(query);
}
function exportStatus() {
  let date;
  try { date = localStorage.getItem('fit-export-date'); } catch {}
  return 'Last download requested in this browser · ' + (date || 'None') + '. Check Files for your copy.';
}
function settings() {
  modal(
    'Settings',
    `<div class="stack">${button('profile', 'Profile & daily targets', 'UserRound', 'secondary')}${button('layout','Customize dashboard','SlidersHorizontal','secondary')}${button('switchBook', demo ? 'Open my journal' : 'Explore sample data', 'BookOpen', 'secondary')}
 ${demo ? '' : '<small id="exportDate">' + esc(exportStatus()) + '</small>'}
 ${button('download', 'Download journal (.json)', 'Download', 'secondary')}
 ${!demo ? `<label class="restore">Restore a JSON backup<input type="file" id="backup" accept=".json,application/json"></label>` : ''}
 ${previous ? button('undo', 'Undo journal replacement', 'RotateCcw', 'secondary') : ''}
 ${button('install', 'Use on your phone', 'Smartphone', 'secondary')}
 <small>${demo ? 'Sample data is isolated in this tab. Switch to your journal for personal tracking.' : backend ? 'Saved to SQLite on this computer.' : 'Saved in this browser. Clearing site data removes entries. Devices do not sync.'} Backups contain personal information.</small>
 <small>FitForge AI. Suggestions use rules. Recipes and prices are estimates. Check labels and allergens.</small>
 ${button('fresh', demo ? 'Reset sample data' : 'Clear journal', 'Trash2', 'danger')}</div>`,
  );
}
function extraAction(a, arg) {
  switch (a) {
    case 'reload':
      location.reload();
      break;
    case 'reopen':
      confirmAction(
        'Reload saved journal?',
        'This discards unsaved local edits. Export them first if you want a copy.',
        'discardChanges',
        'Reload',
      );
      break;
    case 'discardChanges':
      unsent = null;
      location.reload();
      break;
    case 'retry':
      flush();
      break;
    case 'restore':
      if (restoreCandidate && readyToChange()) loadBook(restoreCandidate);
      break;
    case 'undo':
      confirmAction(
        'Restore previous journal?',
        'This replaces the current journal and its latest edits.',
        'undoConfirmed',
        'Restore previous',
      );
      break;
    case 'undoConfirmed':
      if (previous && readyToChange()) loadBook(previous);
      break;
    case 'switchBook':
      switchBook(!demo);
      break;
    case 'amount': {
      const [key, n] = arg.split('-');
      $(`[name="${key}"]`).value = n;
      break;
    }
    case 'newSample':
      if (readyToChange()) loadBook(sample());
      break;
    case 'hideLegacy':
      delete db.legacyExamples;
      persist();
      render();
      break;
    case 'allPantry':
    case 'nonePantry':
      for (const item of document.querySelectorAll('.price:not([hidden]) input[type=checkbox]'))
        item.checked = a === 'allPantry';
      break;
    default:
      trainingAction(a, arg);
  }
}
