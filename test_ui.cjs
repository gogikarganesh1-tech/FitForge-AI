const { JSDOM } = require('jsdom'),
  assert = require('node:assert/strict'),
  test = require('node:test'),
  fs = require('node:fs'),
  vm = require('node:vm');
const tick = () => new Promise((r) => setImmediate(r));
function create({ root = 'dist', fetch, initial, sampleMode = false } = {}) {
  const html = fs.readFileSync(root + '/index.html', 'utf8');
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'https://test.invalid/' });
  const w = dom.window;
  if (sampleMode) w.sessionStorage.setItem('fit-mode', 'demo');
  if (initial) w.localStorage.setItem('fitforge-v1', JSON.stringify(initial));
  if (fetch) {
    w.fetch = fetch;
    w.FITFORGE_SQLITE = true;
  }
  w.scrollTo = () => {};
  w.matchMedia = () => ({ matches: true });
  w.HTMLElement.prototype.scrollIntoView = () => {};
  w.HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  w.HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  const ev = (src) => vm.runInContext(src, dom.getInternalVMContext());
  for (const tag of w.document.scripts) {
    if (tag.hasAttribute('src')) ev(fs.readFileSync(root + '/' + tag.getAttribute('src'), 'utf8'));
  }
  const $ = (s) => w.document.querySelector(s);
  const fire = (el, name) => el.dispatchEvent(new w.Event(name, { bubbles: true, cancelable: true }));
  const act = (s) => ev('act(' + JSON.stringify(s) + ')');
  const input = (name, value, sel = 'dialog') => {
    const el = $(sel + ' [name="' + name + '"]');
    el.value = value;
    fire(el, 'input');
    fire(el, 'change');
  };
  const send = (name) => {
    const f = $('#' + name);
    assert.ok(f.checkValidity(), name);
    fire(f, 'submit');
  };
  return { dom, w, $, ev, fire, act, input, send };
}
module.exports = { create };
if (require.main === module) {
  const check = (name, fn, opts) =>
    test(name, async (t) => {
      const u = create({ sampleMode: true, ...opts });
      t.after(() => u.w.close());
      await tick();
      await fn(u);
    });
  check(
    'Fresh visits are empty and step totals survive restore',
    ({ ev, act, input, send, $ }) => {
      assert.equal(ev('demo'), false);
      assert.equal(ev('Object.keys(db.days).length'), 0);
      assert.equal($('#stepCount').textContent, '0');
      act('steps');
      input('steps', '1234');
      send('stepsForm');
      assert.equal(ev('decode(JSON.stringify(db)).days[day].steps'), 1234);
      assert.equal(ev('getDay(offset(day,-1)).steps'), 0);
      assert.throws(() => ev('decode(JSON.stringify({...db,days:{[day]:{...getDay(),steps:-1}}}))'));
    },
    { sampleMode: false },
  );
  check('Sample edits and resets stay outside the personal journal', async ({ ev, act, w }) => {
    act('more');
    await tick();
    assert.equal(w.localStorage.getItem('fitforge-v1'), null);
    act('switchBook');
    act('close');
    await tick();
    assert.equal(ev('getDay().water'), 0);
    act('more');
    await tick();
    act('switchBook');
    act('newSample');
    await tick();
    act('switchBook');
    assert.equal(ev('getDay().water'), 250);
  });
  check('Dashboard latest three foods in reverse order', ({ $ }) =>
    assert.deepEqual(
      [...$('.log').querySelectorAll('.meal b')].map((e) => e.textContent),
      ['Roasted peanuts', 'Boiled eggs', 'Grilled chicken & rice'],
    ),
  );
  check(
    'Search by category, convert to grams and prevent duplicate log',
    ({ $, ev, act, fire, input, send }) => {
      act('food');
      $('#category').value = 'Pulses';
      fire($('#category'), 'change');
      assert.ok($('#foodlist').textContent.includes('Soya chunks'));
      act('add:9');
      input('unit', '25');
      input('qty', '50');
      assert.match($('#preview').textContent, /26.6 g protein/);
      send('mealForm');
      fire($('#mealForm'), 'submit');
      assert.equal(ev('getDay().meals.length'), 5);
      assert.equal(ev('getDay().meals.at(-1)[1]'), 2);
    },
  );
  check('Units for pieces and ml, edit and delete', async ({ ev, act, input, send }) => {
    act('add:2');
    input('unit', 2);
    input('qty', 1);
    send('mealForm');
    assert.equal(ev('getDay().meals.at(-1)[1]'), 0.5);
    act('edit:4');
    input('qty', 2);
    send('mealForm');
    act('delete:4');
    act('deleteConfirmed:4');
    assert.equal(ev('getDay().meals.length'), 4);
    act('undoFood');
    assert.equal(ev('getDay().meals.length'), 5);
    act('delete:4');
    act('deleteConfirmed:4');
    assert.equal(ev('getDay().meals.length'), 4);
    act('add:13');
    input('unit', 250);
    input('qty', 125);
    send('mealForm');
    assert.equal(ev('getDay().meals.at(-1)[1]'), 0.5);
  });
  check('Custom food is escaped and scaled', ({ act, input, send, ev, $ }) => {
    act('custom');
    input('food', '<img src=x>');
    [240, 12, 30, 8].forEach((v, i) => input('v' + i, v));
    input('qty', 2);
    send('mealForm');
    assert.equal(ev('facts(getDay().meals.at(-1))[0]'), 480);
    assert.equal($('.log img'), null);
  });
  check('Profile catches mismatch and recalculates targets', ({ act, input, send, ev, $ }) => {
    act('profile');
    input('protein', 100);
    send('profileForm');
    assert.equal(ev('db.profile.protein'), 120);
    assert.ok(!$('[name=kcal]').validity.valid);
    act('calculate');
    assert.equal($('[name=kcal]').value, '2320');
  });
  check('Personal date and weight entries, water limits', ({ act, input, send, ev }) => {
    act('day:2025-12-31');
    act('weight');
    input('weight', 58.3);
    send('weightForm');
    act('less');
    assert.equal(ev('getDay().water'), 0);
    act('more');
    act('today');
    assert.equal(ev('getDay().water'), 1750);
    assert.equal(ev('getDay("2025-12-31").weight'), 58.3);
  });
  check('All workout filters, 7/30/90 day reports and coach', ({ act, ev, $ }) => {
    ev("page='workouts';render()");
    assert.equal($('.routineGrid').children.length, 5);
    ev("gymFilter='Home';levelFilter='Beginner';render()");
    assert.equal($('.routineGrid').children.length, 3);
    for (const n of [7, 30, 90]) {
      ev(`page='progress';range=${n};render()`);
      assert.equal($('.columns').children.length, n);
      assert.equal($('.calendar').querySelectorAll('button').length, n);
    }
    ev("page='coach';render()");
    for (let i = 0; i < 4; i++) act('ask:' + i);
    assert.equal(ev('historyChat.length'), 4);
  });
  check('Full day, presets, pantry and budget logging', ({ act, ev, $, send }) => {
    ev("page='planner';render()");
    act('amount:budget-50');
    send('budget');
    assert.equal(ev('db.profile.budget'), 50);
    act('combo:0');
    send('comboForm');
    assert.ok(ev('getDay().meals.length') > 4);
    act('fullDay');
    assert.ok(ev('activePlan.cost<=200'));
    act('nextPlan');
    act('planMeal:0');
    act('confirmMeal:0');
    assert.ok($('.dayplan'));
  });
  check('Session stores completed duration, reps and undo state', ({ act, ev, $, fire }) => {
    act('session');
    act('rest');
    act('pause');
    assert.equal(ev('getDay().run.start'), null);
    ev('getDay().run.elapsed=75000');
    $('#autoRest').value='90';
    fire($('#autoRest'),'change');
    assert.equal(ev('getDay().run.start'), null);
    $('[data-reps]').value = 7;
    for (const checkbox of $('dialog').querySelectorAll('[data-set]')) {
      checkbox.checked = true;
      fire(checkbox, 'change');
      if (checkbox === $('[data-set]')) assert.equal(ev('getDay().run.rest'), 165000);
    }
    assert.equal($('[data-action=finish]').disabled, false);
    act('finish');
    assert.equal(ev('getDay().duration'), 75000);
    assert.equal(ev('getDay().completedSets[0][0]'), 7);
    assert.ok(ev('bestSets().length') > 0);
    act('reopenSession');
    assert.equal(ev('getDay().run.elapsed'), 75000);
  });
  check('Journal decoding, malformed input and 1.0 migration', ({ ev }) => {
    const legacy = JSON.parse(ev('JSON.stringify(sample())'));
    legacy.profile.prices.length = 27;
    const valid = ev(`decode(${JSON.stringify(JSON.stringify(legacy))})`);
    assert.equal(valid.profile.prices.length, 180);
    assert.ok(valid.legacyExamples);
    assert.equal(Object.keys(valid.days).length, 7);
    for (const code of [
      'x.profile.name=null',
      'x.profile.kcal=-10',
      'x.days.invalid={}',
      'Object.values(x.days)[0].meals=[[-4,1,2]]',
      'x.profile.prices=[1]',
      'x.exclude=[-1]',
      'x.version=6',
    ])
      assert.throws(() => ev(`{const x=sample();${code};decode(JSON.stringify(x))}`));
  });
  check('Restore confirmation, invalid JSON and undo', async ({ act, ev, $ }) => {
    act('switchBook');
    await tick();
    act('close');
    await ev('readBackup({size:3,text:async()=>"bad"})');
    assert.equal($('#dialog-title').textContent, 'Cannot import');
    await ev('readBackup({size:800,text:async()=>JSON.stringify(sample())})');
    assert.equal(ev('Object.keys(db.days).length'), 0);
    act('restore');
    await tick();
    assert.equal(ev('Object.keys(db.days).length'), 7);
    act('undoConfirmed');
    await tick();
    assert.equal(ev('Object.keys(db.days).length'), 0);
  });
  check('Conflict does not overwrite a more recent local save', async ({ act, ev, w }) => {
    act('switchBook');
    await tick();
    act('close');
    w.localStorage.setItem('fitforge-v1', 'other');
    act('more');
    await tick();
    assert.equal(ev('conflict'), true);
    assert.equal(w.localStorage.getItem('fitforge-v1'), 'other');
  });
  check(
    'Backend failure, retry and success timing',
    async ({ act, ev, w, $ }) => {
      let resolve;
      w.fetch = () => new Promise((res) => (resolve = res));
      act('switchBook');
      act('close');
      act('weight');
      ev('update({weight:61},"Saved")');
      assert.notEqual($('#message').textContent, 'Saved');
      resolve({ ok: false, status: 500 });
      await tick();
      assert.ok(ev('unsent'));
      assert.equal($('#sync').hidden, false);
      w.fetch = async () => ({ ok: true, json: async () => ({ revision: 2 }) });
      act('retry');
      await tick();
      assert.equal($('#message').textContent, 'Saved');
      assert.equal(ev('unsent'), null);
      assert.equal(ev('revision'), 2);
    },
    { fetch: async () => ({ ok: true, json: async () => ({ revision: 1, journal: null }) }) },
  );

  check(
    'Profile commit, theme, quick entry, date selector and settings controls',
    async ({ ev, act, input, send, $, w }) => {
      act('settings');
      assert.match($('dialog').textContent, /FitForge AI\. Suggestions/);
      act('install');
      assert.match($('dialog').textContent, /Home Screen/);
      act('profile');
      input('name', 'Test User');
      send('profileForm');
      assert.equal(ev('db.profile.name'), 'Test User');
      act('theme');
      assert.ok(w.document.body.classList.contains('light'));
      act('theme');
      act('log');
      act('water');
      input('water', '1500');
      send('waterForm');
      assert.equal(ev('getDay().water'), 1500);
      act('date');
      input('date', '2026-01-01');
      send('dateForm');
      assert.equal(ev('day'), '2026-01-01');
      act('weight');
      input('weight', 62);
      send('weightForm');
      act('removeWeight');
      act('removeConfirmed');
      assert.equal(ev('getDay().weight'), null);
      act('today');
      act('close');
    },
  );
  check(
    'Export contains re-importable JSON and reset needs the confirmation word',
    async ({ w, act, ev, send, input, $ }) => {
      let blob;
      w.URL.createObjectURL = (x) => {
        blob = x;
        return 'blob:local';
      };
      w.HTMLAnchorElement.prototype.click = () => {};
      act('download');
      const text = await new Promise((resolve) => {
        const fr = new w.FileReader();
        fr.onload = () => resolve(fr.result);
        fr.readAsText(blob);
      });
      assert.ok(ev('decode(' + JSON.stringify(text) + ').days'));
      act('switchBook');
      await tick();
      act('close');
      act('more');
      await tick();
      act('fresh');
      input('confirm', 'X');
      assert.equal($('#erase').checkValidity(), false);
      input('confirm', 'CLEAR');
      send('erase');
      await tick();
      assert.equal(ev('Object.keys(db.days).length'), 0);
      act('undo');
      act('undoConfirmed');
      assert.equal(ev('getDay().water'), 250);
    },
  );
  check('Details, swap, cancel, completed history and session discard', async ({ ev, act, $ }) => {
    act('choose');
    act('details:2');
    act('routine:2');
    assert.equal(ev('getDay().routine'), 2);
    act('session');
    act('routine:3');
    act('close');
    assert.ok(ev('getDay().run'));
    act('session');
    act('discard');
    act('restart');
    assert.equal(ev('getDay().run'), null);
    const date = ev('Object.keys(db.days).find(d=>db.days[d].finished)');
    act('inspect:' + date);
    assert.match($('dialog').textContent, /Time unavailable/);
    act('close');
  });
  check('Pantry search, bulk toggle and full day form', async ({ ev, act, input, send, $ }) => {
    ev('page="planner";render()');
    input('pantry', 'soya chunks', '#budget');
    act('nonePantry');
    assert.equal($('[name=use9]').checked, false);
    act('allPantry');
    assert.equal($('[name=use9]').checked, true);
    act('fullDay');
    act('amount:dayLimit-100');
    send('dayBudget');
    assert.equal(ev('db.dayLimit'), 100);
    act('snacks');
    assert.ok($('#budget'));
  });
  check(
    'Stale backend write and discard safety',
    async ({ act, w, ev, $ }) => {
      act('switchBook');
      await tick();
      act('close');
      w.fetch = async (url, opt) =>
        opt.method === 'PUT'
          ? { status: 409, ok: false }
          : { json: async () => ({ revision: 15, journal: JSON.parse(ev('JSON.stringify(sample())')) }) };
      act('more');
      await tick();
      assert.equal(ev('conflict'), true);
      assert.ok(!$('#sync').hidden);
      act('reopen');
      assert.match($('dialog').textContent, /discards unsaved/);
      act('close');
    },
    { fetch: async () => ({ ok: true, json: async () => ({ revision: 3, journal: null }) }) },
  );
  check('Midnight switches the live date without overwriting older entries', ({ ev, w }) => {
    const prior = ev('day');
    ev('midnight=day;localDay=()=>"2029-01-01"');
    w.document.dispatchEvent(new w.Event('visibilitychange'));
    assert.equal(ev('day'), '2029-01-01');
    assert.equal(ev(`getDay('${prior}').water`), 1750);
  });
}

if (require.main === module)
  test('Motion counts spaced peaks only and stops on date change and hiding', async (t) => {
    const { w, ev, act } = create();
    t.after(() => w.close());
    await tick();
    w.DeviceMotionEvent = { requestPermission: async () => 'granted' };
    Object.defineProperty(w.document, 'hidden', { value: false, configurable: true });
    act('walk');
    await tick();
    assert.ok(ev('walking'));
    const peak = (z, timeStamp) =>
      ev('walking.handle({accelerationIncludingGravity:{x:0,y:0,z:' + z + '},timeStamp:' + timeStamp + '})');
    peak(9.8, 0);
    peak(12, 400);
    assert.equal(ev('getDay().steps'), 0);
    peak(12, 430);
    peak(9, 450);
    peak(12, 490);
    peak(9, 600);
    peak(12, 900);
    assert.equal(ev('getDay().steps'), 2);
    ev('goDate(offset(day,-1))');
    assert.equal(ev('walking'), null);
    assert.equal(ev('getDay().steps'), 0);
    ev('goDate(localDay())');
    act('walk');
    await tick();
    Object.defineProperty(w.document, 'hidden', { value: true });
    w.document.dispatchEvent(new w.Event('visibilitychange'));
    assert.equal(ev('walking'), null);
    assert.equal(ev('getDay().steps'), 2);
  });

if (require.main === module)
  test('Automatic steps resume without another permission prompt and respect opt-out', async (t) => {
    const { w, ev, act } = create();
    t.after(() => w.close());
    await tick();
    let prompts = 0;
    w.DeviceMotionEvent = {
      requestPermission: async () => {
        prompts++;
        return 'granted';
      },
    };
    function visible(value) {
      Object.defineProperty(w.document, 'hidden', { value: !value, configurable: true });
      w.document.dispatchEvent(new w.Event('visibilitychange'));
    }
    visible(true);
    act('walk');
    await tick();
    assert.equal(w.localStorage.getItem('fitforge-auto-steps'), 'on');
    ev("location.hash='#nutrition';navigate()");
    assert.ok(ev('walking'));
    visible(false);
    assert.equal(ev('walking'), null);
    visible(true);
    assert.ok(ev('walking'));
    assert.equal(prompts, 1);
    act('walk');
    visible(false);
    visible(true);
    assert.equal(ev('walking'), null);
    assert.equal(w.localStorage.getItem('fitforge-auto-steps'), 'off');
  });

if (require.main === module) {
  function freshTest(label, run) {
    test(label, async (t) => {
      const ui = create();
      t.after(() => ui.w.close());
      await tick();
      await run(ui);
    });
  }
  freshTest(
    'Onboarding records only supplied values and keeps user-set goals',
    ({ act, send, input, ev, $ }) => {
      assert.ok($('.setup'));
      act('profile');
      input('name', 'Devi');
      input('firstWeight', 60);
      send('profileForm');
      assert.equal(ev('getDay().weight'), 60);
      assert.equal(ev('db.profile.name'), 'Devi');
      assert.equal($('.setup'), null);
      act('profile');
      assert.equal($('[name=firstWeight]'), null);
    },
  );
  freshTest('Card order, visibility, and old prices round trip safely', ({ act, send, ev, $ }) => {
    act('layout');
    act('earlier:1');
    $('[value=workout]').checked = false;
    send('layoutForm');
    assert.equal($('.hero'), null);
    assert.equal(ev('decode(JSON.stringify(db)).profile.layout[0]'), 'steps');
    assert.equal(
      ev('db.profile.prices[0]=17;db.profile.prices.length=160;decode(JSON.stringify(db)).profile.prices[0]'),
      17,
    );
    assert.equal(ev('decode(JSON.stringify(db)).profile.prices.length'), 180);
  });
  freshTest(
    'Daily routine supports timed exercises, checked sets, backup and reuse',
    ({ act, send, ev, $, fire }) => {
      act('buildRoutine');
      const sel = $('#moves select');
      sel.selectedIndex = 23;
      fire(sel, 'change');
      send('routineForm');
      act('session');
      const ch = $('[data-set]');
      ch.checked = true;
      fire(ch, 'change');
      act('finish');
      assert.equal(ev('decode(JSON.stringify(db)).days[day].completedSets[0][0]'), 3);
      ev('goDate(offset(day,-1))');
      act('copyRoutine');
      send('routineForm');
      assert.equal(ev('getDay().plan[0][0]'), 23);
      assert.throws(() => ev('getDay().plan=[[999,2,2]];decode(JSON.stringify(db))'));
    },
  );
  freshTest(
    'Page exit preserves a pending browser save without overwriting another tab',
    ({ ev, w, act }) => {
      w.navigator.locks = { request: () => new Promise(() => {}) };
      act('more');
      w.dispatchEvent(new w.Event('pagehide'));
      assert.equal(ev('JSON.parse(localStorage.getItem(key)).days[day].water'), 250);
      w.localStorage.setItem('fitforge-v1', 'newer');
      w.dispatchEvent(new w.Event('pagehide'));
      assert.equal(w.localStorage.getItem('fitforge-v1'), 'newer');
    },
  );
  freshTest('Regional dishes have served amounts and meat filters', ({ ev }) => {
    assert.equal(ev('portions.length'), 180);
    assert.equal(ev('allowed(foods[166],"Vegetarian")'), false);
    assert.equal(ev('allowed(foods[179],"Vegetarian + eggs")'), false);
    assert.equal(ev('foods[160][0].includes("Sarva pindi")'), true);
  });
}
