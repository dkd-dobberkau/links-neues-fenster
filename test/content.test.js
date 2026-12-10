import { describe, it, expect } from "vitest";
import { loadContentScript } from "./helpers.js";

const PAGE = "https://www.dkd.de/de/";

describe("content.js: normal links on an active domain", () => {
  it("opens a same-site link in a new window", async () => {
    const page = await loadContentScript({ body: '<a id="l" href="/de/kontakt/">Kontakt</a>' });
    const event = page.click("#l");
    expect(event.defaultPrevented).toBe(true);
    expect(page.openRequests()).toEqual([
      { type: "open-in-new-window", url: "https://www.dkd.de/de/kontakt/" },
    ]);
  });

  it("does nothing on a domain that is not active", async () => {
    const page = await loadContentScript({
      url: "https://example.org/",
      body: '<a id="l" href="/x">x</a>',
    });
    expect(page.click("#l").defaultPrevented).toBe(false);
    expect(page.openRequests()).toEqual([]);
  });

  it("leaves modifier clicks alone", async () => {
    const page = await loadContentScript({ body: '<a id="l" href="/de/kontakt/">Kontakt</a>' });
    page.click("#l", { ctrlKey: true });
    page.click("#l", { metaKey: true });
    page.click("#l", { shiftKey: true });
    expect(page.openRequests()).toEqual([]);
  });
});

describe("content.js: same-page links", () => {
  // dkd.de navigation: <a class="navigation-item__toggle-state" href="#">
  it('does not redirect href="#" (menu toggles)', async () => {
    const page = await loadContentScript({
      body: '<a id="l" class="navigation-item__toggle-state" href="#">Open Second level</a>',
    });
    page.click("#l");
    expect(page.openRequests()).toEqual([]);
  });

  it("does not redirect anchors on the same page", async () => {
    const page = await loadContentScript({ body: '<a id="l" href="#kontakt">Kontakt</a>' });
    page.click("#l");
    expect(page.openRequests()).toEqual([]);
  });

  it("does not redirect a full URL to the same page with a fragment", async () => {
    const page = await loadContentScript({ body: `<a id="l" href="${PAGE}#top">Top</a>` });
    page.click("#l");
    expect(page.openRequests()).toEqual([]);
  });
});

describe("content.js: links handled by the page itself", () => {
  it("lets the page's own click handler run", async () => {
    const page = await loadContentScript({ body: '<a id="l" href="/de/barrierefreiheit/">A11y</a>' });
    let handled = false;
    page.window.document.querySelector("#l").addEventListener("click", () => (handled = true));
    page.click("#l");
    expect(handled).toBe(true);
  });

  it("does not redirect when the page already called preventDefault", async () => {
    const page = await loadContentScript({ body: '<a id="l" href="/de/barrierefreiheit/">A11y</a>' });
    page.window.document
      .querySelector("#l")
      .addEventListener("click", (e) => e.preventDefault());
    page.click("#l");
    expect(page.openRequests()).toEqual([]);
  });
});

describe("content.js: tabs opened by the extension", () => {
  it("does not redirect clicks in a tab the extension opened", async () => {
    const page = await loadContentScript({
      body: '<a id="l" href="/de/kontakt/">Kontakt</a>',
      openedByExtension: true,
    });
    const event = page.click("#l");
    expect(event.defaultPrevented).toBe(false);
    expect(page.openRequests()).toEqual([]);
  });
});
