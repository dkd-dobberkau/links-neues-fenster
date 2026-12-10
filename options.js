"use strict";

const ta = document.getElementById("domains");
const status = document.getElementById("status");

browser.storage.local.get(["domains", "mode"]).then(({ domains = [], mode = "window" }) => {
  ta.value = domains.join("\n");
  document.querySelector(`input[name="mode"][value="${mode}"]`).checked = true;
});

document.getElementById("save").addEventListener("click", async () => {
  const domains = [
    ...new Set(
      ta.value
        .split("\n")
        .map((s) => s.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, ""))
        .filter(Boolean)
    ),
  ];
  const mode = document.querySelector('input[name="mode"]:checked').value;
  await browser.storage.local.set({ domains, mode });
  ta.value = domains.join("\n");
  status.textContent = "Gespeichert ✓";
  setTimeout(() => (status.textContent = ""), 2000);
});
