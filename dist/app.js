'use strict';
const $ = (s) => document.querySelector(s),
  dialog = $('dialog');
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const icon = (name, size = 20) =>
  `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
const fmt = (n) => Math.round(n).toLocaleString('en-US'),
  dec = (n) => +n.toFixed(1);
const pct = (n, m) => Math.min(100, (100 * n) / m),
  litres = (n) => +(n / 1000).toFixed(3);
const dateText = (day, options = { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) =>
  new Date(day + 'T12:00:00').toLocaleDateString('en-US', options);
const tool = (action, label, symbol, cls = '') =>
  `<button type="button" title="${label}" aria-label="${label}" class="tool ${cls}" data-action="${action}">${icon(symbol)}</button>`;
const button = (a, text, sym = '', cls = 'primary') =>
  `<button type="button" data-action="${a}" class="${cls}" ${cls === 'plain' || cls === 'sample' ? `title="${text}" aria-label="${text}"` : ''}>${sym ? icon(sym, 18) : ''}${text}</button>`;
const heading = (name, sym, cls = '') => `<h2 class="${cls}">${icon(sym, 21)}${name}</h2>`;
const field = (name, label, value, min, max, step = 1, required = true) =>
  `<label>${label}<input type="number" name="${name}" min="${min}" max="${max}" step="${step}" value="${value}" ${required ? 'required' : ''} inputmode="${step === 1 ? 'numeric' : 'decimal'}"></label>`;
const select = (name, label, items, value) =>
  `<label>${label}<select name="${name}">${items.map((s, i) => `<option ${s === value ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></label>`;
const submit = (text) => `<button type="submit" class="primary wide">${text}</button>`;
const views = {
  dashboard: ['Dashboard', 'LayoutDashboard'],
  nutrition: ['Nutrition', 'Apple'],
  workouts: ['Workouts', 'Dumbbell'],
  planner: ['Meal Planner', 'CalendarRange'],
  progress: ['Progress', 'ChartNoAxesCombined'],
  coach: ['Forge Coach', 'Sparkles'],
};
const key = 'fitforge-v1',
  backend = window.FITFORGE_SQLITE;
let fullDay = false,
  activePlan,
  planIndex = 0;
let db,
  day = localDay(),
  page = 'dashboard',
  range = 7,
  notifyTimer,
  sessionTimer,
  revision = 0,
  lastPost = null;
let suggestions = [],
  exclude = [],
  historyChat = [],
  draftMeal,
  midnight = day;
let removedFood = null;
function notice(t) {
  const el = $('#message');
  el.textContent = t;
  el.classList.add('visible');
  clearTimeout(notifyTimer);
  notifyTimer = setTimeout(() => el.classList.remove('visible'), 3000);
}
function getDay(d = day) {
  return db.days[d] || { meals: [], steps: 0, water: 0, routine: 0 };
}
function update(changes, message) {
  const old = getDay();
  const achieved =
    (changes.water >= db.profile.water && old.water < db.profile.water) ||
    (changes.meals &&
      totals(changes.meals)[1] >= db.profile.protein &&
      totals(old.meals)[1] < db.profile.protein);
  if (achieved) message = changes.meals ? 'Protein goal reached' : 'Water goal reached';
  db.days[day] = { ...old, ...changes };
  persist(message);
  render();
  if (achieved && !matchMedia('(prefers-reduced-motion: reduce)').matches)
    $(changes.meals ? '.macros' : '.water')?.animate?.(
      [
        { transform: 'scale(1)' },
        { transform: 'scale(1.018)', borderColor: 'var(--mint)' },
        { transform: 'scale(1)' },
      ],
      { duration: 620 },
    );
}
function modal(title, html) {
  dialog.innerHTML = `<header><h2 id="dialog-title">${title}</h2>${tool('close', 'Close', 'X')}</header>${html}`;
  if (!dialog.open) dialog.showModal();
  else dialog.querySelector('[autofocus],header button')?.focus();
  dialog.scrollTop = 0;
}
function switchTheme() {
  const mode = document.body.classList.toggle('light') ? 'light' : 'dark';
  try {
    localStorage.setItem('fit-theme', mode);
  } catch {}
  render();
}
function sidebar() {
  const p = db.profile,
    light = document.body.classList.contains('light');
  const nav = Object.entries(views)
    .map(
      ([k, [name, sym]]) =>
        `<a aria-label="${name}" title="${name}" href="#${k}" ${page === k ? 'aria-current="page"' : ''}>${icon(sym, 21)}<span>${name}</span><small>${{ dashboard: 'Home', nutrition: 'Food', planner: 'Plan', workouts: 'Train', coach: 'Coach', progress: 'Trends' }[k]}</small></a>`,
    )
    .join('');
  const profile = `<button data-action="profile" class="profile" aria-label="Edit profile"><b>${esc(p.name[0].toUpperCase())}</b><span>${esc(p.name)}<small>${esc(p.goal)}</small></span>${icon('ChevronDown', 17)}</button>`;
  $('aside').innerHTML =
    `<a aria-label="FitForge AI" class="logo" href="#dashboard"><img src="mark.svg" alt="">FitForge<span>AI</span></a>
 <nav>${nav}</nav><div class="foot">
 <div class="journalMode"><small>${demo ? 'Sample journal' : 'Personal journal'}</small>${button('switchBook', demo ? 'Use my journal' : 'View sample', demo ? 'BookOpen' : 'Layers', 'sample')}</div>
 ${button('theme', light ? 'Dark mode' : 'Light mode', light ? 'Moon' : 'Sun', 'plain')}
 ${button('settings', 'Settings', 'Settings', 'plain')}${profile}</div>
 <div class="mobileTools">${demo ? button('switchBook', 'Sample', '', 'sample') : ''}${tool('theme', 'Switch theme', light ? 'Moon' : 'Sun')}${tool('settings', 'Settings', 'Settings')}${profile}</div>`;
}
function hero() {
  const d = getDay(),
    [name, time, level, , moves] = routineFor(d);
  return `<section class="hero art${d.routine}" style="--photo:url(${images[d.routine]})"><div class="overline">${icon('Dumbbell', 18)}${day === localDay() ? 'Today’s' : 'Planned'} workout</div>
 <h2>${name}</h2><div class="meta"><span>${icon('Clock3', 16)}${d.plan ? 'Est. ' : ''}${time} min</span><span>${icon('Layers', 16)}${moves.length} ${moves.length === 1 ? 'exercise' : 'exercises'}</span><span>${icon('ChartNoAxesColumn', 17)}${level}</span></div>
 ${button('session', d.finished ? 'Workout complete' : d.run ? 'Resume workout' : 'Start workout', d.finished ? 'CircleCheck' : 'Play', 'primary start')}
 ${button('choose', 'Change', 'RefreshCw', 'change')}<div class="heroIndex">${routines.map(([title], i) => `<button data-action="details:${i}" class="${!d.plan && d.routine === i ? 'chosen' : ''}" aria-label="Preview ${title}"><i></i></button>`).join('')}</div></section>`;
}
let walking = null,
  motionRequest = 0;
const autoKey = 'fitforge-auto-steps';
let autoSteps = false;
try {
  autoSteps = localStorage.getItem(autoKey) === 'on';
} catch {}
function rememberSteps(enabled) {
  autoSteps = enabled;
  try {
    localStorage.setItem(autoKey, enabled ? 'on' : 'off');
  } catch {
    notice('Step preference only available in this tab');
  }
}
function resumeSteps() {
  if (
    autoSteps &&
    !walking &&
    db &&
    (!db.profile.layout || db.profile.layout.includes('steps')) &&
    !demo &&
    !conflict &&
    !document.hidden &&
    day === localDay() &&
    !$('dialog[open] #stepsForm')
  )
    startWalk(true);
}
function walkingCard() {
  const count = getDay().steps || 0;
  const bars = Array.from({ length: 7 }, (_, i) => getDay(offset(day, i - 6)).steps || 0);
  const max = Math.max(1, ...bars);
  return `<section class="card walking"><div class="walkHead">
    <div>${heading('Steps', 'Activity')}<strong id="stepCount">${fmt(count)}</strong></div>
    <div class="walkBars" role="img" aria-label="Steps over seven days, oldest first: ${bars.join(', ')}">${bars.map((v, i) => `<i title="${offset(day, i - 6)} · ${v}" style="height:${Math.max(5, (100 * v) / max)}%;opacity:${v ? 1 : 0.22}"></i>`).join('')}</div></div>
    <div class="walkActions">${day === localDay() && !demo ? button('walk', autoSteps ? 'Turn off' : 'Enable auto', autoSteps ? 'Pause' : 'Play', 'primary') : ''}${button('steps', 'Set total', 'Plus', 'secondary')}</div>
    <small>${walking ? 'Auto on · Motion estimates while FitForge is visible.' : demo ? 'Sample journal' : day === localDay() ? 'Enable once to estimate steps while FitForge is visible.' : 'Daily total · ' + dateText(day)}</small></section>`;
}
function stopWalk() {
  motionRequest++;
  if (!walking) return;
  window.removeEventListener('devicemotion', walking.handle);
  clearTimeout(walking.timer);
  walking = null;
  if (page === 'dashboard') render();
}
async function startWalk(resuming = false) {
  const request = ++motionRequest,
    motion = window.DeviceMotionEvent;
  const unavailable = () => {
    rememberSteps(false);
    if (page === 'dashboard') render();
    notice('No motion data. Tap Enable auto to allow access or use Set total.');
  };
  if (!motion || demo || day !== localDay()) return unavailable();
  try {
    if (!resuming && motion.requestPermission) {
      const permission = await motion.requestPermission();
      if (request !== motionRequest) return;
      if (permission !== 'granted') return unavailable();
    }
  } catch {
    return unavailable();
  }
  if (request !== motionRequest || document.hidden || day !== localDay() || demo || conflict) return;
  if (!resuming) rememberSteps(true);
  let baseline,
    previousSample = -Infinity,
    armed = false,
    pendingPeak = false,
    last = -Infinity;
  function handle(e) {
    if (day !== localDay() || demo || conflict || document.hidden) return stopWalk();
    const v = e.accelerationIncludingGravity;
    if (!v || ![v.x, v.y, v.z].every(Number.isFinite)) return;
    clearTimeout(walking.timer);
    const g = Math.hypot(v.x, v.y, v.z);
    // Reject drop/impact spikes and reset the baseline after gaps in sensor data.
    if (g < 4 || g > 22 || e.timeStamp - previousSample > 1400) {
      last = -Infinity;
      pendingPeak = false;
      baseline = undefined;
      armed = false;
    }
    previousSample = e.timeStamp;
    if (g < 4 || g > 22) return;
    baseline = baseline === undefined ? g : baseline * 0.92 + g * 0.08;
    const delta = g - baseline;
    if (delta < 0.45) armed = true;
    if (!armed || delta < 1.65) return;
    armed = false;
    if (e.timeStamp - last < 300) return;
    // Wait for a second plausible stride before crediting the first.
    if (e.timeStamp - last > 1250) {
      pendingPeak = true;
      last = e.timeStamp;
      return;
    }
    const increment = pendingPeak ? 2 : 1;
    pendingPeak = false;
    last = e.timeStamp;
    const d = getDay(),
      steps = (d.steps || 0) + increment;
    if (steps > 200000) return stopWalk();
    db.days[day] = { ...d, steps };
    persist();
    const count = $('#stepCount');
    const marker = $('.dayStrip [aria-pressed=true]');
    if (marker) marker.classList.add('recorded');
    if (count) {
      count.textContent = fmt(steps);
      const bars = $('.walkBars');
      if (bars) {
        const values = Array.from({ length: 7 }, (_, i) => getDay(offset(day, i - 6)).steps || 0);
        const max = Math.max(1, ...values);
        bars.setAttribute('aria-label', 'Steps over seven days, oldest first: ' + values.join(', '));
        Array.from(bars.children).forEach((bar, i) => {
          bar.style.height = Math.max(5, (100 * values[i]) / max) + '%';
          bar.style.opacity = values[i] ? 1 : 0.22;
          bar.title = offset(day, i - 6) + ' · ' + values[i];
        });
      }
    }
  }
  walking = {
    handle,
    timer: setTimeout(() => {
      stopWalk();
      unavailable();
    }, 6000),
  };
  window.addEventListener('devicemotion', handle);
  if (page === 'dashboard') render();
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopWalk();
  else resumeSteps();
});
window.addEventListener('pageshow', resumeSteps);
dialog.addEventListener('close', resumeSteps);
window.addEventListener('storage', (e) => {
  if (e.key === autoKey && e.newValue !== 'on') {
    autoSteps = false;
    stopWalk();
  }
});
window.addEventListener('pagehide', stopWalk);
function stats() {
  const p = db.profile,
    d = getDay(),
    [cal, ...mac] = totals(d.meals),
    balance = p.kcal - cal;
  return `<div class="stats">
 <section class="card calorie">${heading('Calories', 'Flame')}
<span class="cap">${completion(cal, p.kcal)}</span> <div class="calbody"><div class="ring">
 <svg viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="arc" x1="0%" y1="0%" x2="100%" y2="100%"><stop stop-color="#8453fc"/><stop offset="1" stop-color="#c29bff"/></linearGradient></defs>
 <circle cx="60" cy="60" r="54" stroke="var(--track)"/><circle cx="60" cy="60" r="54" stroke="url(#arc)" stroke-linecap="round" pathLength="100" stroke-dasharray="${pct(cal, p.kcal)} 100" transform="rotate(-90 60 60)" opacity="${cal ? 1 : 0}"/></svg>
 <div><strong>${fmt(cal)}</strong><small>kcal eaten</small></div></div>
 <div class="calnums"><div><small>Goal</small><b>${fmt(p.kcal)} <em>kcal</em></b></div><div><small>${balance < 0 ? 'Over goal' : 'Remaining'}</small><b>${fmt(Math.abs(balance))} <em>kcal</em></b></div></div></div></section>
 <section class="card macros">${heading('Macros', 'PieChart')}<div class="bars">${['Protein', 'Carbs', 'Fat']
   .map((name, i) => {
     const goal = [p.protein, p.carbs, p.fat][i];
     return `<div class="macro"><div class="row"><span>${name}</span><b title="${completion(mac[i], goal)}">${dec(mac[i])} <em>/ ${goal} g</em></b></div><div class="track"><div style="width:${pct(mac[i], goal)}%"></div></div></div>`;
   })
   .join('')}</div></section>
 <section class="card water"><div class="row">${heading('Water intake', 'Droplets')}${tool('water', 'Edit water intake', 'Ellipsis')}</div>
 <div class="litres">${litres(d.water)} <span>/ ${litres(p.water)} L</span></div>
 <div class="waterbtns">${tool('less', 'Remove 250 ml', 'Minus')}${button('more', '250 ml', 'Plus', 'addWater')}</div>
 <div class="waterMeter" aria-label="Water goal ${completion(d.water, p.water)}">${Array.from({ length: 10 }, (_, i) => `<i style="--fill:${Math.max(0, Math.min(100, (d.water * 1000) / p.water - i * 100))}%"></i>`).join('')}<small>${completion(d.water, p.water)}</small></div><svg class="waves" style="--level:${pct(d.water, p.water) / 100}"  viewBox="0 0 360 70" preserveAspectRatio="none" aria-hidden="true">
 <defs><linearGradient x1="0" x2="0" y1="0" y2="1" id="aqua"><stop stop-color="#46acff" stop-opacity=".65"/><stop offset="1" stop-color="#2675ff" stop-opacity=".21"/></linearGradient></defs>
 <path d="M0 17 Q55 0 145 29 T300 26 T390 19 V80H0Z" fill="#438bff" opacity=".3"/>
 <path d="M0 33 C118 67 153 -18 278 15 Q329 30 360 20 V80H0Z" fill="url(#aqua)" stroke="#54baff" stroke-width="1.2"/>
 <path d="M0 47 Q48 12 148 36 T360 32 V85H0Z" fill="#328bff" opacity=".27"/></svg></section>
 </div>`;
}
function photo(f) {
  const n = f[7];
  return typeof n === 'number'
    ? `<i class="photo" style="background-position:${(n % 3) * 50}% ${Math.floor(n / 3) * 50}%"></i>`
    : `<i class="photo alt">${icon(n || 'Utensils', 23)}</i>`;
}
function mealRows(compact = false) {
  const meals = getDay().meals;
  if (!meals.length)
    return `<div class="empty">No meals logged for this day.${button('food', 'Log a meal', 'Plus', 'secondary')}</div>`;
  return meals
    .map(([id, q, g, custom], i) => {
      const f = custom || foods[id];
      return `<button class="meal" data-action="edit:${i}">${photo(f)}<span><b>${esc(f[0])}</b><small>${groups[g]} · ${quantityText(id, q, f)}${compact ? '' : ' · ' + dec(q * f[3]) + ' g protein'}</small></span><strong>${fmt(f[2] * q)} <em>kcal</em></strong>${icon('ChevronRight', 16)}</button>`;
    })
    .reverse()
    .slice(0, compact ? 3 : undefined)
    .join('');
}
function mealsCard(compact) {
  return `<section class="card log"><div class="row">${heading(compact ? 'Recent meals' : 'Food journal', 'Utensils')}${compact ? '<a class="text" href="#nutrition">View all</a>' : button('food', 'Add food', 'Plus', 'text')}</div>${mealRows(compact)}</section>`;
}
function week(n = range) {
  return Array.from({ length: n }, (_, i) => offset(day, i - n + 1));
}
function chart() {
  const dates = week(),
    points = dates.map((d) => getDay(d).weight).filter(Boolean);
  const tail = points.at(-1),
    delta = dec(tail - points[0]);
  let body =
    '<div class="empty">No weight entries in this period.' +
    button('weight', 'Log weight', 'Plus', 'secondary') +
    '</div>';
  if (tail) {
    const step = Math.max(0.2, Math.ceil(((Math.max(...points) - Math.min(...points)) * 10) / 3) / 10);
    const bottom = Math.floor((Math.min(...points) - step * 0.35) * 10) / 10;
    const x = (i) => 2 + (96 * i) / (range - 1),
      y = (n) => 100 - (100 * (n - bottom)) / (step * 4);
    const pts = dates.flatMap((d, i) => (getDay(d).weight ? [[x(i), y(getDay(d).weight), d]] : []));
    const path = pts.map(([x, y], i) => (i ? 'L' : 'M') + x + ',' + y).join(' ');
    body = `<div class="latest">${tail} <span>kg</span>${points.length > 1 ? `<small>${delta > 0 ? '+' : ''}${delta} kg</small>` : ''}</div>
 <div class="plot span${range}">${[0, 1, 2, 3, 4].map((i) => `<div class="gridline" style="top:${i * 25}%"><small>${(bottom + (4 - i) * step).toFixed(1)}</small></div>`).join('')}
 <svg viewBox="0 0 100 100" preserveAspectRatio="none"><defs><linearGradient id="shade" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#9259ff" stop-opacity=".43"/><stop offset="1" stop-color="#8554ff" stop-opacity="0"/></linearGradient></defs>
 <path fill="url(#shade)" d="${path} L${pts.at(-1)[0]} 100 L${pts[0][0]} 100Z"/><path d="${path}" fill="none" stroke="var(--purple)" stroke-width="2.8" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>
 ${pts.map(([left, top, d]) => `<button class="point" data-action="weigh:${d}" aria-label="${dateText(d)} · ${getDay(d).weight} kg" style="top:${top}%;left:${left}%"><span>${getDay(d).weight} kg</span></button>`).join('')}
 ${dates.map((d, i) => (i % (range === 7 ? 1 : range === 30 ? 5 : 16) === 0 ? `<small style="left:${x(i)}%">${dateText(d, range === 7 ? { weekday: 'short' } : { month: 'numeric', day: 'numeric' })}</small>` : '')).join('')}</div>`;
  }
  return `<section class="card chart"><div class="row">${heading('Weight trend', 'Activity')}<select aria-label="Chart range" id="range"><option value="7">Last 7 days</option><option value="30" ${range === 30 ? 'selected' : ''}>Last 30 days</option><option value="90" ${range === 90 ? 'selected' : ''}>Last 90 days</option></select></div>${body}</section>`;
}
function routineList() {
  return routines
    .map(
      ([name, time, level, place], i) =>
        `<button class="meal" data-action="details:${i}"><i class="photo alt">${icon(place === 'Gym' ? 'Dumbbell' : 'Activity')}</i><span><b>${name}</b><small>${place} · ${time} min · ${level}</small></span>${icon(getDay().routine === i ? 'CircleCheck' : 'ChevronRight')}</button>`,
    )
    .join('');
}
function progress() {
  const days = week().map((d) => getDay(d)),
    logged = days.filter((d) => d.meals.length),
    sum = totals(logged.flatMap((d) => d.meals));
  return `<div class="split">${chart()}<section class="card">${heading('Last ' + range + ' days', 'CalendarDays')}<div class="summary">
 ${[
   ['Steps', fmt(days.reduce((n, d) => n + (d.steps || 0), 0))],
   ['Workouts completed', days.filter((d) => d.finished).length],
   ['Days with meals', logged.length],
   ['Average calories¹', logged.length ? fmt(sum[0] / logged.length) + ' kcal' : '–'],
   ['Average protein¹', logged.length ? dec(sum[1] / logged.length) + ' g' : '–'],
 ]
   .map(([a, b]) => `<div class="row">${a}<b>${b}</b></div>`)
   .join('')}</div><small>¹ Based on days with food entries.</small></section></div>${review()}
 <section class="card">${heading('Daily history', 'History')}${
   week()
     .reverse()
     .filter((d) => db.days[d])
     .map((d) => {
       const a = getDay(d);
       return `<button class="meal" data-action="day:${d}"><span><b>${dateText(d)}</b><small>${a.finished ? routineFor(a)[0] + ' · ' + clock(a.duration) + ' · ' : ''}${fmt(totals(a.meals)[0])} kcal · ${litres(a.water)} L · ${fmt(a.steps || 0)} steps</small></span>${a.weight ? a.weight + ' kg' : ''}${icon('ChevronRight')}</button>`;
     })
     .join('') || '<p>No entries yet.</p>'
 }</section>`;
}
function planner() {
  const p = db.profile,
    remaining = Math.max(0, p.protein - totals(getDay().meals)[1]);
  suggestions = combinations(p, remaining, exclude).slice(0, 5);
  return `<div class="split"><section class="card">${heading('Protein on a budget', 'Wallet')}<p>Choose a snack to complement home meals. Edit prices and availability below. Prices are estimates.</p>
 <form id="budget" class="stack">${presets('budget')}${field('budget', 'Extra budget (₹)', p.budget, 0, 5000)}
 ${select('diet', 'Food preference', ['All foods', 'Vegetarian', 'Vegetarian + eggs'], p.diet)}
 <details><summary>Ingredients & local prices</summary><p>Uncheck unavailable foods. Enter ₹0 for ingredients you have at home.</p><input type="search" name="pantry" placeholder="Find an ingredient" aria-label="Filter ingredients"><div class="chips">${button('allPantry', 'Select visible', '', 'text')}${button('nonePantry', 'Uncheck visible', '', 'text')}</div><div class="priceScroll">
 ${foods.map((f, i) => `<div class="price"><label><input type="checkbox" name="use${i}" ${exclude.includes(i) ? '' : 'checked'}><span>${f[0]}<small>${f[1]}</small></span></label><input aria-label="${f[0]} price" type="number" value="${p.prices[i]}" name="rs${i}" min="0" max="5000" required></div>`).join('')}</div></details>
 ${submit('Find combinations')}</form></section>
 <section class="card">${heading('Options up to ₹' + p.budget, 'Sparkles')}<p>${remaining ? dec(remaining) + ' g of protein left in your goal.' : 'Protein goal reached.'} Choose one option. Combinations use up to two foods.</p>
 ${suggestions.map(({ ids, p, kcal, cost }, i) => `<button class="meal" data-action="combo:${i}">${photo(foods[ids[0]])}<span><b>${ids[0] === ids[1] ? '2 × ' + foods[ids[0]][0] : ids.map((j) => foods[j][0]).join(' + ')}</b><small>${dec(p)} g protein · ${fmt(kcal)} kcal</small></span>₹${cost}${icon('ChevronRight', 17)}</button>`).join('') || '<p>No matching servings. Adjust your prices or budget.</p>'}</section></div>`;
}
function coach() {
  return `<section class="card coach">${heading('Forge Coach', 'Sparkles')}<p>Rule-based answers from your journal for ${dateText(day)}. Try asking about protein, calories, water, budget or training.</p>
 <div class="chat">${historyChat.map(([q, a]) => `<div class="ask">${esc(q)}</div><div class="reply">${esc(a)}</div>`).join('')}</div>
 <div class="chips">${['Protein left?', 'Budget snack', 'Next workout', 'Water left?'].map((s, i) => button('ask:' + i, s, '', 'secondary')).join('')}</div>
 <form id="question"><input aria-label="Ask Forge Coach" name="q" maxlength="250" required placeholder="Ask about your day…"><button class="primary" aria-label="Send">${icon('Send')}</button></form></section>`;
}
function answer(q) {
  const d = getDay(),
    p = db.profile,
    [k, g] = totals(d.meals);
  const diff = p.protein - g,
    option = combinations(p, Math.max(0, diff), exclude)[0];
  let a =
    'I can check your logged protein, calories, water, workout or snack budget. Which one would you like?';
  if (/steps?|walking/i.test(q)) a = fmt(d.steps || 0) + ' steps logged for ' + dateText(day) + '.';
  else if (/budget|cheap|snack|afford|rupee|₹/i.test(q))
    a = option
      ? `For about ₹${option.cost}, try ${option.ids.map((i) => foods[i][0] + ' (' + foods[i][1] + ')').join(' and ')}. That adds about ${dec(option.p)} g protein. Adjust prices in Meal Planner.`
      : 'No items match your budget. Review ingredient prices in Meal Planner.';
  else if (/protein|macro/i.test(q))
    a = `You logged ${dec(g)} g of protein. ${diff > 0 ? dec(diff) + ' g left to your goal. Check Meal Planner for options.' : 'You reached your ' + p.protein + ' g goal.'}`;
  else if (/calor|energy|kcal/i.test(q))
    a = `${fmt(k)} kcal logged against ${fmt(p.kcal)} kcal. That’s ${fmt(Math.abs(p.kcal - k))} kcal ${k > p.kcal ? 'over' : 'under'} your goal.`;
  else if (/drink|water|hydra/i.test(q))
    a = `${d.water} ml logged out of ${p.water} ml. ${d.water >= p.water ? 'You reached your goal.' : p.water - d.water + ' ml remaining.'}`;
  else if (/workout|train|gym|exercise/i.test(q))
    a = `${routineFor(d)[0]} is ${d.finished ? 'complete.' : 'on your plan. Open Workouts to ' + (d.run ? 'resume.' : 'begin or choose another routine.')}`;
  historyChat.push([q, a]);
  render();
  $('#question input').focus();
  $('.chat').scrollTop = $('.chat').scrollHeight;
}
const panels = {
  workout: 'Workout',
  steps: 'Steps',
  nutrition: 'Nutrition & water',
  meals: 'Recent meals',
  weight: 'Weight trend',
};
function homeScreen() {
  const p = db.profile;
  const order = p.layout || Object.keys(panels);
  const parts = {
    workout: hero,
    steps: walkingCard,
    nutrition: stats,
    meals: () => mealsCard(true),
    weight: chart,
  };
  const today = localDay();
  const end = day < offset(today, -6) || day > today ? day : today;
  const weekButtons = Array.from({ length: 7 }, (_, i) => {
    const k = offset(end, i - 6),
      d = getDay(k);
    const logged = d.meals.length || d.steps || d.water || d.weight || d.finished;
    return `<button type="button" data-action="day:${k}" aria-label="${dateText(k)}${logged ? ', activity logged' : ''}" aria-pressed="${k === day}" class="${logged ? 'recorded' : ''}"><span>${dateText(k, { weekday: 'short' })}</span><b>${Number(k.slice(-2))}</b></button>`;
  }).join('');
  const setup =
    !demo && !p.setup && p.name === 'You' && day === today
      ? `<section class="card setup"><div>${heading('Make it yours', 'UserRound')}<small>Choose your goal, food preferences and daily targets.</small></div>
    <div>${button('profile', 'Set up profile', '', 'primary')}${button('skipSetup', 'Skip', '', 'text')}</div></section>`
      : '';
  let cards = '';
  for (let i = 0; i < order.length; i++) {
    const key = order[i];
    if (['meals', 'weight'].includes(key) && ['meals', 'weight'].includes(order[i + 1])) {
      cards += '<div class="split">' + parts[key]() + parts[order[++i]]() + '</div>';
    } else cards += parts[key]();
  }
  return (
    `<div class="dayStrip" role="group" aria-label="Journal dates">${weekButtons}</div>` +
    setup +
    cards +
    `<div class="homeTools">${button('layout', 'Customize dashboard', 'SlidersHorizontal', 'secondary')}</div>`
  );
}
function layoutDialog() {
  const order = db.profile.layout || Object.keys(panels);
  const all = [...order, ...Object.keys(panels).filter((k) => !order.includes(k))];
  modal(
    'Customize dashboard',
    `<form class="stack" id="layoutForm">
    <small>Choose which cards to show and move your favorites up. Hidden cards keep their entries. Hiding Steps turns off automatic counting.</small>
    ${all
      .map(
        (
          key,
        ) => `<div class="arrange"><label><input type="checkbox" name="widget" value="${key}" ${order.includes(key) ? 'checked' : ''}>${panels[key]}</label>
      ${tool('earlier', 'Move ' + panels[key] + ' up', 'ChevronDown')}${tool('later', 'Move ' + panels[key] + ' down', 'ChevronDown')}</div>`,
      )
      .join('')}
    <small id="layoutError" role="alert"></small>${submit('Save dashboard')}</form>`,
  );
  refreshArrows();
}
function refreshArrows() {
  const rows = document.querySelectorAll('#layoutForm .arrange');
  rows.forEach((row, i) => {
    const [up, down] = row.querySelectorAll('button');
    up.dataset.action = 'earlier:' + i;
    down.dataset.action = 'later:' + i;
    up.disabled = i === 0;
    down.disabled = i === rows.length - 1;
  });
}

function render() {
  const p = db.profile,
    h = new Date().getHours(),
    today = day === localDay();
  const title =
    page === 'dashboard'
      ? today
        ? `Good ${h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'}${p.name === 'You' ? '' : ', ' + esc(p.name.split(' ')[0])} <span class="wave">👋</span>`
        : 'Daily overview'
      : views[page][0];
  sidebar();
  const body = {
    dashboard: homeScreen,
    nutrition: () =>
      stats() +
      mealsCard(false) +
      '<div class="row wrap"><p>Food values are estimates. Use custom food for your exact recipe or label.</p>' +
      button('profile', 'Edit targets', 'SlidersHorizontal', 'text') +
      '</div>',
    workouts,
    progress,
    planner: () =>
      '<div class="chips modes">' +
      button('snacks', 'Extra snacks', 'Apple', fullDay ? 'secondary' : 'primary') +
      button('fullDay', 'Full day', 'CalendarDays', fullDay ? 'primary' : 'secondary') +
      '</div>' +
      (fullDay ? dayPlanner() : planner()),
    coach,
  };
  $('#content').innerHTML =
    `<div class="top"><div><h1>${title}</h1><div class="context">${demo ? button('switchBook', 'Sample data · Switch to my journal', '', 'text') : dateText(day, { weekday: 'long', month: 'long', day: 'numeric' })}</div></div><div class="actions">${button('date', dateText(day, { month: 'short', day: 'numeric', year: 'numeric' }) + icon('ChevronDown', 15), 'CalendarDays', 'secondary date')}${button('log', 'Log entry', 'Plus')}</div></div>${!today ? '<div class="row past">Viewing ' + dateText(day) + button('today', 'Back to today', '', 'text') + '</div>' : ''}${db.legacyExamples ? '<div class="note">Your older journal may contain example entries. All entries were preserved. ' + button('hideLegacy', 'Dismiss', '', 'text') + '</div>' : ''}${removedFood?.book === db && removedFood.date === day && removedFood.after === getDay().meals ? '<div class="row note">Food removed' + button('undoFood','Undo','RotateCcw','secondary') + '</div>' : ''}${body[page]()}`;
  enhance();
}
function navigate() {
  if (dialog.open) dialog.close();
  page = Object.hasOwn(views, location.hash.slice(1)) ? location.hash.slice(1) : 'dashboard';
  resumeSteps();
  render();
  window.scrollTo(0, 0);
}
function goDate(d) {
  stopWalk();
  day = d;
  historyChat = [];
  dialog.close();
  resumeSteps();
  render();
  window.scrollTo(0, 0);
}
const searchLabels = foods.map((f, i) => (f[0] + ' ' + portions[i][0] + ' ' + f[1]).toLowerCase());
function foodList(query = '') {
  const category = $('#category').value;
  const term = query.trim().toLowerCase();
  const choices = foods
    .map((f, i) => [f, i])
    .filter(([f, i]) => {
      return (
        (category === 'All categories' || portions[i][0] === category) &&
        searchLabels[i].includes(term) &&
        allowed(f, db.profile.diet)
      );
    });
  $('#foodlist').innerHTML =
    choices
      .map(
        ([f, i]) =>
          `<button class="meal" data-action="add:${i}">${photo(f)}<span><b>${f[0]}</b><small>${f[1]} · ${f[3]} g protein</small></span>${f[2]} kcal ${icon('Plus', 17)}</button>`,
      )
      .join('') || '<p>No matching foods for this diet. Try a custom food.</p>';
}
function mealForm(entry, index = -1) {
  draftMeal = { entry, index, factor: 1 };
  const [id, quantity, group, custom] = entry,
    f = custom || foods[id];
  modal(
    index < 0 ? 'Log food' : 'Edit food',
    `<form class="stack" id="mealForm">
 ${custom ? `<label>Food name<input required name="food" pattern=".*\\S.*" value="${esc(f[0])}" maxlength="60"></label><div class="pair">${['Calories (kcal)', 'Protein (g)', 'Carbs (g)', 'Fat (g)'].map((s, i) => field('v' + i, s + ' per serving', f[2 + i], 0, 5000, 0.1)).join('')}</div>` : `<div class="meal">${photo(f)}<span><b>${f[0]}</b><small>${f[1]} · ${portions[id][3]}</small><small>1 serving ≈ ${portions[id][1]} ${portions[id][2] === -1 ? 'ml' : 'g'}</small></span></div>`}
 <div class="pair">${field('qty', custom ? 'Servings' : 'Quantity', quantity, 0.00001, 30, 'any')}${unitSelector(id)}${select('group', 'Meal', groups, groups[group])}</div>
 <div class="note" id="preview"></div>${submit(index < 0 ? 'Add to log' : 'Save changes')}${index < 0 ? '' : button('delete:' + index, 'Remove food', 'Trash2', 'danger')}</form>`,
  );
  preview();
}
function entryFromForm() {
  const o = Object.fromEntries(new FormData($('#mealForm'))),
    entry = [draftMeal.entry[0], +o.qty / draftMeal.factor, groups.indexOf(o.group)];
  if (o.food !== undefined) entry.push([o.food.trim(), '1 serving', +o.v0, +o.v1, +o.v2, +o.v3]);
  return entry;
}
function preview() {
  const [k, p, c, f] = facts(entryFromForm());
  $('#preview').textContent = `${fmt(k)} kcal · ${dec(p)} g protein · ${dec(c)} g carbs · ${dec(f)} g fat`;
}
function profileForm() {
  const p = db.profile;
  modal(
    p.setup || demo || p.name !== 'You' ? 'Profile & targets' : 'Set up your journal',
    `<form class="stack" id="profileForm"><label>Name<input required maxlength="32" name="name" pattern=".*\\S.*" placeholder="Your name" value="${esc(p.name === 'You' && !p.setup ? '' : p.name)}"></label>
 ${!demo && !p.setup && !getDay(localDay()).weight ? field('firstWeight', 'Weight today in kg (optional)', '', 1, 500, 0.1, false) : ''}
 <div class="pair">${field('age', 'Age (optional)', p.age, 1, 120, 1, false)}${field('height', 'Height in cm (optional)', p.height, 60, 260, 0.1, false)}
 ${select('goal', 'Goal', ['Build muscle', 'Maintain weight', 'Improve fitness', 'Lose fat'], p.goal)}
 ${select('activity', 'Activity', ['Light', 'Moderate', 'Active', 'Very active'], p.activity)}</div>
 ${select('diet', 'Food preference', ['All foods', 'Vegetarian', 'Vegetarian + eggs'], p.diet)}
 <h3>Daily targets</h3><small>Set your own goals. The initial numbers are examples, not personalized advice.</small>
 <div class="pair">${field('kcal', 'Calories (kcal)', p.kcal, 1, 20000)}${field('water', 'Water (ml)', p.water, 1, 15000)}${field('protein', 'Protein (g)', p.protein, 1, 1000)}${field('carbs', 'Carbs (g)', p.carbs, 1, 2000)}${field('fat', 'Fat (g)', p.fat, 1, 1000)}${field('budget', 'Extra budget (₹)', p.budget, 0, 5000)}</div>
 <div class="note" id="macroCheck"></div>${button('calculate', 'Calculate kcal from macros', 'RefreshCw', 'text')}${submit('Save profile')}</form>`,
  );
  showMacroCheck();
}
function confirmAction(title, body, action, label) {
  modal(
    title,
    `<div class="stack"><p>${body}</p>${button(action, label)}${button('close', 'Cancel', '', 'secondary')}</div>`,
  );
}
function act(action) {
  const [a, arg] = action.split(':'),
    i = +arg,
    d = getDay(),
    p = db.profile;
  switch (a) {
    case 'layout':
      layoutDialog();
      break;
    case 'earlier':
    case 'later': {
      const row = document.querySelectorAll('#layoutForm .arrange')[i];
      if (a === 'earlier' && row.previousElementSibling?.matches('.arrange'))
        row.previousElementSibling.before(row);
      if (a === 'later' && row.nextElementSibling?.matches('.arrange')) row.nextElementSibling.after(row);
      refreshArrows();
      break;
    }
    case 'skipSetup':
      db.profile.setup = true;
      persist();
      render();
      break;
    case 'buildRoutine':
      editRoutine();
      break;
    case 'copyRoutine':
      editRoutine(true);
      break;
    case 'addMove':
      appendMove([0, 3, 10]);
      break;
    case 'removeMove':
      document.querySelectorAll('.moveRow')[i].remove();
      numberMoves();
      break;
    case 'close':
      dialog.close();
      break;
    case 'theme':
      switchTheme();
      break;
    case 'settings':
      settings();
      break;
    case 'install':
      modal(
        'Use on your phone',
        '<p>Open the private HTTPS app link in your phone browser. In Safari, tap Share and then Add to Home Screen. On Android, use the browser menu and choose Install app or Add to Home screen if available.</p><p>A shortcut may have its own storage. Start your log in the version you plan to use. The desktop Flask address works only on the computer running it.</p>',
      );
      break;
    case 'download':
      exportFile(db, demo ? 'fitforge-example' : 'fitforge');
      if (!demo) {
        try { localStorage.setItem('fit-export-date', localDay()); } catch {}
        if ($('#exportDate')) $('#exportDate').textContent = exportStatus();
      }
      break;
    case 'fresh':
      if (demo)
        confirmAction(
          'Reset the example?',
          'Only this tab’s sample entries will be replaced. Your personal journal stays separate.',
          'newSample',
          'Reset example',
        );
      else
        modal(
          'Clear personal entries?',
          `<form id="erase" class="stack"><p>Clear all daily records while keeping your profile and targets. Download a backup first.</p>${button('download', 'Download backup', 'Download', 'secondary')}<label>Type CLEAR to confirm<input required name="confirm" pattern="CLEAR" autocomplete="off"></label>${submit('Clear personal entries')}</form>`,
        );
      break;
    case 'date':
      modal(
        'Choose date',
        `<form id="dateForm" class="stack"><label>Journal date<input type="date" name="date" required min="2000-01-01" max="${localDay()}" value="${day}"></label>${submit('View day')}${button('today', 'Today', '', 'text')}</form>`,
      );
      break;
    case 'today':
      goDate(localDay());
      break;
    case 'day':
      goDate(arg);
      location.hash = 'dashboard';
      break;
    case 'profile':
      profileForm();
      break;
    case 'calculate': {
      const form = $('#profileForm').elements;
      form.kcal.value = 4 * (+form.protein.value + +form.carbs.value) + 9 * form.fat.value;
      form.kcal.setCustomValidity('');
      showMacroCheck();
      form.kcal.focus();
      break;
    }
    case 'log':
      modal(
        'Log entry',
        `<div class="stack"><small>${dateText(day)}</small>${[
          ['food', 'Food', 'Utensils'],
          ['steps', 'Steps', 'Activity'],
          ['water', 'Water', 'Droplets'],
          ['weight', 'Weight', 'Scale'],
          ['choose', 'Workout', 'Dumbbell'],
        ]
          .map((args) => button(...args, 'secondary'))
          .join('')}</div>`,
      );
      break;
    case 'more':
    case 'less':
      update({ water: Math.max(0, Math.min(20000, d.water + (a === 'more' ? 250 : -250))) });
      break;
    case 'walk':
      if (autoSteps) {
        rememberSteps(false);
        stopWalk();
        render();
      } else startWalk();
      break;
    case 'steps':
      stopWalk();
      modal(
        'Daily steps',
        `<form class="stack" id="stepsForm">${field('steps', 'Total steps · ' + dateText(day), d.steps || 0, 0, 200000)}<small>Enter your total from Health or another tracker. This replaces the count for this date.</small>${submit('Save total')}</form>`,
      );
      break;
    case 'water':
      modal(
        'Water intake',
        `<form class="stack" id="waterForm">${field('water', 'Water total (ml) · ' + dateText(day), d.water, 0, 20000)}${submit('Save total')}</form>`,
      );
      break;
    case 'weigh':
      goDate(arg);
      act('weight');
      break;
    case 'weight':
      modal(
        'Log weight',
        `<form id="weightForm" class="stack">${field('weight', 'Weight in kg · ' + dateText(day), d.weight || '', 1, 500, 0.1)}${submit('Save weight')}${d.weight ? button('removeWeight', 'Remove entry', 'Trash2', 'danger') : ''}</form>`,
      );
      break;
    case 'removeWeight':
      confirmAction(
        'Remove weight?',
        'Remove this measurement for ' + dateText(day) + '?',
        'removeConfirmed',
        'Remove',
      );
      break;
    case 'removeConfirmed':
      update({ weight: null });
      dialog.close();
      break;
    case 'food':
      modal(
        'Log food',
        `<div class="row"><input type="search" id="search" placeholder="Search foods…" aria-label="Search foods" autofocus>${button('custom', 'Custom', 'Plus', 'text')}</div><select id="category" aria-label="Food category"><option>All categories</option>${[
          ...new Set(portions.map((x) => x[0])),
        ]
          .sort()
          .map((s) => `<option>${s}</option>`)
          .join('')}</select><small>${p.diet} · Estimated per serving</small><div id="foodlist"></div>`,
      );
      foodList();
      break;
    case 'add':
      mealForm([i, 1, 0]);
      break;
    case 'custom':
      mealForm([-1, 1, 0, ['', '1 serving', '', '', '', '']]);
      break;
    case 'edit':
      mealForm(d.meals[i], i);
      break;
    case 'delete':
      confirmAction(
        'Remove food?',
        'Remove this entry from ' + dateText(day) + '?',
        'deleteConfirmed:' + i,
        'Remove',
      );
      break;
    case 'undoFood':
      if (removedFood?.book === db && removedFood.date === day && removedFood.after === d.meals) {
        const meals = [...d.meals];
        meals.splice(removedFood.index, 0, removedFood.entry);
        removedFood = null;
        update({ meals }, 'Food restored');
      }
      break;
    case 'deleteConfirmed':
      removedFood = { book:db, date:day, index:i, entry:d.meals[i], after:d.meals.filter((_,j)=>j!==i) };
      update({ meals: removedFood.after }, 'Food removed');
      dialog.close();
      break;
    case 'snacks':
    case 'fullDay':
      fullDay = a === 'fullDay';
      planIndex = 0;
      render();
      break;
    case 'nextPlan':
      planIndex++;
      render();
      break;
    case 'planMeal':
      confirmAction(
        'Log ' + groups[i].toLowerCase() + '?',
        'Add these foods to ' + dateText(day) + '? Existing meals will stay in your log.',
        'confirmMeal:' + i,
        'Add to log',
      );
      break;
    case 'confirmMeal':
      update({ meals: [...d.meals, ...activePlan.parts[i].rows] }, 'Meal added');
      dialog.close();
      break;
    case 'combo': {
      const s = suggestions[i];
      modal(
        'Log combination',
        `<form id="comboForm" class="stack"><input type="hidden" name="index" value="${i}">${s.ids.map((id) => `<div class="meal">${photo(foods[id])}<span>${foods[id][0]}<small>${foods[id][1]}</small></span>₹${p.prices[id]}</div>`).join('')}<small>Estimated ₹${s.cost} · ${fmt(s.kcal)} kcal · ${dec(s.p)} g protein</small>${select('group', 'Meal', groups, 'Snack')}${submit('Add to food log')}</form>`,
      );
      break;
    }
    case 'choose':
      modal('Select workout', routineList());
      break;
    case 'routine':
      if (i === d.routine && !d.plan) {
        session();
        break;
      }
      if (d.run || d.finished)
        confirmAction(
          'Replace workout?',
          'You can track one session per day. This will clear the previous workout for this date.',
          'replace:' + i,
          'Replace workout',
        );
      else act('replace:' + i);
      break;
    case 'replace':
      update(
        { routine: i, plan: null, run: null, finished: false, duration: null, completedSets: null },
        'Workout selected',
      );
      dialog.close();
      if (page !== 'workouts') location.hash = 'workouts';
      break;
    case 'session':
      session();
      break;
    case 'discard':
      confirmAction(
        'Discard workout?',
        'The timer and completed sets will be cleared.',
        'restart',
        'Discard',
      );
      break;
    case 'restart':
      update({ finished: false, run: null, duration: null, completedSets: null });
      dialog.close();
      break;
    default:
      extraAction(a, arg);
      break;
    case 'ask':
      answer(document.querySelectorAll('.chips button')[i].textContent.trim());
      break;
  }
}
document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]');
  if (btn) {
    e.preventDefault();
    if (btn.disabled || !btn.isConnected || (btn.closest('dialog') && !dialog.open)) return;
    const action = btn.dataset.action;
    if (action.startsWith('confirmMeal:') || action === 'finish') {
      btn.disabled = true;
    }
    act(action);
  }
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!e.target.isConnected || (e.target.closest('dialog') && !dialog.open)) return;
  if (lastPost === e.target) return;
  lastPost = e.target;
  queueMicrotask(() => {
    lastPost = null;
  });
  const o = Object.fromEntries(new FormData(e.target)),
    d = getDay();
  switch (e.target.id) {
    case 'routineForm': {
      if (d.run || d.finished) return;
      const plan = [...e.target.querySelectorAll('.moveRow')].map((row) => [
        row.querySelector('select').selectedIndex,
        ...Array.from(row.querySelectorAll('input'), (x) => +x.value),
      ]);
      update({ plan }, 'Workout saved');
      break;
    }
    case 'layoutForm': {
      const chosen = new FormData(e.target).getAll('widget');
      if (!chosen.length) {
        $('#layoutError').textContent = 'Choose at least one card.';
        return;
      }
      if (!chosen.includes('steps') && autoSteps && !demo) {
        rememberSteps(false);
        stopWalk();
      }
      db.profile.layout = chosen;
      persist('Dashboard updated');
      render();
      break;
    }
    case 'erase':
      if (o.confirm === 'CLEAR' && readyToChange()) loadBook({ ...db, days: {}, legacyExamples: false });
      return;
    case 'dateForm':
      goDate(o.date);
      return;
    case 'question':
      if (o.q.trim()) answer(o.q.trim());
      return;
    case 'profileForm':
      if (!o.name.trim()) {
        e.target.elements.name.focus();
        return;
      }
      if (showMacroCheck() !== +o.kcal) {
        const f = e.target.elements.kcal;
        f.setCustomValidity('Match your daily macros or use Calculate kcal from macros.');
        f.reportValidity();
        return;
      }
      if (o.firstWeight && !getDay(localDay()).weight)
        db.days[localDay()] = { ...getDay(localDay()), weight: +o.firstWeight };
      delete o.firstWeight;
      o.setup = true;
      o.name = o.name.trim();
      for (const k of ['age', 'height', 'kcal', 'protein', 'carbs', 'fat', 'water', 'budget'])
        if (o[k] !== '') o[k] = Number(o[k]);
      db.profile = { ...db.profile, ...o };
      persist('Profile saved');
      render();
      break;
    case 'dayBudget':
      db.dayLimit = +o.dayLimit;
      db.profile.diet = o.diet;
      planIndex = 0;
      persist('Meal plan updated');
      render();
      if (innerWidth <= 925) document.querySelectorAll('.split .card')[1].scrollIntoView();
      return;
    case 'budget':
      db.profile.budget = +o.budget;
      db.profile.diet = o.diet;
      exclude = [];
      db.profile.prices = foods.map((_, i) => {
        if (!o['use' + i]) exclude.push(i);
        return +o['rs' + i];
      });
      db.exclude = exclude;
      persist('Combinations updated');
      render();
      if (innerWidth <= 925)
        document.querySelectorAll('.split .card')[1].scrollIntoView({ behavior: 'smooth' });
      return;
    case 'weightForm':
      update({ weight: +o.weight }, 'Weight saved');
      break;
    case 'stepsForm':
      if (!Number.isInteger(+o.steps) || +o.steps < 0 || +o.steps > 200000) return;
      update({ steps: +o.steps }, 'Steps saved');
      break;
    case 'waterForm':
      update({ water: +o.water }, 'Water saved');
      break;
    case 'mealForm': {
      const entry = entryFromForm(),
        meals = [...d.meals];
      if (entry[3] && !entry[3][0]) return;
      if (draftMeal.index < 0) meals.push(entry);
      else meals[draftMeal.index] = entry;
      update({ meals }, 'Meal saved');
      break;
    }
    case 'comboForm':
      update(
        { meals: [...d.meals, ...suggestions[o.index].ids.map((i) => [i, 1, groups.indexOf(o.group)])] },
        'Food added',
      );
      break;
  }
  dialog.close();
});
document.addEventListener('input', (e) => {
  if (e.target.name === 'pantry') checkPrice();
  if (e.target.form?.id === 'profileForm') {
    e.target.form.elements.kcal.setCustomValidity('');
    showMacroCheck();
  }
  if (e.target.id === 'search') foodList(e.target.value);
  if (e.target.form?.id === 'mealForm' && e.target.name !== 'unit') preview();
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'range') {
    range = +e.target.value;
    render();
  }
  const el = e.target;
  if (el.id === 'backup') readBackup(el.files[0]);
  if (el.id === 'category') foodList($('#search').value);
  if (el.name === 'unit') pickUnit(el.form);
  if (el.name === 'place') {
    gymFilter = el.value;
    render();
  }
  if (el.name === 'level') {
    levelFilter = el.value;
    render();
  }
  if (el.dataset.set || el.dataset.reps) setChange(el);
});
dialog.addEventListener('close', () => {
  if (!dialog.open) clearInterval(sessionTimer);
});
init();
if (!backend && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
function dayPlanner() {
  const limit = db.dayLimit ?? 200;
  const plans = buildDay(db.profile, exclude, limit);
  activePlan = plans[planIndex % plans.length];
  return `<div class="split dayplan"><section class="card">${heading('Full day budget', 'Wallet')}
 <p>Build a sample day from four meals. The planner ranks combinations by how close they come to your calorie and protein targets.</p>
 <form id="dayBudget" class="stack">${presets('dayLimit')}${field('dayLimit', 'Total food budget (₹)', limit, 0, 20000)}
 ${select('diet', 'Food preference', ['All foods', 'Vegetarian', 'Vegetarian + eggs'], db.profile.diet)}
 ${submit('Build a day')}<small>Uses your snack planner prices and available foods. Prices and portions are estimates. Check allergens.</small></form>
 </section><section class="card">${
   activePlan
     ? `<div class="row">${heading('Sample day · ₹' + activePlan.cost, 'Utensils')}${plans.length > 1 ? button('nextPlan', 'Another', 'RefreshCw', 'text') : ''}</div><p>${fmt(activePlan.kcal)} / ${fmt(db.profile.kcal)} kcal · ${dec(activePlan.protein)} / ${db.profile.protein} g protein</p>
 ${activePlan.parts.map(({ rows, cost, nutrients }, idx) => `<div class="planned"><div class="row"><b>${groups[idx]} · ₹${cost}</b>${button('planMeal:' + idx, 'Log meal', 'Plus', 'text')}</div><p>${rows.map(([id, q]) => foods[id][0] + ' (' + (q > 1 ? q + ' × ' : '') + foods[id][1] + ')').join(' + ')}</p><small>${fmt(nutrients[0])} kcal · ${dec(nutrients[1])} g protein</small></div>`).join('')}`
     : heading('No match', 'Utensils') +
       '<p>No complete day fits the current budget, food preference and available ingredients. Adjust the limits or use the snack planner.</p>'
 }</section></div>`;
}
