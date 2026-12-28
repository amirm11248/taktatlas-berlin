import { chromium } from "playwright-core";
import { preview } from "vite";
import { strict as assert } from "node:assert";
const base = "/taktatlas-berlin/";
const server = await preview({ base, preview: { host: "127.0.0.1", port: 0 } });
const url = server.resolvedUrls.local[0];
assert(url.endsWith(base));
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || "chrome",
});
console.log(browser.version(), base);
try {
  for (const mobile of [false, true]) {
    const context = await browser.newContext({
      locale: mobile ? "de-DE" : "en-GB",
      hasTouch: mobile,
      isMobile: mobile,
      viewport: mobile
        ? { width: 375, height: 812 }
        : { width: 1440, height: 900 },
      permissions: ["clipboard-read", "clipboard-write"],
    });
    const p = await context.newPage();
    const failures = [];
    p.on("pageerror", (e) => failures.push(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400 || !r.url().startsWith(url)) failures.push(r.url());
    });
    const c = await context.newCDPSession(p);
    if (mobile) {
      await c.send("Network.enable");
      await c.send("Network.emulateNetworkConditions", {
        offline: false,
        latency: 80,
        downloadThroughput: 5e6 / 8,
        uploadThroughput: 1e6 / 8,
      });
      await c.send("Emulation.setCPUThrottlingRate", { rate: 3 });
    }
    await p.addInitScript(() => {
      window.metrics = { cls: 0, lcp: 0, longestTask: 0 };
      for (const type of [
        "layout-shift",
        "largest-contentful-paint",
        "longtask",
      ])
        new PerformanceObserver((list) => {
          for (const e of list.getEntries()) {
            if (type === "layout-shift" && !e.hadRecentInput)
              window.metrics.cls += e.value;
            if (type === "largest-contentful-paint")
              window.metrics.lcp = e.startTime;
            if (type === "longtask")
              window.metrics.longestTask = Math.max(
                window.metrics.longestTask,
                e.duration,
              );
          }
        }).observe({ type, buffered: true });
    });
    for (const query of ["", "?view=ranking"]) {
      await p.goto(url + query);
      await p.locator(query ? ".brief output" : ".morning h1").waitFor();
      const ready = await p.evaluate(() => performance.now());
      await p.waitForTimeout(800);
      console.log({
        mobile,
        query,
        ready,
        ...(await p.evaluate(() => window.metrics)),
      });
    }
    const slider = p.locator(".brief input");
    await slider.press("Home");
    const time = await p.evaluate(async () => {
      const start = performance.now();
      const el = document.querySelector(".brief input");
      el.focus();
      const original = document.querySelector(".brief h2").innerText;
      const setter = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      ).set;
      setter.call(el, "1");
      el.dispatchEvent(new Event("input", { bubbles: true }));
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
      return {
        latency: performance.now() - start,
        changed: document.querySelector(".brief h2").innerText !== original,
      };
    });
    assert(time.changed);
    console.log(time);
    await slider.press("End");
    await p.locator(".brief .actions button").nth(1).click();
    const link = await p.evaluate(() => navigator.clipboard.readText());
    const prior = await p.locator(".brief h2").innerText();
    assert(new URL(link).searchParams.has("candidate"));
    await p.goto(link);
    assert.equal(await p.locator(".brief h2").innerText(), prior);
    const choose = p.locator(".decision header button").first();
    if (mobile) await choose.tap();
    else await choose.click();
    await p.locator(".brief h2").filter({ hasText: "256" }).waitFor();
    await p.goBack();
    await p.locator(".brief h2").filter({ hasText: prior }).waitFor();
    await p.goForward();
    await p.locator(".brief h2").filter({ hasText: "256" }).waitFor();
    await p.locator(".brief details").nth(1).locator("summary").click();
    await p
      .locator(".brief details")
      .nth(1)
      .getByText(/Vorn|Leader/)
      .first()
      .waitFor();
    await p.locator(".decision li button").last().click();
    await p.locator(".brief output").filter({ hasText: /\+0 / }).waitFor();
    await p.locator(".decision aside input").fill("Müggelheim");
    assert((await p.locator(".decision li").count()) > 0);
    if (!mobile) {
      await p.evaluate(() => (document.body.style.zoom = "200%"));
      assert(
        await p
          .locator(".decision")
          .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      );
      await p.screenshot({ path: "reports/zoom.png" });
    }
    assert.deepEqual(failures, []);
    await p.route("**/data/map.json", (route) =>
      route.fulfill({ json: { id: "stale" } }),
    );
    await p.goto(url + "?view=ranking");
    await p.locator(".brief .area-row").first().waitFor();
    assert.equal(await p.locator(".brief svg[role=img]").count(), 0);
    await context.close();
  }
} finally {
  await browser.close();
  await server.close();
}
