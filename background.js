"use strict";

async function getDomains() {
  const { domains = [] } = await browser.storage.local.get("domains");
  return domains;
}

function hostOf(url) {
  try {
    const u = new URL(url);
    return /^https?:$/.test(u.protocol) ? u.hostname.replace(/^www\./, "") : null;
  } catch {
    return null;
  }
}

function isActive(domains, host) {
  return domains.some((d) => host === d || host.endsWith("." + d));
}

async function updateBadge(tabId, url) {
  const host = hostOf(url || "");
  const domains = await getDomains();
  const on = host && isActive(domains, host);
  try {
    await browser.action.setBadgeText({ tabId, text: on ? "ON" : "" });
    await browser.action.setBadgeBackgroundColor({ tabId, color: "#2e7d32" });
  } catch {
    /* Tab existiert nicht mehr */
  }
}

// Klick auf das Toolbar-Icon: aktuelle Domain ein-/ausschalten
browser.action.onClicked.addListener(async (tab) => {
  const host = hostOf(tab.url);
  if (!host) return;
  let domains = await getDomains();
  if (isActive(domains, host)) {
    domains = domains.filter((d) => !(host === d || host.endsWith("." + d)));
  } else {
    domains.push(host);
  }
  await browser.storage.local.set({ domains });
});

// Tabs, die die Erweiterung selbst geöffnet hat. Dort bleibt sie inaktiv,
// sonst würde jeder Klick auf der geöffneten Seite (gleiche Domain) wieder
// ein neues Fenster öffnen. storage.session übersteht Neustarts des
// Hintergrundskripts und wird beim Beenden von Firefox geleert.
async function getOpenedTabs() {
  const { openedTabs = [] } = await browser.storage.session.get("openedTabs");
  return openedTabs;
}

async function rememberOpenedTab(tabId) {
  if (tabId === undefined) return;
  const openedTabs = await getOpenedTabs();
  await browser.storage.session.set({ openedTabs: [...openedTabs, tabId] });
}

async function openUrl(url, sender) {
  const { mode = "window" } = await browser.storage.local.get("mode");
  if (mode === "tab") {
    const tab = await browser.tabs.create({
      url,
      openerTabId: sender.tab ? sender.tab.id : undefined,
    });
    await rememberOpenedTab(tab.id);
    return;
  }
  const win = await browser.windows.create({ url });
  const tabs = win.tabs && win.tabs.length ? win.tabs : await browser.tabs.query({ windowId: win.id });
  await rememberOpenedTab(tabs[0] ? tabs[0].id : undefined);
}

browser.runtime.onMessage.addListener(async (msg, sender) => {
  if (!msg) return;
  // Content-Script bittet darum, eine URL in einem neuen Fenster/Tab zu öffnen
  if (msg.type === "open-in-new-window" && hostOf(msg.url)) {
    return openUrl(msg.url, sender);
  }
  // Content-Script fragt, ob sein Tab von der Erweiterung geöffnet wurde
  if (msg.type === "is-opened-by-extension") {
    const tabId = sender.tab ? sender.tab.id : undefined;
    return (await getOpenedTabs()).includes(tabId);
  }
});

browser.tabs.onRemoved.addListener(async (tabId) => {
  const openedTabs = await getOpenedTabs();
  if (openedTabs.includes(tabId)) {
    await browser.storage.session.set({ openedTabs: openedTabs.filter((id) => id !== tabId) });
  }
});

// Badge aktuell halten
browser.tabs.onUpdated.addListener((tabId, info, tab) => {
  if (info.url || info.status === "complete") updateBadge(tabId, tab.url);
});
browser.tabs.onActivated.addListener(async ({ tabId }) => {
  const tab = await browser.tabs.get(tabId);
  updateBadge(tabId, tab.url);
});
browser.storage.onChanged.addListener(async () => {
  const tabs = await browser.tabs.query({});
  for (const t of tabs) updateBadge(t.id, t.url);
});
