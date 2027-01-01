// The counting rules, kept free of browser calls so they can be tested alone.
export const YOUTUBE = 'youtube.com';
const MAX_GAP = 90_000; // Checks run every 30 s, so a longer gap means the computer slept.
export const PLAYING_EXPIRES = 15_000; // YouTube tabs report every 5 s while playing.

export function siteOf(url) {
  return /^https?:/.test(url || '') ? new URL(url).hostname.replace(/^www\./, '') : null;
}

export function dayKey(time) {
  const d = new Date(time);
  const pad = (n) => String(n).padStart(2, '0');
  return `day:${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const emptyDay = () => ({ total: 0, sites: {}, channels: {} });

// Adds the time since state.last to `day`, based on what was going on since then.
// state: { last, idle: 'active' | 'idle' | 'locked',
//          front: { site, audible } | null,
//          playing: { [tabId]: { id, name, visible, at } } }
export function settle(state, now, day) {
  const elapsed = now - state.last;
  if (!(elapsed > 0) || elapsed > MAX_GAP || state.idle === 'locked') return false;

  const sites = new Set();
  const watched = new Map();
  const background = new Map();
  const { front } = state;
  // Without mouse or keyboard input, a page only counts if it is playing sound.
  if (front?.site && (state.idle === 'active' || front.audible)) sites.add(front.site);
  for (const video of Object.values(state.playing)) {
    if (now - video.at > PLAYING_EXPIRES) continue;
    (video.visible ? watched : background).set(video.id, video.name);
    if (video.visible) sites.add(YOUTUBE);
  }

  for (const site of sites) day.sites[site] = (day.sites[site] || 0) + elapsed;
  // Two sites on two screens each get their time, but the day's total counts it once.
  if (sites.size) day.total += elapsed;
  const add = (id, name, field) => {
    const channel = (day.channels[id] ||= { name, watched: 0, background: 0 });
    channel.name = name;
    channel[field] += elapsed;
  };
  for (const [id, name] of watched) add(id, name, 'watched');
  for (const [id, name] of background) if (!watched.has(id)) add(id, name, 'background');
  return sites.size + background.size > 0;
}
