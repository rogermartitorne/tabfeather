// Passes what youtube-player.js sees to the background script: at once when it
// changes, and every 5 seconds while a video keeps playing.
let last = 'null';
let sentAt = 0;
function send(text) {
  if (text === last && (text === 'null' || Date.now() - sentAt < 5000)) return;
  last = text;
  sentAt = Date.now();
  try {
    chrome.runtime.sendMessage(JSON.parse(text)).catch(() => {});
  } catch {
    // The extension was reloaded; this tab needs a refresh to report again.
    document.removeEventListener('time-log', listen);
  }
}
function listen(event) { send(event.detail); }
document.addEventListener('time-log', listen);
addEventListener('pagehide', () => send('null'));
