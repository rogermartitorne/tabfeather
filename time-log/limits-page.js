import { dayKey, emptyDay, siteOf } from './tracker.js';
import { EVERY_DAY, budgetWorks, minutesOn, periodWorks, spentOn, upgrade } from './limits.js';
import { $, duration, el } from './page.js';

const stored = await chrome.storage.local.get();
const limits = (stored.limits || []).map(upgrade);
const allowed = stored.allowed || [];
const today = stored[dayKey(Date.now())] || emptyDay();

// Everything seen so far, most time first, to choose from.
const sites = new Map();
const channels = new Map();
for (const [key, day] of Object.entries(stored)) {
  if (!key.startsWith('day:')) continue;
  for (const [site, ms] of Object.entries(day.sites)) sites.set(site, (sites.get(site) || 0) + ms);
  for (const [id, { name, watched }] of Object.entries(day.channels)) {
    channels.set(id, { name, ms: (channels.get(id)?.ms || 0) + watched });
  }
}
const knownChannels = [...channels].sort(([, a], [, b]) => b.ms - a.ms);

const save = () => chrome.storage.local.set({ limits, allowed });

function removeButton(list, item) {
  const button = el('button', '', 'Remove');
  button.type = 'button';
  button.setAttribute('aria-label', `Remove ${item.name}`);
  button.addEventListener('click', () => {
    list.splice(list.indexOf(item), 1);
    save();
    render();
  });
  return button;
}

// Fields save in place, without redrawing, so the keyboard focus is kept.
function field(item, key, type, label, changed) {
  const input = el('input');
  input.type = type;
  input.value = item[key] ?? '';
  input.setAttribute('aria-label', label);
  if (type === 'number') Object.assign(input, { min: 1, max: 1440, step: 1, placeholder: '–' });
  input.addEventListener('change', () => {
    if (!input.checkValidity()) return input.reportValidity();
    item[key] = type === 'number' ? Number(input.value) || null : input.value;
    changed();
  });
  return input;
}

function dayPicker(item, changed) {
  const group = el('span', 'days');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Days');
  for (const day of EVERY_DAY) {
    // 3 January 2027 is a Sunday, day 0.
    const name = new Date(2027, 0, 3 + day).toLocaleDateString('en', { weekday: 'long' });
    const button = el('button', '', name.slice(0, 2));
    button.type = 'button';
    button.title = name;
    button.setAttribute('aria-label', name);
    button.setAttribute('aria-pressed', item.days.includes(day));
    button.addEventListener('click', () => {
      item.days = item.days.includes(day) ? item.days.filter((other) => other !== day) : [...item.days, day];
      button.setAttribute('aria-pressed', item.days.includes(day));
      changed();
    });
    group.append(button);
  }
  return group;
}

function status(rule) {
  if (!rule.on) return 'Off';
  if (!rule.budgets.some(budgetWorks) && !rule.periods.some(periodWorks)) return 'Not active yet: add minutes or hours';
  const spent = duration(spentOn(rule, today, allowed.map((channel) => channel.id)));
  const minutes = minutesOn(rule, new Date());
  return minutes ? `${spent} of ${duration(minutes * 60_000)} used today` : `${spent} today`;
}

function scheduleLine(list, item, changed, ...fields) {
  const remove = el('button', 'quiet', '✕');
  remove.type = 'button';
  remove.title = 'Remove this line';
  remove.setAttribute('aria-label', 'Remove this line');
  remove.addEventListener('click', () => {
    list.splice(list.indexOf(item), 1);
    save();
    render();
  });
  return el('div', 'schedule', el('span', 'fields', ...fields), dayPicker(item, changed), remove);
}

function addButton(text, list, item) {
  const button = el('button', '', text);
  button.type = 'button';
  button.addEventListener('click', () => {
    list.push(item());
    save();
    render();
  });
  return button;
}

function ruleItem(rule) {
  const state = el('span', 'muted', status(rule));
  const changed = () => {
    save();
    state.textContent = status(rule);
  };
  const on = el('input');
  on.type = 'checkbox';
  on.checked = rule.on;
  on.addEventListener('change', () => { rule.on = on.checked; changed(); });
  const kind = rule.type === 'channel' ? el('span', 'muted', 'YouTube channel') : '';

  const extra = el('select');
  for (const minutes of [0, 1, 5, 10, 15, 30]) {
    extra.append(new Option(minutes ? `${minutes} min, once a day` : 'None (strict)', minutes));
  }
  extra.value = rule.extra;
  extra.addEventListener('change', () => { rule.extra = Number(extra.value); changed(); });

  return el('div', 'item',
    el('div', 'line', el('label', '', on, el('span', 'name', rule.name), kind), state, removeButton(limits, rule)),
    ...rule.budgets.map((item) => scheduleLine(rule.budgets, item, changed,
      'Up to', field(item, 'minutes', 'number', `${rule.name}: minutes a day`, changed), 'minutes a day')),
    ...rule.periods.map((item) => scheduleLine(rule.periods, item, changed,
      'Blocked', field(item, 'from', 'time', `${rule.name}: blocked from`, changed),
      'to', field(item, 'to', 'time', `${rule.name}: blocked until`, changed))),
    el('div', 'line',
      el('span', 'fields',
        addButton('+ Daily minutes', rule.budgets, () => ({ minutes: null, days: [...EVERY_DAY] })),
        addButton('+ Blocked hours', rule.periods, () => ({ from: '', to: '', days: [...EVERY_DAY] }))),
      el('label', 'muted', 'Extra time', extra)));
}
function fillChannels(select, taken) {
  const free = knownChannels.filter(([id]) => !taken.includes(id));
  const first = new Option(free.length ? 'Choose a channel you have watched' : 'No other channels recorded yet', '');
  select.replaceChildren(first, ...free.map(([id, { name }]) => new Option(name, id)));
}

function render() {
  $('rules').replaceChildren(...limits.map(ruleItem));
  $('allowed').replaceChildren(...allowed.map((channel) =>
    el('div', 'item', el('div', 'line', el('span', 'name', channel.name), removeButton(allowed, channel)))));
  fillChannels($('channel'), limits.map((rule) => rule.target));
  fillChannels($('allow'), allowed.map((channel) => channel.id));
}

function addRule(type, target, name) {
  limits.push({
    id: crypto.randomUUID(), on: true, type, target, name,
    budgets: [{ minutes: null, days: [...EVERY_DAY] }], periods: [], extra: 5,
  });
  save();
  render();
}

$('known-sites').replaceChildren(...[...sites].sort(([, a], [, b]) => b - a).map(([site]) => new Option(site, site)));
$('site').addEventListener('input', () => $('site').setCustomValidity(''));
$('add-site').addEventListener('submit', (event) => {
  event.preventDefault();
  const text = $('site').value.trim();
  let site = null;
  try { site = siteOf(/^https?:\/\//i.test(text) ? text : `https://${text}`); } catch { /* not an address */ }
  const problem = !site?.includes('.') ? 'Enter a site, for example reddit.com'
    : limits.some((rule) => rule.target === site) ? 'This site is already in the list' : '';
  if (problem) {
    $('site').setCustomValidity(problem);
    return $('site').reportValidity();
  }
  $('site').value = '';
  addRule('site', site, site);
});
$('add-channel').addEventListener('submit', (event) => {
  event.preventDefault();
  addRule('channel', $('channel').value, channels.get($('channel').value).name);
});
$('add-allowed').addEventListener('submit', (event) => {
  event.preventDefault();
  allowed.push({ id: $('allow').value, name: channels.get($('allow').value).name });
  save();
  render();
});
render();
