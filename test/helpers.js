// Test helpers: load the extension scripts into isolated environments with
// a mocked `browser` API, so every test starts from a clean state.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { JSDOM, VirtualConsole } from "jsdom";
import { vi } from "vitest";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (file) => readFileSync(root + file, "utf8");

/** Let pending promise callbacks (storage reads, messages) run. */
export const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

/** Simple in-memory stand-in for browser.storage.local / .session. */
function memoryStorage(initial = {}) {
  const data = { ...initial };
  return {
    data,
    get: vi.fn(async (keys) => {
      const list = typeof keys === "string" ? [keys] : keys ?? Object.keys(data);
      return Object.fromEntries(list.filter((k) => k in data).map((k) => [k, data[k]]));
    }),
    set: vi.fn(async (values) => {
      Object.assign(data, values);
    }),
  };
}

/**
 * Load content.js into a fresh JSDOM page.
 * @param {object} options
 * @param {string} options.url - Page URL
 * @param {string} options.body - HTML for <body>
 * @param {string[]} options.domains - Active domains in storage
 * @param {boolean} options.openedByExtension - Background answer for this tab
 */
export async function loadContentScript({
  url = "https://www.dkd.de/de/",
  body = "",
  domains = ["dkd.de"],
  openedByExtension = false,
} = {}) {
  // jsdom cannot navigate; following a link only logs "Not implemented"
  const virtualConsole = new VirtualConsole();
  virtualConsole.on("jsdomError", (error) => {
    if (!String(error.message).includes("Not implemented: navigation")) console.error(error);
  });
  const dom = new JSDOM(`<!DOCTYPE html><body>${body}</body>`, {
    url,
    runScripts: "outside-only",
    virtualConsole,
  });
  const sendMessage = vi.fn(async (msg) =>
    msg.type === "is-opened-by-extension" ? openedByExtension : undefined
  );
  dom.window.browser = {
    storage: { local: memoryStorage({ domains }), onChanged: { addListener: vi.fn() } },
    runtime: { sendMessage },
  };
  dom.window.eval(read("content.js"));
  await flush();

  const click = (selector, init = {}) => {
    const el = dom.window.document.querySelector(selector);
    const event = new dom.window.MouseEvent("click", {
      bubbles: true,
      cancelable: true,
      button: 0,
      ...init,
    });
    el.dispatchEvent(event);
    return event;
  };
  const openRequests = () =>
    sendMessage.mock.calls.map(([msg]) => msg).filter((msg) => msg.type === "open-in-new-window");

  return { dom, window: dom.window, click, openRequests };
}

/**
 * Load background.js into a fresh VM context with a mocked browser API.
 * @param {object} options
 * @param {string} options.mode - "window" or "tab"
 */
export async function loadBackground({ mode = "window" } = {}) {
  const listeners = {};
  const on = (name) => ({ addListener: (fn) => (listeners[name] = fn) });
  let nextId = 100;
  const session = memoryStorage();

  const browser = {
    storage: {
      local: memoryStorage({ domains: ["dkd.de"], mode }),
      session,
      onChanged: on("storage.onChanged"),
    },
    action: {
      onClicked: on("action.onClicked"),
      setBadgeText: vi.fn(async () => {}),
      setBadgeBackgroundColor: vi.fn(async () => {}),
    },
    runtime: { onMessage: on("runtime.onMessage") },
    tabs: {
      create: vi.fn(async () => ({ id: nextId++ })),
      get: vi.fn(async (id) => ({ id, url: "https://www.dkd.de/" })),
      query: vi.fn(async () => []),
      onUpdated: on("tabs.onUpdated"),
      onActivated: on("tabs.onActivated"),
      onRemoved: on("tabs.onRemoved"),
    },
    windows: {
      create: vi.fn(async () => ({ id: 1, tabs: [{ id: nextId++ }] })),
    },
  };

  vm.runInNewContext(read("background.js"), { browser, URL, console });

  /** Send a runtime message as if it came from the given tab. */
  const send = (msg, tabId = 1) => listeners["runtime.onMessage"](msg, { tab: { id: tabId } });

  return { browser, listeners, send, session };
}
