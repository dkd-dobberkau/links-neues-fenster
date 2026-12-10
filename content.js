"use strict";

(() => {
  let domains = [];
  // Tabs the extension opened itself behave normally, otherwise every click
  // on the opened page (same domain) would open yet another window.
  let openedByExtension = false;
  const host = location.hostname.replace(/^www\./, "");

  const active = () =>
    !openedByExtension && domains.some((d) => host === d || host.endsWith("." + d));

  async function load() {
    const res = await browser.storage.local.get("domains");
    domains = res.domains || [];
  }
  load();
  browser.storage.onChanged.addListener(load);

  browser.runtime
    .sendMessage({ type: "is-opened-by-extension" })
    .then((answer) => (openedByExtension = answer === true))
    .catch(() => {
      /* Hintergrundskript nicht erreichbar: normal weiterarbeiten */
    });

  const withoutHash = (url) => url.href.split("#")[0];

  /**
   * Links that only jump within the current page, including a bare "#"
   * that pages use for menu toggles and other script-driven buttons.
   */
  function isSamePageLink(a, url) {
    const raw = (a.getAttribute("href") || "").trim();
    if (raw.startsWith("#")) return true;
    return raw.includes("#") && withoutHash(url) === withoutHash(location);
  }

  // Bubbling phase on window: the page's own click handlers run first. If
  // the page handled the click itself (preventDefault), it stays that way.
  window.addEventListener("click", (e) => {
    if (e.defaultPrevented || !active()) return;
    // nur normaler Linksklick; Strg/Shift/Alt/Cmd behalten ihr Standardverhalten
    if (e.button !== 0 || e.ctrlKey || e.shiftKey || e.altKey || e.metaKey) return;

    const el = e.target instanceof Element ? e.target : null;
    const a = el && el.closest("a[href], area[href]");
    if (!a || a.hasAttribute("download")) return;

    let url;
    try {
      url = new URL(a.href, location.href);
    } catch {
      return;
    }
    if (!/^https?:$/.test(url.protocol)) return;
    if (isSamePageLink(a, url)) return;

    e.preventDefault();
    browser.runtime.sendMessage({ type: "open-in-new-window", url: url.href });
  });
})();
