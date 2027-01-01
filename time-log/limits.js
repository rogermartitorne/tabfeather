// The limit rules, kept free of browser calls so they can be tested alone.
// rule: { id, on, type: 'site' | 'channel', target, name,
//         budgets: [{ minutes: number | null, days }],
//         periods: [{ from: 'HH:MM' | '', to: 'HH:MM' | '', days }],
//         extra: minutes that can be added once a day, 0 for none }
// days: weekday numbers as in Date.getDay(), 0 is Sunday
import { YOUTUBE } from './tracker.js';

export const EVERY_DAY = [1, 2, 3, 4, 5, 6, 0];
const WEEKDAYS = [1, 2, 3, 4, 5];

// Limits saved by the first version had one number of minutes for every day and
// one period from Monday to Friday.
export function upgrade(rule) {
  if (rule.budgets) return rule;
  const { minutes, from, to, ...rest } = rule;
  return {
    ...rest,
    budgets: minutes ? [{ minutes, days: [...EVERY_DAY] }] : [],
    periods: from || to ? [{ from, to, days: [...WEEKDAYS] }] : [],
    extra: 5,
  };
}

// A limit on reddit.com also covers old.reddit.com.
const covers = (target, site) => site === target || site.endsWith(`.${target}`);

// Time used today. Channels that are always allowed don't use up YouTube's limit.
export function spentOn(rule, day, allowed) {
  if (rule.type === 'channel') return day.channels[rule.target]?.watched || 0;
  let ms = 0;
  for (const [site, time] of Object.entries(day.sites)) if (covers(rule.target, site)) ms += time;
  if (covers(rule.target, YOUTUBE)) {
    for (const id of allowed) ms -= day.channels[id]?.watched || 0;
  }
  return Math.max(0, ms);
}

export const budgetWorks = ({ minutes, days }) => minutes > 0 && days.length > 0;
export const periodWorks = ({ from, to, days }) => Boolean(from && to && from !== to && days.length);

// The day's minutes, or null without a limit. If several apply, the smallest wins.
export function minutesOn(rule, date) {
  const today = rule.budgets.filter((budget) => budgetWorks(budget) && budget.days.includes(date.getDay()));
  return today.length ? Math.min(...today.map((budget) => budget.minutes)) : null;
}

// Hours that run past midnight belong to the day they started.
export function inPeriod(period, date) {
  if (!periodWorks(period)) return false;
  const { from, to, days } = period;
  const time = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  const today = date.getDay();
  if (from < to) return days.includes(today) && time >= from && time < to;
  return (days.includes(today) && time >= from) || (days.includes((today + 6) % 7) && time < to);
}

function applies(rule, place, allowed) {
  if (rule.type === 'channel') return place.channel === rule.target;
  if (!covers(rule.target, place.site)) return false;
  // With always-allowed channels, YouTube itself stays open so they can be
  // found; only videos from other channels are blocked.
  if (place.site !== YOUTUBE || !allowed.length) return true;
  return Boolean(place.channel) && !allowed.includes(place.channel);
}

// place: { site, channel: id of the playing YouTube channel, or null }
// snoozed: { [rule id]: { until } }
// Returns the rule with either `until` (blocked hours) or `minutes` (used up).
export function blockedBy(rules, place, day, now, allowed, snoozed) {
  const date = new Date(now);
  for (const rule of rules) {
    if (!rule.on || snoozed[rule.id]?.until > now || !applies(rule, place, allowed)) continue;
    const period = rule.periods.find((item) => inPeriod(item, date));
    if (period) return { rule, until: period.to };
    const minutes = minutesOn(rule, date);
    if (minutes && spentOn(rule, day, allowed) >= minutes * 60_000) return { rule, minutes };
  }
  return null;
}
