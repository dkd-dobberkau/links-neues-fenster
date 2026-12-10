import { describe, it, expect } from "vitest";
import { loadBackground, flush } from "./helpers.js";

const OPEN = { type: "open-in-new-window", url: "https://www.dkd.de/de/kontakt/" };
const ASK = { type: "is-opened-by-extension" };

describe("background.js: remembers tabs it opened", () => {
  it("reports a tab opened in a new window as opened by the extension", async () => {
    const bg = await loadBackground({ mode: "window" });
    await bg.send(OPEN, 1);
    const openedTabId = (await bg.browser.windows.create.mock.results[0].value).tabs[0].id;

    expect(await bg.send(ASK, openedTabId)).toBe(true);
    expect(await bg.send(ASK, 1)).toBe(false);
  });

  it("reports a tab opened as new tab as opened by the extension", async () => {
    const bg = await loadBackground({ mode: "tab" });
    await bg.send(OPEN, 1);
    const openedTabId = (await bg.browser.tabs.create.mock.results[0].value).id;

    expect(await bg.send(ASK, openedTabId)).toBe(true);
  });

  it("keeps the list in session storage (survives background restarts)", async () => {
    const bg = await loadBackground({ mode: "tab" });
    await bg.send(OPEN, 1);
    const openedTabId = (await bg.browser.tabs.create.mock.results[0].value).id;

    expect(bg.session.data.openedTabs).toEqual([openedTabId]);
  });

  it("finds the tab via tabs.query if windows.create returns no tabs", async () => {
    const bg = await loadBackground({ mode: "window" });
    bg.browser.windows.create.mockResolvedValueOnce({ id: 7 });
    bg.browser.tabs.query.mockResolvedValueOnce([{ id: 42 }]);
    await bg.send(OPEN, 1);

    expect(bg.browser.tabs.query).toHaveBeenCalledWith({ windowId: 7 });
    expect(await bg.send(ASK, 42)).toBe(true);
  });

  it("forgets a tab when it is closed", async () => {
    const bg = await loadBackground({ mode: "tab" });
    await bg.send(OPEN, 1);
    const openedTabId = (await bg.browser.tabs.create.mock.results[0].value).id;

    await bg.listeners["tabs.onRemoved"](openedTabId);
    await flush();
    expect(await bg.send(ASK, openedTabId)).toBe(false);
  });
});
