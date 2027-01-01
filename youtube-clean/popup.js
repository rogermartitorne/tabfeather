// Keep these defaults the same as in content.js.
const defaults = { shorts: true, playables: true, related: true, endscreen: true, promos: true, home: false, comments: false };
chrome.storage.local.get(defaults).then((values) => {
  for (const box of document.querySelectorAll('input')) {
    box.checked = values[box.name];
    box.addEventListener('change', () => chrome.storage.local.set({ [box.name]: box.checked }));
  }
});
