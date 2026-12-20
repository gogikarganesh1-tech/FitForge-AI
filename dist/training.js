'use strict';
let gymFilter = 'Everywhere',
  levelFilter = 'All levels';
const images = ['strength.webp', 'workout0.webp', 'workout1.webp', 'workout2.webp', 'workout3.webp'];
const elapsed = (r, now = Date.now()) => r.elapsed + (r.start === null ? 0 : Math.max(0, now - r.start));
function clock(ms) {
  if (ms == null) return 'Time unavailable';
  const secs = Math.floor(ms / 1000);
  return [Math.floor(secs / 60), secs % 60].map((t) => String(t).padStart(2, '0')).join(':');
}
function series(move) {
  const [a, b] = move[1].split(' × ');
  return {
    count: b ? +a : 1,
    target: parseInt(b || a),
    unit: move[1].includes('sec')
      ? 'sec'
      : move[1].includes('min')
        ? 'min'
        : move[1].includes('side')
          ? 'reps/side'
          : 'reps',
  };
}
function normalizedSets(moves, r) {
  return moves.map((move, i) => {
    const { count, target } = series(move);
    return Array.from({ length: count }, (_, j) => r.sets?.[i]?.[j] ?? (r.done.includes(i) ? target : null));
  });
}
function bestSets() {
  const best = new Map();
  for (const [date, d] of Object.entries(db.days)) {
    if (!d.finished || !d.completedSets) continue;
    routineFor(d)[4].forEach((move, i) => {
      const score = Math.max(0, ...(d.completedSets[i] || []));
      const unit = series(move).unit;
      const key = move[0] + '/' + unit;
      if (score > (best.get(key)?.score || 0))
        best.set(key, { name: move[0], score, unit, date });
    });
  }
  return [...best.values()].sort((a,b) => b.date.localeCompare(a.date));
}
function recordsCard() {
  const rows = bestSets();
  return `<section class="card records">${heading('Personal records','History')}
    <small>${rows.length ? 'Best single set from completed workouts' : 'Finish a workout to see your best sets here.'}</small>
    ${rows.map(x => `<div class="bestRow"><div><b>${esc(x.name)}</b><small>${dateText(x.date)}</small></div><strong>${x.score} ${x.unit}</strong></div>`).join('')}</section>`;
}
function restSeconds() {
  try {
    const value = localStorage.getItem('fit-rest-seconds');
    if (['0','30','60','90','120'].includes(value)) return Number(value);
  } catch {}
  return 60;
}
function tick() {
  const r = getDay().run;
  if (!r || !$('#timer')) return;
  const now = elapsed(r);
  $('#timer').textContent = clock(now);
  $('#rest').textContent = r.rest > now ? 'Rest ' + clock(r.rest - now) : 'Rest ' + (+$('#autoRest').value || 60) + 's';
}
function workouts() {
  return (
    hero() +
    workoutTools() +
    `<section class="card"><div class="row wrap">${heading('Routine library', 'Dumbbell')}<div class="filters">${select('place', 'Location', ['Everywhere', 'Home', 'Gym'], gymFilter)}${select('level', 'Difficulty', ['All levels', 'Beginner', 'Intermediate'], levelFilter)}</div></div><div class="routineGrid">${
      routines
        .map(([name, time, level, place, moves], i) => {
          if (
            (gymFilter !== 'Everywhere' && place !== gymFilter) ||
            (levelFilter !== 'All levels' && level !== levelFilter)
          )
            return '';
          return `<button class="routine" data-action="details:${i}"><img loading="lazy" src="${images[i]}" alt=""><span><small>${place} · ${level}</small><b>${name}</b><small>${time} min · ${moves.length} exercises ${!getDay().plan && i === getDay().routine ? '· Selected' : ''}</small></span></button>`;
        })
        .join('') || '<p>No routines match both filters. Try a different location or difficulty.</p>'
    }</div></section>` +
    recordsCard() + workHistory()
  );
}
function workHistory() {
  const dates = Object.keys(db.days)
    .filter((k) => db.days[k].finished || db.days[k].run)
    .sort()
    .reverse();
  return `<section class="card">${heading('Session history', 'History')}${
    dates
      .map((k) => {
        const d = getDay(k);
        return `<button class="meal" data-action="inspect:${k}"><span>${routineFor(d)[0]}<small>${dateText(k)} · ${d.finished ? 'Complete' : 'In progress'}</small></span>${d.finished ? clock(d.duration) : 'Resume'}${icon('ChevronRight', 17)}</button>`;
      })
      .join('') || '<p>Start a workout to see it here.</p>'
  }</section>`;
}
function details(i) {
  const [name, time, level, place, moves] = routines[i];
  modal(
    name,
    `<img class="sessionPic" src="${images[i]}" alt=""><p>${place} · ${level} · ${time} min</p>${moves.map(([a, b]) => `<div class="row detailLine">${a}<small>${b}</small></div>`).join('')}${button('routine:' + i, !getDay().plan && i === getDay().routine ? (getDay().finished ? 'View summary' : getDay().run ? 'Resume workout' : 'Start workout') : 'Select for ' + dateText(day, { month: 'short', day: 'numeric' }), 'Dumbbell', 'primary wide')}`,
  );
}
function session() {
  const d = getDay(),
    [name, , , , moves] = routineFor(d);
  if (!d.run && !d.finished) update({ run: { start: Date.now(), elapsed: 0, rest: 0, done: [], sets: [] } });
  const r = getDay().run;
  clearInterval(sessionTimer);
  if (d.finished) {
    modal(
      name,
      `<div class="stack"><img class="sessionPic" src="${images[d.routine]}" alt=""><h3 class="celebrate">${icon('CircleCheck')} Workout complete</h3><b>${dateText(day)} · ${clock(d.duration)}</b>${moves.map(([label, target], i) => `<div class="row">${label}<small>${d.completedSets?.[i]?.length ? d.completedSets[i].join(' + ') + ' ' + series(moves[i]).unit : target + ' planned'}</small></div>`).join('')}${button('close', 'Done')}${button('undoFinish', 'Undo completion', 'RotateCcw', 'text')}</div>`,
    );
    return;
  }
  r.sets = normalizedSets(moves, r);
  modal(
    name,
    `<div class="stack">
 <div class="clockbar"><strong id="timer"></strong><button class="secondary" id="rest" data-action="rest">Rest 60s</button>${button('pause', r.start ? 'Pause' : 'Resume', r.start ? 'Pause' : 'Play', 'secondary')}</div>
 <label class="restChoice">Auto rest<select id="autoRest">${[0,30,60,90,120].map(n => `<option value="${n}" ${n===restSeconds()?'selected':''}>${n?n+' seconds':'Off'}</option>`).join('')}</select></label>
 <small>Tap the countdown to skip rest. Enter reps or time, then tick each set. The workout timer continues when closed. Rest counts toward your session.</small>
 ${moves
   .map(([label, target], i) => {
     const spec = series(moves[i]);
     return `<div class="setBlock"><b>${label}</b><small>${target}${spec.unit === 'reps' ? ' reps' : ''}</small><div class="sets">${r.sets[i].map((n, j) => `<label>Set ${j + 1}<span><input type="number" min="1" max="999" step="1" inputmode="numeric" data-reps="${i}-${j}" value="${n ?? spec.target}" aria-label="${label} set ${j + 1} ${spec.unit}"><input type="checkbox" data-set="${i}-${j}" aria-label="Complete ${label} set ${j + 1}" ${n ? 'checked' : ''}></span></label>`).join('')}</div></div>`;
   })
   .join(
     '',
   )}<button data-action="finish" class="primary" ${r.done.length === moves.length ? '' : 'disabled'}>Finish workout</button>${button('discard', 'Discard session', '', 'danger')}</div>`,
  );
  $('#autoRest').onchange = e => {
    try { localStorage.setItem('fit-rest-seconds',e.target.value); } catch {}
    const r = getDay().run;
    r.rest = 0;
    update({run:r});
    tick();
  };
  tick();
  sessionTimer = setInterval(tick, 500);
}
function setChange(el) {
  const k = el.dataset.set || el.dataset.reps;
  const [i, j] = k.split('-').map(Number),
    r = getDay().run,
    input = $(`[data-reps="${k}"]`),
    check = $(`[data-set="${k}"]`);
  if (!r) return;
  if (!input.value || !input.validity.valid) {
    input.value = r.sets[i][j] ?? series(routineFor(getDay())[4][i]).target;
    check.checked = !!r.sets[i][j];
    return;
  }
  r.sets[i][j] = check.checked ? Number(input.value) : null;
  r.done = r.sets.flatMap((row, i) => (row.every(Boolean) ? [i] : []));
  if (el === check) {
    const seconds = Number($('#autoRest').value);
    r.rest = check.checked && seconds && r.done.length < r.sets.length ? elapsed(r) + seconds * 1000 : 0;
    tick();
  }
  update({ run: r });
  $('[data-action="finish"]').disabled = r.done.length !== r.sets.length;
}
function trainingAction(a, arg) {
  const d = getDay(),
    r = d.run;
  switch (a) {
    case 'details':
      details(+arg);
      break;
    case 'inspect':
      goDate(arg);
      session();
      break;
    case 'undoFinish':
      confirmAction(
        'Reopen workout?',
        'Your completed sets and time will be available to edit.',
        'reopenSession',
        'Reopen',
      );
      break;
    case 'reopenSession':
      update({
        finished: false,
        run: {
          start: null,
          elapsed: d.duration ?? 0,
          done: routineFor(d)[4].map((_, i) => i),
          sets: d.completedSets || [],
          rest: 0,
        },
        duration: null,
        completedSets: null,
      });
      session();
      break;
    case 'rest':
      r.rest = r.rest > elapsed(r) ? 0 : elapsed(r) + (+$('#autoRest').value || 60) * 1000;
      update({ run: r });
      tick();
      break;
    case 'pause':
      update({ run: r.start ? { ...r, elapsed: elapsed(r), start: null } : { ...r, start: Date.now() } });
      const btn = $('[data-action="pause"]');
      btn.innerHTML = getDay().run.start ? icon('Pause', 16) + 'Pause' : icon('Play', 16) + 'Resume';
      tick();
      break;
    case 'finish':
      if (r && r.done.length === routineFor(d)[4].length) {
        update(
          { finished: true, duration: elapsed(r), completedSets: r.sets, run: null },
          'Workout complete',
        );
        session();
      }
      break;
  }
}

// These numeric exercise IDs are persisted. Add new movements at the end only.
const exerciseLibrary = routines.flatMap((r) => r[4]);
function routineFor(d) {
  if (!d.plan) return routines[d.routine];
  let seconds = 0;
  const moves = d.plan.map(([id, sets, target]) => {
    const original = exerciseLibrary[id];
    const unit = series(original).unit;
    const suffix = { reps: '', 'reps/side': ' per side', sec: ' sec', min: ' min' }[unit];
    seconds += sets * (target * { reps: 3, 'reps/side': 6, sec: 1, min: 60 }[unit] + 60);
    return [original[0], sets + ' × ' + target + suffix];
  });
  return ['My workout', Math.max(1, Math.ceil((seconds - 60) / 60)), 'Custom', '', moves];
}
function lastPlan() {
  const date = Object.keys(db.days)
    .filter((k) => k !== day && db.days[k].plan)
    .sort()
    .pop();
  return date && db.days[date].plan;
}
function workoutTools() {
  const d = getDay();
  if (d.run || d.finished) return '';
  return `<div class="buildTools">${button('buildRoutine', d.plan ? 'Edit workout' : 'Build workout', 'SlidersHorizontal', 'secondary')}${lastPlan() ? button('copyRoutine', 'Reuse last', 'History', 'text') : ''}</div>`;
}
function editRoutine(copy = false) {
  const d = getDay();
  if (d.run || d.finished) return;
  const rows = copy ? lastPlan() : d.plan;
  modal(
    'My workout',
    `<form id="routineForm" class="stack">
    <small>${dateText(day)} · Choose up to 12 exercises. Changes apply only to this date.</small>
    <div id="moves" class="stack"></div>
    ${button('addMove', 'Add exercise', 'Plus', 'secondary')}${submit('Save workout')}</form>`,
  );
  (rows || [[0, 3, 10]]).forEach((row) => appendMove(row, false));
}
function appendMove([index, count, target], scroll = true) {
  const list = $('#moves');
  if (list.children.length >= 12) return;
  const row = document.createElement('div');
  row.className = 'moveRow';
  row.innerHTML =
    select(
      'exercise',
      'Exercise',
      exerciseLibrary.map((m) => m[0]),
      exerciseLibrary[index][0],
    ) +
    `<div class="moveTargets">${field('sets', 'Sets', count, 1, 10)}${field('target', series(exerciseLibrary[index]).unit, target, 1, 999)}${tool('removeMove', 'Remove exercise', 'Trash2')}</div>`;
  row.querySelector('select').onchange = (e) => {
    const spec = series(exerciseLibrary[e.target.selectedIndex]);
    row.querySelector('[name=sets]').value = spec.count;
    const input = row.querySelector('[name=target]');
    input.value = spec.target;
    input.parentElement.firstChild.textContent = spec.unit;
  };
  list.append(row);
  numberMoves();
  if (scroll) row.scrollIntoView({ block: 'nearest' });
}
function numberMoves() {
  const rows = document.querySelectorAll('.moveRow');
  rows.forEach((row, i) => {
    const remove = row.querySelector('button');
    remove.dataset.action = 'removeMove:' + i;
    remove.disabled = rows.length === 1;
    remove.setAttribute('aria-label', 'Remove exercise ' + (i + 1));
    row.querySelector('label').firstChild.textContent = 'Exercise ' + (i + 1);
  });
  $('button[data-action=addMove]').disabled = rows.length === 12;
}
