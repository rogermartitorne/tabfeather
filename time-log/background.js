import { YOUTUBE, dayKey, emptyDay, settle, siteOf } from './tracker.js';

const IDLE_SECONDS = 120;

async function frontTab() {
  const win = await chrome.windows.getLastFocused().catch(() => null);
  if (!win?.focused) return null;
  const [tab] = await chrome.tabs.query({ active: true, windowId: win.id });
  return tab ? { site: siteOf(tab.url), audible: Boolean(tab.audible) } : null;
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
  }).catch(console.error);
  return queue;
}

chrome.idle.setDetectionInterval(IDLE_SECONDS);
chrome.idle.onStateChanged.addListener(() => update());
chrome.windows.onFocusChanged.addListener(() => update());
chrome.tabs.onActivated.addListener(() => update());
chrome.tabs.onRemoved.addListener((tabId) => update((playing) => { delete playing[tabId]; }));
chrome.tabs.onUpdated.addListener((tabId, info) => {
  if (info.url === undefined && info.audible === undefined) return;
  update((playing) => {
    if (info.url && siteOf(info.url) !== YOUTUBE) delete playing[tabId];
  });
});
chrome.runtime.onMessage.addListener((video, sender) => {
  if (!sender.tab) return;
  update((playing, now) => {
    if (video) playing[sender.tab.id] = { ...video, at: now };
    else delete playing[sender.tab.id];
  });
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
