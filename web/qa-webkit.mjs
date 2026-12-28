import { webkit, devices } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";

const server = await preview({
  base: "/taktatlas-berlin/",
  preview: { host: "127.0.0.1", port: 0 },
});
const browser = await webkit.launch();
try {
  const page = await browser.newPage({
    ...devices["iPhone 13"],
    locale: "de-DE",
    reducedMotion: "reduce",
    colorScheme: "dark",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  const url = server.resolvedUrls.local[0];
  await page.goto(url);
  await page.locator(".opening .jump").tap();
  const brief = page.locator(".brief");
  await brief.locator("output").waitFor();
  assert.match(await brief.locator("h2").innerText(), /395.*08:11/);
  const slider = brief.getByRole("slider", { name: "Zusätzliche Abfahrt" });
  await slider.press("End");
  assert(new URL(page.url()).searchParams.has("candidate"));
  await brief.getByRole("button", { name: "Fahrplan", exact: true }).tap();
  assert.equal(await brief.locator("[data-changed=true]").count(), 0);
  await page.goto(url + "?view=map&day=sun&metric=deadline");
  await page.locator(".legend-bins").waitFor();
  assert.equal(await page.locator(".legend-bins small").count(), 5);
  for (const selector of [".workspace", ".mapbox", ".panel"]) {
    assert(
      await page
        .locator(selector)
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      selector,
    );
  }
  assert.deepEqual(errors, []);
  console.log(
    "WebKit",
    browser.version(),
    "iPhone 13 emulation, dark German, ranking and Sunday map passed",
  );
} finally {
  await browser.close();
  await server.close();
}
