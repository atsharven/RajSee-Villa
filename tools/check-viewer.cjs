// Optional developer check. The villa itself does not use Playwright.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const path = require("node:path");

const villa = pathToFileURL(path.join(__dirname, "../index.html")).href;
const panel = (page, name) => page.getByRole("button", { name, exact: true });
const frame = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));

async function check() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
    args: ["--enable-unsafe-swiftshader"]
  });
  const errors = [];
  const requests = [];
  function watch(page) {
    page.on("pageerror", error => errors.push(error.message));
    page.on("request", request => {
      requests.push(request.url());
      if (/^https?:/.test(request.url())) errors.push("Unexpected network request");
    });
  }
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    watch(page);
    await page.goto(villa);
    await page.waitForSelector("#model");
    assert.equal(await page.locator("#model-inspector").isVisible(), false);
    assert.equal(await page.locator("#angle").isVisible(), true);
    assert.equal(await page.locator("#real-camera").isVisible(), false);
    assert.ok(!requests.some(url => url.includes("/src/advanced/")));

    const theme = page.getByRole("switch", { name: "Dark mode" });
    const thumb = theme.locator(".theme-thumb");
    const lightPosition = (await thumb.boundingBox()).x;
    await theme.focus();
    await page.keyboard.press("Space");
    assert.equal(await theme.getAttribute("aria-checked"), "true");
    assert.equal(await page.locator("html").getAttribute("data-theme"), "dark");
    await page.waitForFunction(x => document.querySelector(".theme-thumb").getBoundingClientRect().x > x + 15, lightPosition);
    await page.reload();
    assert.equal(await theme.getAttribute("aria-checked"), "true");
    await theme.focus();
    await page.keyboard.press("Enter");
    assert.equal(await theme.getAttribute("aria-checked"), "false");

    await page.locator(".files-menu summary").click();
    await page.getByRole("link", { name: "Original plan" }).focus();
    await page.keyboard.press("Escape");
    assert.equal(await page.locator(".files-menu").getAttribute("open"), null);

    await page.click("[data-view=first]");
    await page.selectOption("#angle", "plan");
    await panel(page, "Review").click();
    await page.locator(".display-settings summary").click();
    await page.check("#measure");
    await page.waitForSelector("#measure-lines text");
    await page.click("#overlay");
    await page.selectOption("#sheet-level", "roof");
    await page.waitForSelector(".sheet svg image[href='assets/plan-roof.png']", { state: "attached" });
    await page.keyboard.press("Escape");
    await page.click("[data-view=villa]");

    await panel(page, "Design").click();
    await page.click("[data-palette=ajmer]");
    assert.equal(await page.inputValue("#finish"), "ajmer");
    assert.equal(await page.locator("[data-palette=ajmer] .palette-colors i").count(), 4);
    await panel(page, "Daylight").click();
    await page.click("#daylight-real");
    await page.waitForFunction(() => document.querySelector("#real-status").hidden || !document.querySelector("#real-retry").hidden);
    assert.equal(await page.locator("#real-status").isVisible(), false, await page.locator("#real-status").textContent());
    assert.equal(await page.locator("#angle").isVisible(), false);
    assert.equal(await page.locator("#real-camera optgroup").count(), 3);
    assert.equal(await page.inputValue("#real-quality"), "detail");
    assert.deepEqual(await page.locator("#real-quality option").allTextContents(), ["High", "4K"]);
    await page.selectOption("#real-quality", "ultra");
    await page.selectOption("#real-quality", "detail");

    await panel(page, "Review").click();
    await page.click("#compare-photo");
    await page.click("#fit-views button:first-child");
    const wipe = page.locator(".pair.wipe");
    await wipe.waitFor();
    assert.ok((await wipe.boundingBox()).height > 100);
    await page.keyboard.press("Escape");

    for (const key of ["edge","balcony"]) {
      await page.selectOption("#real-camera", key);
      await page.click("#compare-photo");
      await wipe.waitFor();
      await wipe.locator("img").evaluateAll(images => Promise.all(images.map(img=>img.decode())));
      const frameBox = await wipe.boundingBox();
      assert.ok(Math.abs(frameBox.width / frameBox.height - 4/3) < .01);
      await page.keyboard.press("Escape");
      assert.equal(await page.inputValue("#real-camera"), key);
    }

    await page.selectOption("#real-camera", "entry");
    await panel(page, "Design").click();
    await page.selectOption("#variant", "side");
    await frame(page);
    const canvas = page.locator("#real-canvas"), box = await canvas.boundingBox();
    const center = { x: box.width * .69, y: box.height * .45 };
    const hit = await canvas.evaluate(async (el, center) => {
      const bound = el.getBoundingClientRect();
      const hint = el.parentElement.querySelector(".part-hint");
      for (let radius = 0; radius <= .23; radius += .025) {
        for (const dx of [0, -radius, radius]) for (const dy of [0, -radius, radius]) {
          const x = center.x + dx * bound.width, y = center.y + dy * bound.height;
          el.dispatchEvent(new PointerEvent("pointermove", { clientX: bound.left + x, clientY: bound.top + y }));
          await new Promise(requestAnimationFrame);
          if (!hint.hidden && /granite separating pier/.test(hint.textContent)) return { x, y };
        }
      }
    }, center);
    assert.ok(hit, "entrance granite separating pier is pickable");
    await canvas.click({ position: hit });
    await page.click("#picked-part");
    assert.match(await page.innerText("#evidence"), /granite separating pier/);
    await page.click("#edit-picked");
    await page.click('[aria-label="Warm pearl granite"]');
    assert.equal(await page.innerText("#real-hex"), "#B9A58E");

    await panel(page, "Review").click();
    await page.click("#compare-layout");
    const download = page.waitForEvent("download");
    await page.click("#export-pair");
    assert.equal(await (await download).failure(), null);
    await page.keyboard.press("Escape");
    await page.locator(".configuration summary").click();
    await page.fill("#config-name", "Hall study");
    await page.click("#config-save");
    await page.click("#planning-mode");
    await page.click("[data-view=roof]");
    await page.click("#config-load");
    assert.equal(await page.locator("[data-view=villa]").getAttribute("aria-pressed"), "true");
    assert.equal(await page.inputValue("#finish"), "ajmer");
    await page.evaluate(() => {
      const key = "rajsee.configurations.v1";
      const saved = JSON.parse(localStorage.getItem(key));
      saved["Old Balanced"] = { ...saved["Hall study"], fields: { ...saved["Hall study"].fields, "real-quality": "balanced" } };
      saved["Old 4K"] = { ...saved["Hall study"], fields: { ...saved["Hall study"].fields, "real-quality": "ultra" } };
      localStorage.setItem(key, JSON.stringify(saved));
    });
    await page.reload();
    await panel(page, "Review").click();
    await page.locator(".configuration summary").click();
    await page.selectOption("#config-list", "Old 4K");
    await page.click("#config-load");
    assert.equal(await page.inputValue("#real-quality"), "ultra");
    await page.selectOption("#config-list", "Old Balanced");
    await page.click("#config-load");
    assert.equal(await page.inputValue("#real-quality"), "detail");

    const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
    watch(mobile);
    await mobile.goto(villa);
    await mobile.waitForSelector("#model");
    assert.equal(await mobile.inputValue("#real-quality"), "detail");
    assert.ok((await mobile.locator("#model").boundingBox()).height > 400);
    await mobile.locator("[data-view=ground]").tap();
    await mobile.selectOption("#angle", "plan");
    await panel(mobile, "Design").tap();
    const drawer = await mobile.locator("#model-inspector").boundingBox();
    const viewport = await mobile.locator("#model").boundingBox();
    assert.ok(viewport.height > 180 && viewport.y + viewport.height <= drawer.y);
    await mobile.locator("#close-inspector").tap();
    assert.ok(await mobile.evaluate(() => document.body.scrollWidth <= innerWidth));
    await mobile.setViewportSize({ width: 320, height: 568 });
    await panel(mobile, "Design").tap();
    await frame(mobile);
    assert.ok((await mobile.locator("#model").boundingBox()).height > 140);
    assert.ok(await mobile.evaluate(() => document.documentElement.scrollHeight <= innerHeight));
    await mobile.locator("#close-inspector").tap();
    assert.ok(await mobile.locator("#angle").isVisible());
    assert.deepEqual(errors, []);
    console.log("Offline viewer, keyboard theme, dimensions, camera groups, photo fit, picking, swatches, saved configurations, export and phone layout passed.");
  } finally {
    await browser.close();
  }
}
check().catch(error => { console.error(error); process.exitCode = 1; });
