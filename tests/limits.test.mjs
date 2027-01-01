import test from 'node:test';
import assert from 'node:assert/strict';
import { blockedBy, inPeriod, minutesOn, spentOn, upgrade } from '../time-log/limits.js';

const MIN = 60_000;
const friday = (h, m = 0) => new Date(2027, 0, 1, h, m);
const ALL = [0, 1, 2, 3, 4, 5, 6];
const rule = ({ minutes, from, to, ...o } = {}) => ({ id: 'r', on: true, type: 'site', target: 'youtube.com', name: 'x', extra: 5,
  budgets: minutes ? [{ minutes, days: ALL }] : [], periods: from ? [{ from, to, days: ALL }] : [], ...o });
const day = { total: 0, sites: { 'youtube.com': 50 * MIN, 'old.reddit.com': 10 * MIN, 'notreddit.com': 99 * MIN },
  channels: { edu: { watched: 30 * MIN }, fun: { watched: 15 * MIN } } };
const check = (r, place, { allowed = [], snoozed = {}, now = +friday(12) } = {}) => {
  const block = blockedBy([rule(r)], { channel: null, ...place }, day, now, allowed, snoozed);
  return block && (block.until ? 'hours' : 'time');
};
const yt = { site: 'youtube.com' };

test('daily limit', () => {
  assert.equal(check({ minutes: 50 }, yt), 'time');
  assert.equal(check({ minutes: 51 }, yt), null);
  assert.equal(check({ minutes: 50 }, { site: 'a.com' }), null);
});
test('switched off, or nothing set', () => {
  assert.equal(check({ minutes: 1, on: false }, yt), null);
  assert.equal(check({}, yt), null);
});
test('subdomains count, lookalikes do not', () => {
  assert.equal(spentOn(rule({ target: 'reddit.com' }), day, []), 10 * MIN);
  assert.equal(check({ target: 'reddit.com', minutes: 1 }, { site: 'notreddit.com' }), null);
});
test('always-allowed channels', () => {
  const allowed = ['edu'];
  assert.equal(spentOn(rule(), day, allowed), 20 * MIN);
  assert.equal(check({ minutes: 20 }, { ...yt, channel: 'edu' }, { allowed }), null);
  assert.equal(check({ minutes: 20 }, { ...yt, channel: 'fun' }, { allowed }), 'time');
  assert.equal(check({ minutes: 20 }, yt, { allowed }), null);
  assert.equal(check({ minutes: 21 }, { ...yt, channel: 'fun' }, { allowed }), null);
});
test('channel limit', () => {
  const r = { type: 'channel', target: 'fun', minutes: 15 };
  assert.equal(check(r, { ...yt, channel: 'fun' }), 'time');
  assert.equal(check(r, { ...yt, channel: 'edu' }), null);
  assert.equal(check(r, yt), null);
});
const MON_FRI = [1, 2, 3, 4, 5];
test('blocked hours on chosen days', () => {
  const p = { from: '15:30', to: '22:00', days: MON_FRI };
  const saturday = new Date(2027, 0, 2, 16);
  assert.equal(inPeriod(p, friday(15, 29)), false);
  assert.equal(inPeriod(p, friday(15, 30)), true);
  assert.equal(inPeriod(p, friday(22)), false);
  assert.equal(inPeriod(p, saturday), false);
  assert.equal(inPeriod({ ...p, days: [6] }, saturday), true);
  assert.equal(inPeriod({ ...p, days: [] }, friday(16)), false);
  assert.equal(inPeriod({ ...p, to: '' }, friday(16)), false);
});
test('hours past midnight belong to the starting day', () => {
  const p = { from: '22:00', to: '02:00', days: MON_FRI };
  assert.equal(inPeriod(p, friday(23)), true);
  assert.equal(inPeriod(p, new Date(2027, 0, 2, 1)), true); // Friday night
  assert.equal(inPeriod(p, new Date(2027, 0, 3, 1)), false); // Saturday night
  assert.equal(inPeriod(p, new Date(2027, 0, 4, 1)), false); // Sunday night
});
test('several periods', () => {
  const r = { periods: [{ from: '09:00', to: '10:00', days: ALL }, { from: '15:00', to: '17:30', days: ALL }] };
  assert.equal(check(r, yt, { now: +friday(9, 30) }), 'hours');
  assert.equal(check(r, yt, { now: +friday(12) }), null);
  assert.equal(check(r, yt, { now: +friday(17) }), 'hours');
});
test('different minutes on different days', () => {
  const r = rule({ budgets: [{ minutes: 30, days: MON_FRI }, { minutes: 90, days: [0, 6] }, { minutes: null, days: ALL }] });
  assert.equal(minutesOn(r, friday(12)), 30);
  assert.equal(minutesOn(r, new Date(2027, 0, 2, 12)), 90);
  assert.equal(minutesOn(rule({ budgets: [{ minutes: 30, days: [1] }] }), friday(12)), null);
  assert.equal(minutesOn(rule({ budgets: [{ minutes: 30, days: ALL }, { minutes: 10, days: [5] }] }), friday(12)), 10);
});
test('limits saved by the first version keep working', () => {
  const old = { id: 'i', on: true, type: 'site', target: 'instagram.com', name: 'instagram.com', minutes: 30, from: '15:00', to: '17:30' };
  const now = upgrade(old);
  assert.deepEqual(now.periods, [{ from: '15:00', to: '17:30', days: MON_FRI }]);
  assert.equal(minutesOn(now, new Date(2027, 0, 2, 12)), 30);
  assert.equal(now.extra, 5);
  assert.equal(upgrade(now), now);
  assert.deepEqual(upgrade({ ...old, minutes: null, from: '', to: '' }).budgets, []);
});
test('snooze runs out', () => {
  const now = +friday(12);
  assert.equal(check({ minutes: 1 }, yt, { now, snoozed: { r: { until: now + 1 } } }), null);
  assert.equal(check({ minutes: 1 }, yt, { now, snoozed: { r: { until: now } } }), 'time');
});
