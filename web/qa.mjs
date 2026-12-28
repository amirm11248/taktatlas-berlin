import { chromium } from "playwright-core";
import { AxeBuilder } from "@axe-core/playwright";
import { readFile, mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
import { preview } from "vite";
const service = await preview({ preview: { host: "127.0.0.1", port: 0 } });
const url = process.env.TAKTATLAS_TEST_URL || service.resolvedUrls.local[0];
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || "chrome",
});
const study = JSON.parse(await readFile("public/data/study.json"));
const errors = [];
await mkdir("reports", { recursive: true });
async function run(width, height, locale) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    locale,
    colorScheme: width === 375 ? "dark" : "light",
    reducedMotion: "reduce",
    acceptDownloads: true,
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(process.env.TAKTATLAS_TEST_URL ? 20000 : 10000);
  p.on("pageerror", (e) => errors.push(String(e)));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  p.on("response", (r) => {
    if (!r.ok() && r.status() >= 400) errors.push([r.status(), r.url()]);
  });
  const screenshot = async (view) => {
    await p.waitForTimeout(260);
    await p.screenshot({
      path: "reports/" + width + "-" + view + ".png",
      fullPage: true,
    });
  };
  const check = async (title) => {
    const r = await new AxeBuilder({ page: p }).analyze();
    if (r.violations.length)
      errors.push([
        title,
        ...r.violations.map((v) => [v.id, v.nodes[0].html.slice(0, 130)]),
      ]);
  };
  const click = (s) => p.locator(s).first().click();
  const text = (s) => p.locator(s).first().innerText();
  await p.goto(url, { waitUntil: "networkidle" });
  assert.equal(
    await p.locator("html").getAttribute("lang"),
    locale.startsWith("de") ? "de" : "en",
  );
  assert((await p.title()).includes("Taktatlas Berlin"));
  assert.equal(await p.locator(".morning h1").count(), 1);
  assert.equal(await p.locator(".rank-row").count(), 0);
  assert.equal(await p.locator(".outcome figure a").count(), 4);
  assert.equal(
    await p
      .locator(".morning")
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
    true,
  );
  await p.keyboard.press("Tab");
  assert(await p.locator("a.skip:focus").count());
  await p.keyboard.press("Enter");
  assert(await p.locator("main:focus").count());
  await p.evaluate(() => window.scrollTo(0, 0));
  await screenshot("overview");
  if ([375, 1440].includes(width)) await check("story");
  if (width === 375) {
    await p.emulateMedia({ reducedMotion: "no-preference" });
    await p.locator(".morning:not(.still)").waitFor();
  }
  await click(".opening .jump");
  await p.locator(".brief output").waitFor();
  assert.match(await text(".brief h2"), /395.*08:11/);
  await p.locator(".decision aside input").fill("Muggelheim");
  assert((await p.locator(".decision li").count()) > 0);
  await p.locator(".decision aside input").fill("");
  await screenshot("objectives");
  await check("objectives");
  for (const [j, l] of ["256", "395", "395", "353"].entries()) {
    await p.locator(".decision header button").nth(j).click();
    await p.waitForFunction(
      (line) =>
        document.querySelector(".brief h2")?.textContent.startsWith(line),
      l,
    );
  }
  await p.locator(".filters select").last().selectOption("Pankow");
  await p.locator(".filters select").first().selectOption("20270107");
  await p.locator(".brief input").press("Home");
  const before = await text(".brief h2");
  await p.reload();
  assert.equal(await text(".brief h2"), before);
  await p.locator(".brief .choices button").first().click();
  assert.equal(await p.locator(".brief [data-changed=true]").count(), 0);
  await p.locator(".brief .actions button").first().click();
  await p.locator(".decision aside input").fill("no-such-line");
  assert.equal(await p.locator(".decision li").count(), 0);
  assert(
    await p.evaluate(
      () =>
        document.querySelector(".decision").scrollWidth <=
        document.querySelector(".decision").clientWidth,
    ),
  );
  await p.goto(url + "?view=ranking&legacy=1&simulate=1");
  await p.locator(".sim-readout").waitFor();
  assert.match(await text(".sim-total strong"), /4[.,]821/);
  assert.equal(await p.locator(".zone-key").count(), 4);
  assert.equal(await p.locator(".tests li").count(), 5);
  assert.equal(await p.locator(".study-zone[data-changed=true]").count(), 4);
  assert.match(await text(".sim-readout strong"), /93[.,]95/);
  assert.equal(await p.locator(".destinations tbody tr").count(), 5);
  assert.match(await text(".destinations tbody tr:last-child"), /2[.,]171/);
  assert.equal(await p.locator(".sim-walk time").count(), 3);
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await screenshot("simulation");
  if ([375, 1440].includes(width)) await check("simulation");
  await click(".sim-visual .priority button:first-child");
  assert.match(await text(".sim-readout strong"), /92[.,]44/);
  assert.equal(await p.locator(".study-zone[data-changed=true]").count(), 0);
  await click(".zone-key:nth-last-child(2)");
  assert.match(await text(".sim-readout b"), /Nibelungenviertel/);
  await click(".fit-route");
  await p.locator(".rail input").press("Home");
  assert.match(await text(".sim-total strong"), /2[.,]495/);
  await click(".reset-time");
  await p.locator(".sim-controls select").selectOption("169");
  assert.match(await text(".sim-total strong"), /4[.,]010/);
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await p.locator(".sim-controls select").selectOption("256");
  await click(".sim-heading a");
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.locator(".rank-row").first().waitFor();
  assert.equal(new URL(p.url()).searchParams.get("view"), "ranking");
  assert.equal(await p.locator(".rank-row").count(), 6);
  assert.equal(await p.locator(".morning").count(), 0);
  await click(".priority button:last-child");
  assert.match(await text(".top-result"), /137[.,]392/);
  assert.match(await p.locator(".rank-row").nth(1).innerText(), /169/);
  assert.equal(new URL(p.url()).searchParams.get("focus"), "limited");
  await p.locator(".tools select").selectOption("Steglitz-Zehlendorf");
  assert.match(await text(".rank-row"), /112/);
  if (width === 375 || width === 1440) await check("priority");
  await click(".sim-intro");
  await p.locator(".sim-readout").waitFor();
  assert.equal(await p.locator(".sim-controls select").inputValue(), "112");
  assert.equal(new URL(p.url()).searchParams.get("focus"), "limited");
  await click(".sim-heading a");
  await click(".priority button:first-child");
  await p.locator(".tools select").selectOption("Lichtenberg");
  assert.equal(await p.locator(".tools select").inputValue(), "Lichtenberg");
  await p.locator(".tools select").selectOption("Steglitz-Zehlendorf");
  assert.match(await text(".top-result"), /3[.,]449/);
  assert.match(await text(".rank-row"), /101/);
  if (width <= 860) await click(".rank-row");
  assert.equal(await text(".rail output"), "07:15");
  await p.locator(".proposal input").press("Home");
  const minute = await text(".rail output");
  await click(".share-time");
  const shared = await p.evaluate(() => navigator.clipboard.readText());
  assert.equal(new URL(shared).searchParams.get("time"), minute);
  await p.goto(shared);
  assert.equal(await text(".rail output"), minute);
  assert.equal(
    await p.locator(".tools select").inputValue(),
    "Steglitz-Zehlendorf",
  );
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    true,
  );
  await p.locator(".tools select").selectOption("");
  await p.mouse.move(0, 0);
  await screenshot("lines");
  if (width <= 860) await click(".rank-row");
  const visible = ".proposal:visible ";
  assert.equal(await text(visible + "output"), "06:50");
  assert.equal(await p.locator(".minutes i").count(), 13);
  assert(
    await p
      .locator(".minutes")
      .evaluate(
        (el) =>
          el.getBoundingClientRect().bottom <
          el.parentElement.getBoundingClientRect().top,
      ),
  );
  if ([375, 1440].includes(width)) await check("overview");
  await p.locator(visible + "input").press("Home");
  assert.equal(await text(visible + "output"), "06:48");
  assert.match(await text(visible + ".estimate strong"), /2[.,]495/);
  await click(visible + ".estimate button");
  assert.equal(await text(visible + "output"), "06:50");
  await click(visible + "summary");
  assert.equal(await p.locator(visible + "details a").count(), 4);
  await screenshot("ranking");
  await click(".load-lines");
  assert.equal(await p.locator(".rank-row").count(), 16);
  await p.locator(".route-list label input").fill("no-such-bus");
  assert.equal(await p.locator(".rank-row").count(), 0);
  await p.locator(".route-list label input").fill("Muggelheim");
  await click(".rank-row");
  assert.match(await text(visible + "header"), /169/);
  await click(visible + "summary");
  await click(visible + "details a");
  assert.equal(await text(".place strong"), "Müggelheim");
  await click(".place button");
  assert.equal(await text(".place strong"), "Berlin");
  await p.locator(".viewport").waitFor();
  await p.locator(".loading").waitFor({ state: "hidden" });
  assert.equal(await p.locator(".bars button").count(), 24);
  assert.equal(await p.locator(".loading").count(), 0);
  const boxes = await p.evaluate(() =>
    [".modes", ".zoom", ".legend", ".view", ".search"].map((s) =>
      document.querySelector(s).getBoundingClientRect().toJSON(),
    ),
  );
  for (const [i, a] of boxes.entries()) {
    assert(a.x >= 0 && a.right <= width + 1, JSON.stringify(a));
    for (const b of boxes.slice(i + 1))
      assert(
        a.bottom <= b.y || b.bottom <= a.y || b.right <= a.x || a.right <= b.x,
        JSON.stringify([width, a, b]),
      );
  }
  if (width === 1440) {
    const background = () =>
      p.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const light = await background();
    await p.emulateMedia({ colorScheme: "dark" });
    await p.waitForSelector('html[data-theme="dark"]');
    assert.notEqual(await background(), light);
    await check("dark map");
    await p.emulateMedia({ colorScheme: "light" });
    await p.waitForSelector('html[data-theme="light"]');
    assert.equal(await background(), light);
  }
  await screenshot("home");
  if ([375, 1440].includes(width)) await check("main");
  await click(".lang button:last-child");
  assert.match(await text(".access-gap"), /137,392/);
  await click(".days button:last-child");
  assert.match(await text(".access-gap"), /524,801/);
  assert.equal(await p.locator(".access-gap a").count(), 0);
  assert.equal(await text(".takeaway strong"), "93 in 100");
  await click(".days button:first-child");
  assert.equal(await text(".takeaway strong"), "98 in 100");
  await click(".extra-map summary");
  if (width > 860) {
    const results = p.locator(".panel");
    const map = p.locator(".mapbox");
    await results.evaluate((el) => el.scrollTo(0, 0));
    const bounds = await map.boundingBox();
    assert.equal(bounds.y + bounds.height, height);
    await p.mouse.move(bounds.x / 2, height / 2);
    await p.mouse.wheel(0, height);
    await p.waitForFunction(
      () => document.querySelector(".panel").scrollTop > 0,
    );
    assert.equal(await p.evaluate(() => window.scrollY), 0);
    assert.deepEqual(await map.boundingBox(), bounds);
  }
  await p.locator(".bars button").first().focus();
  await p.keyboard.press("ArrowRight");
  assert((await text(".chartlabel")).includes("06:35"));
  await click(".more");
  assert((await text(".coverage")).includes("3,897,829"));
  await click(".more");
  await click(".extra-map summary");
  await p.locator(".viewport").scrollIntoViewIfNeeded();
  await click(".zoom button");
  await click(".zoom button:last-child");
  const b = await p.locator(".viewport").boundingBox();
  await p.mouse.click(b.x + b.width * 0.5, b.y + b.height * 0.48);
  await p.waitForFunction(
    () => new URL(location.href).searchParams.get("area") !== "Berlin",
  );
  await click(".zoom button:last-child");
  await p.locator(".search input").fill("mahlsdorf nord");
  await p.keyboard.press("Escape");
  assert(await p.locator(".search input:focus").count());
  assert.equal(await p.locator("#matches").count(), 0);
  await p.keyboard.press("ArrowDown");
  if (width === 1440) await check("search suggestions");
  await p.keyboard.press("Enter");
  assert.equal(await text(".place strong"), "Mahlsdorf Nord");
  await click(".place .icon");
  assert(
    (await p.evaluate(() => navigator.clipboard.readText())).includes(
      "10400938",
    ),
  );
  await click('[data-value="1"]');
  assert.equal(await text(".takeaway strong"), "70 in 100");
  await click('[data-value="2"]');
  assert.equal(await text(".takeaway strong"), "17,403");
  await p.reload({ waitUntil: "networkidle" });
  assert.equal(await p.locator("html").getAttribute("lang"), "en");
  assert.equal(await text(".place strong"), "Mahlsdorf Nord");
  await screenshot("work");
  await click(".view button:last-child");
  assert.equal(await p.locator("tbody tr").count(), 542);
  await p.locator(".search input").fill("nothing-matches-this");
  assert.equal(await p.locator("tbody tr").count(), 0);
  await p.locator(".search input").fill("pankow");
  await click("thead button");
  if (width === 1440) await check("table");
  await click("tbody button");
  await click('nav a[href="?view=ranking"]');
  await p.locator(".brief").waitFor();
  await click("nav a:last-child");
  await p.locator(".prose").waitFor();
  if (width === 1440) await check("method");
  await screenshot("method");
  await click(".files summary");
  await click(".prose > details:last-child summary");
  if (width === 375 || width === 1440)
    await check("open downloads and sources");
  const files = await p
    .locator(".story a[download]")
    .evaluateAll((els) => els.map((e) => e.href));
  assert(files.some((file) => file.endsWith("/taktatlas-source.zip")));
  assert(files.some((file) => file.endsWith("/departures.csv")));
  assert.equal(await p.locator(".pilot-study dt").count(), 3);
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  assert(files.length >= 10);
  for (const file of files) assert((await ctx.request.get(file)).ok(), file);
  await click("nav a:first-child");
  await p.locator(".morning").waitFor();
  if (width === 1440) {
    await p.goto(
      new URL("?area=12400618&metric=schools&day=tue&view=trip", url).href,
    );
    await p.locator(".brief").waitFor();
    assert.equal(new URL(p.url()).search, "?view=ranking");
    await p.goto(
      new URL("?area=09401635&metric=rate&day=tue&view=map", url).href,
      { waitUntil: "networkidle" },
    );
    assert.deepEqual(
      await p
        .locator(".local-comparison strong")
        .evaluateAll((els) => els.map((el) => el.innerText)),
      ["61 in 100", "98 in 100"],
    );
    assert((await text(".finding h2")).includes("harder"));
    for (const [i, example] of ["7:15", "8:00", "7:45"].entries()) {
      await click('[data-value="' + i + '"]');
      assert((await text(".intro p")).includes(example));
      assert.equal(
        await text(".local-comparison strong"),
        await text(".takeaway strong"),
      );
    }
  }
  const toggle = p.locator(".theme-switch");
  const original = width === 375 ? "dark" : "light";
  const chosen = original === "light" ? "dark" : "light";
  await toggle.press("Enter");
  await p.waitForSelector('html[data-theme="' + chosen + '"]');
  await p.reload();
  await toggle.waitFor();
  assert.equal(await p.locator("html").getAttribute("data-theme"), chosen);
  await toggle.click();
  await p.waitForSelector('html[data-theme="' + original + '"]');
  await ctx.close();
  console.log("Passed", width, height, locale);
}
try {
  for (const [w, h, l] of [
    [1440, 900, "en-GB"],
    [375, 812, "de-DE"],
    [768, 1024, "de-DE"],
    [1024, 768, "en-US"],
    [1280, 720, "de-DE"],
    [320, 700, "fr-FR"],
  ])
    await run(w, h, l);
  for (const target of ["study", "map"]) {
    const p = await browser.newPage();
    await p.route("**/data/" + target + ".json", (route) =>
      route.fulfill({ json: { id: "stale" } }),
    );
    await p.goto(target === "map" ? url + "?view=map" : url);
    await p
      .getByText(
        target === "study"
          ? "Study data unavailable."
          : "Map unavailable. Open the list.",
      )
      .waitFor({ timeout: 5000 });
    if (target === "map") {
      await p.locator(".view button:last-child").click();
      assert.equal(await p.locator("tbody tr").count(), 542);
    }
    await p.close();
  }
  const fallback = await browser.newPage();
  await fallback.route("**/v2/manifest.json", (route) =>
    route.fulfill({ json: { id: "stale" } }),
  );
  await fallback.goto(url + "?view=ranking");
  await fallback
    .getByText("Data version unavailable.", { exact: false })
    .first()
    .waitFor();
  await fallback.close();
  assert.deepEqual(errors, []);
  console.log(
    "No script, HTTP, console or automated accessibility errors. Invalid study and stale map rejected.",
  );
} finally {
  console.log("Errors:", JSON.stringify(errors));
  await browser.close();
  await service.close();
}
