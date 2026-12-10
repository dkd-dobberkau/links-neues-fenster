"use strict";

(() => {
  let domains = [];
  const host = location.hostname.replace(/^www\./, "");

  const active = () => domains.some((d) => host === d || host.endsWith("." + d));

  async function load() {
    const res = await browser.storage.local.get("domains");
    domains = res.domains || [];
  }
  load();
  browser.storage.onChanged.addListener(load);

  document.addEventListener(
    "click",
    (e) => {
      if (!active()) return;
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

      // reine Anker-Sprünge auf der gleichen Seite nicht umleiten
      if (
        url.hash &&
        url.origin === location.origin &&
        url.pathname === location.pathname &&
        url.search === location.search
      ) {
        return;
      }

      e.preventDefault();
      e.stopImmediatePropagation();
      browser.runtime.sendMessage({ type: "open-in-new-window", url: url.href });
    },
    true // Capture-Phase, damit Seiten-Handler nicht dazwischenfunken
  );
})();
