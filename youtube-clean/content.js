// Mirrors the switches onto <html>; clean.css does all the hiding.
const defaults = { shorts: true, playables: true, related: true, endscreen: true, promos: true, home: false, comments: false };
const apply = (values) => {
  for (const [name, on] of Object.entries(values)) {
    document.documentElement.toggleAttribute(`ytclean-${name}`, Boolean(on));
  }
};
apply(defaults);
chrome.storage.local.get(defaults).then(apply);
chrome.storage.onChanged.addListener((changes) => {
  apply(Object.fromEntries(Object.entries(changes).map(([name, change]) => [name, change.newValue])));
});
