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

// Content-Script bittet darum, eine URL in einem neuen Fenster zu öffnen
browser.runtime.onMessage.addListener(async (msg, sender) => {
  if (msg && msg.type === "open-in-new-window" && hostOf(msg.url)) {
    const { mode = "window" } = await browser.storage.local.get("mode");
    if (mode === "tab") {
      return browser.tabs.create({
        url: msg.url,
        openerTabId: sender.tab ? sender.tab.id : undefined,
      });
    }
    return browser.windows.create({ url: msg.url });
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
