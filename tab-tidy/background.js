const NO_GROUP = chrome.tabGroups.TAB_GROUP_ID_NONE;

function siteOf(tab) {
  const url = tab.pendingUrl || tab.url || '';
  if (!/^https?:/.test(url)) return null;
  return new URL(url).hostname.replace(/^www\./, '');
}

// Only touches normal websites in the clicked window. Pinned tabs, tabs playing
// sound, and groups you made yourself are left alone.
async function tidy(windowId) {
  const groups = await chrome.tabGroups.query({ windowId });
  const titles = new Map(groups.map((group) => [group.id, group.title]));
  const tabs = (await chrome.tabs.query({ windowId })).filter((tab) => {
    const site = siteOf(tab);
    return site && !tab.pinned && (tab.groupId === NO_GROUP || titles.get(tab.groupId) === site);
  });

  // Duplicates need exactly the same address. The tab you are on always stays.
  const kept = new Map();
  const extra = [];
  for (const tab of [...tabs].sort((a, b) => b.active - a.active)) {
    const url = tab.pendingUrl || tab.url;
    if (kept.has(url) && !tab.audible) extra.push(tab.id);
    else kept.set(url, tab);
  }
  if (extra.length) await chrome.tabs.remove(extra);

  const sites = new Map();
  for (const tab of tabs) {
    if (extra.includes(tab.id)) continue;
    const site = siteOf(tab);
    sites.set(site, [...(sites.get(site) || []), tab]);
  }
  for (const [site, members] of sites) {
    const loose = members.filter((tab) => tab.groupId === NO_GROUP).map((tab) => tab.id);
    const existing = members.find((tab) => tab.groupId !== NO_GROUP)?.groupId;
    if (!loose.length || (existing === undefined && loose.length < 2)) continue;
    if (existing !== undefined) {
      await chrome.tabs.group({ groupId: existing, tabIds: loose });
    } else {
      const groupId = await chrome.tabs.group({ createProperties: { windowId }, tabIds: loose });
      await chrome.tabGroups.update(groupId, { title: site });
    }
  }
}

chrome.action.onClicked.addListener((tab) => tidy(tab.windowId));
