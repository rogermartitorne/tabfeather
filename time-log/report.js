import { YOUTUBE, dayKey, emptyDay } from './tracker.js';

const $ = (id) => document.getElementById(id);
let weekOffset = 0; // 0 is this week, -1 the week before.
let picked = null; // Index of the clicked day, or null for the whole week.
let youtubeOpen = true;

function el(tag, className, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
}

function duration(ms) {
  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.round(seconds / 60);
  return minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

// Monday to Sunday.
function weekDates(offset) {
  const now = new Date();
  const monday = now.getDate() - ((now.getDay() + 6) % 7) + offset * 7;
  return Array.from({ length: 7 }, (_, i) => new Date(now.getFullYear(), now.getMonth(), monday + i));
}

async function load(dates) {
  const keys = dates.map(dayKey);
  const stored = await chrome.storage.local.get(keys);
  return keys.map((key) => stored[key] || emptyDay());
}

function combine(days) {
  const sum = emptyDay();
  for (const day of days) {
    sum.total += day.total;
    for (const [site, ms] of Object.entries(day.sites)) sum.sites[site] = (sum.sites[site] || 0) + ms;
    for (const [id, channel] of Object.entries(day.channels)) {
      const into = (sum.channels[id] ||= { watched: 0, background: 0 });
      into.name = channel.name;
      into.watched += channel.watched;
      into.background += channel.background;
    }
  }
  return sum;
}

function row(tag, name, ms, max) {
  const bar = el('i');
  bar.style.width = `${(ms / max) * 100}%`;
  if (!ms) bar.hidden = true;
  return el(tag, 'row', el('span', 'name', name), el('span', 'track', bar), el('span', 'time', duration(ms)));
}

function channelRows({ sites, channels }, max) {
  const list = Object.entries(channels)
    .sort(([, a], [, b]) => b.watched - a.watched || b.background - a.background);
  const rows = list.map(([id, channel]) => {
    const link = el('a', '', channel.name);
    link.href = `https://www.youtube.com/channel/${encodeURIComponent(id)}`;
    const name = el('span', '', link);
    if (channel.background >= 1000) {
      name.append(el('span', 'muted', ` + ${duration(channel.background)} in background`));
    }
    return row('div', name, channel.watched, max);
  });
  const rest = (sites[YOUTUBE] || 0) - list.reduce((sum, [, channel]) => sum + channel.watched, 0);
  if (rest >= 1000) rows.push(row('div', el('span', 'muted', 'Browsing, paused or ads'), rest, max));
  return rows;
}

function renderSites(data) {
  const sites = { ...data.sites };
  const hasChannels = Object.keys(data.channels).length > 0;
  if (hasChannels) sites[YOUTUBE] ||= 0; // Only played in the background.
  const list = Object.entries(sites).sort(([, a], [, b]) => b - a);
  if (!list.length) return [el('p', 'muted', 'Nothing recorded.')];
  const max = list[0][1] || 1;
  return list.map(([site, ms]) => {
    if (site !== YOUTUBE || !hasChannels) return row('div', site, ms, max);
    const details = el('details', '', row('summary', site, ms, max), el('div', 'channels', ...channelRows(data, max)));
    details.open = youtubeOpen;
    details.addEventListener('toggle', () => { youtubeOpen = details.open; });
    return details;
  });
}

function renderDays(dates, days) {
  const max = Math.max(...days.map((day) => day.total), 1);
  return dates.map((date, i) => {
    const column = el('span', 'column');
    if (days[i].total) {
      const bar = el('i');
      bar.style.height = `${Math.max(2, (days[i].total / max) * 100)}px`;
      column.append(duration(days[i].total), bar);
    }
    const label = date.toLocaleDateString('en', { weekday: 'short', day: 'numeric' });
    const button = el('button', '', column, el('span', 'label', label));
    button.setAttribute('aria-pressed', picked === i);
    button.setAttribute('aria-label', `${label}: ${duration(days[i].total)}`);
    button.addEventListener('click', () => {
      picked = picked === i ? null : i;
      render().then(() => $('days').children[i].focus());
    });
    return button;
  });
}

let latest = 0;
async function render() {
  const run = ++latest;
  const dates = weekDates(weekOffset);
  const [days, before] = await Promise.all([load(dates), load(weekDates(weekOffset - 1))]);
  if (run !== latest) return; // A newer render has started.
  const week = combine(days);
  const previous = combine(before).total;
  const shown = picked === null ? week : days[picked];
  const short = (date) => date.toLocaleDateString('en', { day: 'numeric', month: 'short' });
  const dayName = picked === null ? '' : dates[picked].toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'short' });

  $('range').textContent = `${short(dates[0])} – ${short(dates[6])} ${dates[6].getFullYear()}`;
  $('next').disabled = $('today').disabled = weekOffset === 0;
  $('total').textContent = duration(shown.total);
  $('compare').textContent = picked !== null ? dayName
    : previous ? `${duration(Math.abs(week.total - previous))} ${week.total < previous ? 'less' : 'more'} than the whole week before` : 'this week in total';
  if (picked === null && !previous && weekOffset) $('compare').textContent = 'that week in total';
  $('days').classList.toggle('picked', picked !== null);
  $('days').replaceChildren(...renderDays(dates, days));
  $('sites-title').textContent = picked === null ? 'Sites, whole week' : `Sites, ${dayName}`;
  $('sites').replaceChildren(...renderSites(shown));
}

function go(offset) {
  weekOffset = offset;
  picked = null;
  render();
}
$('prev').addEventListener('click', () => go(weekOffset - 1));
$('next').addEventListener('click', () => go(weekOffset + 1));
$('today').addEventListener('click', () => go(0));
// Catch up whenever you come back to this tab.
document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
render();
