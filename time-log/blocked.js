import { dayKey, siteOf } from './tracker.js';
import { upgrade } from './limits.js';
import { $, duration } from './page.js';

const details = new URLSearchParams(location.hash.slice(1));
const url = details.get('url');
const { limits = [], snoozed = {} } = await chrome.storage.local.get(['limits', 'snoozed']);
const rule = limits.map(upgrade).find((item) => item.id === details.get('rule'));
const today = dayKey(Date.now());

// If the limit no longer applies the page opens; otherwise it is blocked again.
const goBack = () => { if (siteOf(url)) location.replace(url); };

if (!rule) {
  $('title').textContent = 'This limit was removed';
} else if (details.get('until')) {
  $('title').textContent = `${rule.name} is blocked right now`;
  $('text').textContent = `You blocked it until ${details.get('until')}.`;
} else {
  $('title').textContent = `That's enough ${rule.name} for today`;
  $('text').textContent = `You reached your limit of ${duration(Number(details.get('minutes')) * 60_000)}.`;
}
$('snooze').hidden = !rule?.extra || snoozed[rule.id]?.day === today;
$('snooze').textContent = `${rule?.extra} more minutes (once a day)`;
$('snooze').addEventListener('click', async () => {
  snoozed[rule.id] = { day: today, until: Date.now() + rule.extra * 60_000 };
  await chrome.storage.local.set({ snoozed });
  goBack();
});
$('retry').addEventListener('click', goBack);
