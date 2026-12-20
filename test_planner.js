// Run with node test_planner.js. No npm dependencies.
const assert = require('node:assert/strict');
const test = require('node:test');
const { defaults, sample, buildDay, combinations, foods, totals, offset } =
  require('node:vm').runInNewContext(
    require('node:fs').readFileSync('dist/data.js', 'utf8') +
      ';({defaults,sample,buildDay,combinations,foods,totals,offset})',
  );
test('Food totals and scaled protein', () => {
  assert.equal(totals([[9, 2, 2]])[1], 26.6);
  assert.equal(
    totals([
      [0, 1, 0],
      [1, 1, 1],
    ])[0],
    1060,
  );
  assert.equal(totals([[-1, 0.5, 3, ['Custom', '1 serving', 200, 10, 5, 12]]])[0], 100);
});
test('Snack budget, food exclusions and diet', () => {
  const p = defaults();
  p.diet = 'Vegetarian';
  const options = combinations(p, 30, [9]);
  assert.ok(options.length > 0);
  for (const item of options) {
    assert.ok(item.cost <= 20);
    assert.ok(item.ids.every((i) => !foods[i][8] && i !== 9));
  }
  p.budget = 0;
  assert.equal(combinations(p, 30).length, 0);
  p.prices[9] = 0;
  assert.deepEqual(
    Array.from(combinations(p, 30), (s) => [s.ids.join(','), s.cost, s.p]),
    [
      ['9,9', 0, 26.6],
      ['9', 0, 13.3],
    ],
  );
});
test('Full day plans respect budget, diet, exclusions and scoring', () => {
  const p = defaults();
  p.diet = 'Vegetarian + eggs';
  const plans = buildDay(p, [8], 150);
  assert.ok(plans.length > 1);
  for (const plan of plans) {
    assert.equal(plan.parts.length, 4);
    assert.ok(plan.cost <= 150);
    assert.ok(plan.parts.flatMap((x) => x.rows).every(([id]) => foods[id][8] !== 'meat' && id !== 8));
    assert.ok(plan.score >= plans[0].score);
  }
  assert.equal(buildDay(p, [], 0).length, 0);
});
test('Daily rollover and demo', () => {
  assert.equal(offset('2027-01-01', -1), '2026-12-31');
  assert.equal(Object.keys(sample().days).length, 7);
});
test('All catalogue entries have positive energy and nonnegative macros and valid prices', () => {
  assert.equal(foods.length, 180);
  for (const row of foods) {
    assert.ok(row[2] > 0);
    assert.ok(row.slice(3, 7).every((n) => Number.isFinite(n) && n >= 0));
  }
});
test('Snack options stay within each configured preset', () => {
  for (const diet of ['All foods', 'Vegetarian', 'Vegetarian + eggs'])
    for (const budget of [20, 50, 100, 123]) {
      const items = combinations({ ...defaults(), budget, diet }, 25);
      assert.ok(items.length > 0 && items.every((r) => r.cost <= budget));
    }
});
test('Midnight across leap days', () => {
  assert.equal(offset('2024-02-28', 1), '2024-02-29');
  assert.equal(offset('2024-02-29', 1), '2024-03-01');
});
