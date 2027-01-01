import { PLAYING_EXPIRES, YOUTUBE, dayKey, emptyDay, settle, siteOf } from './tracker.js';
import { blockedBy, upgrade } from './limits.js';

const IDLE_SECONDS = 120;

async function frontTab() {
  const win = await chrome.windows.getLastFocused().catch(() => null);
  if (!win?.focused) return null;
  const [tab] = await chrome.tabs.query({ active: true, windowId: win.id });
  return tab ? { tabId: tab.id, url: tab.url, site: siteOf(tab.url), audible: Boolean(tab.audible) } : null;
}

// Swaps a page for blocked.html once its limit is reached. Only looks at what is
// being counted: the front tab, and YouTube videos playing in view.
async function enforce({ front, playing }, now) {
  const key = dayKey(now);
  const { limits = [], allowed = [], snoozed = {}, [key]: day = emptyDay() } =
    await chrome.storage.local.get(['limits', 'allowed', 'snoozed', key]);
  if (!limits.some((rule) => rule.on)) return;

  const places = new Map();
  if (front?.site) places.set(front.tabId, { url: front.url, site: front.site, channel: null });
  for (const [id, video] of Object.entries(playing)) {
    const tabId = Number(id);
    if (!video.visible || !video.settled || now - video.at > PLAYING_EXPIRES) continue;
    const tab = await chrome.tabs.get(tabId).catch(() => null);
    if (siteOf(tab?.url) === YOUTUBE) places.set(tabId, { url: tab.url, site: YOUTUBE, channel: video.id });
  }
  const allowedIds = allowed.map((channel) => channel.id);
  for (const [tabId, place] of places) {
    const block = blockedBy(limits.map(upgrade), place, day, now, allowedIds, snoozed);
    if (!block) continue;
    const details = new URLSearchParams({
      rule: block.rule.id, until: block.until || '', minutes: block.minutes || '', url: place.url,
    });
    await chrome.tabs.update(tabId, { url: chrome.runtime.getURL(`blocked.html#${details}`) }).catch(() => {});
  }
}

// On every event: first book the time since the last one under the old situation,
// then record the new situation. The state is stored because Brave stops this
// script whenever it is quiet. Events are handled strictly one at a time.
let queue = Promise.resolve();
function update(change) {
  const now = Date.now();
  queue = queue.then(async () => {
    const { state = { playing: {} } } = await chrome.storage.session.get('state');
    if (state.last) {
      const key = dayKey(state.last);
      const day = (await chrome.storage.local.get(key))[key] || emptyDay();
      if (settle(state, now, day)) await chrome.storage.local.set({ [key]: day });
    }
    change?.(state.playing, now);
    state.last = now;
    state.front = await frontTab();
    state.idle = await chrome.idle.queryState(IDLE_SECONDS);
    await chrome.storage.session.set({ state });
    await enforce(state, now);
  }).catch(console.error);
  return queue;
}

chrome.idle.setDetectionInterval(IDLE_SECONDS);
chrome.idle.onStateChanged.addListener(() => update());
chrome.windows.onFocusChanged.addListener(() => update());
chrome.tabs.onActivated.addListener(() => update());
chrome.tabs.onRemoved.addListener((tabId) => update((playing) => { delete playing[tabId]; }));
chrome.tabs.onUpdated.addListener((tabId, info) => {
  // "loading" without a new address is a reload.
  if (info.url === undefined && info.audible === undefined && info.status !== 'loading') return;
  update((playing) => {
    if (!info.url || !playing[tabId]) return;
    if (siteOf(info.url) !== YOUTUBE) delete playing[tabId];
    // Another video is loading: don't block it for the previous one's channel.
    else playing[tabId].settled = false;
  });
});
chrome.runtime.onMessage.addListener((video, sender) => {
  if (!sender.tab) return;
  update((playing, now) => {
    if (video) playing[sender.tab.id] = { ...video, at: now };
    else delete playing[sender.tab.id];
  });
});

// Changed limits apply at once.
chrome.storage.local.onChanged.addListener((changes) => {
  if (changes.limits || changes.allowed) update();
});

chrome.alarms.onAlarm.addListener(() => update());
chrome.alarms.get('check').then((alarm) => {
  if (!alarm) chrome.alarms.create('check', { periodInMinutes: 0.5 });
});
chrome.runtime.onStartup.addListener(() => update());
chrome.runtime.onInstalled.addListener(() => update());

chrome.action.onClicked.addListener(async () => {
  const url = chrome.runtime.getURL('report.html');
  const [open] = await chrome.tabs.query({ url });
  if (!open) return chrome.tabs.create({ url });
  await chrome.tabs.update(open.id, { active: true });
  await chrome.windows.update(open.windowId, { focused: true });
});
