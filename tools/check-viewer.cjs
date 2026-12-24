// Optional developer check. The villa itself does not use Playwright.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const path = require("node:path");

const villa = pathToFileURL(path.join(__dirname, "../index.html")).href;
const settings = page => page.getByRole("button", { name: "View settings" }).click();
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
    assert.equal(await page.locator("#angle").isVisible(), true);
    assert.equal(await page.locator("#real-camera").isVisible(), false);
    assert.ok(!requests.some(url => url.includes("/src/advanced/")));

    await page.setViewportSize({ width: 980, height: 820 });
    const floors = await page.locator("#floor-views").boundingBox();
    const model = await page.locator("#model").boundingBox();
    assert.ok(floors.y + floors.height <= model.y, "Tablet controls clear the model");
    await page.setViewportSize({ width: 1440, height: 900 });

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

    await page.click("#next");
    assert.equal(await page.inputValue("#angle"), "plan");
    await page.click("#prev");
    const scale = () => page.locator("#scale-line").evaluate(el => el.offsetWidth);
    await frame(page);
    const start = await scale();
    await page.click("#in");
    await frame(page);
    assert.ok(await scale() > start);
    await page.click("#reset");
    await frame(page);
    assert.equal(await scale(), start);
    await page.click("[data-view=first]");
    await page.selectOption("#angle", "plan");
    await settings(page);
    await page.check("#measure");
    await page.waitForSelector("#measure-lines text");
    await page.check("#identify");
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("#settings").isVisible(), false);
    // The centre of a cutaway can be an opening. Sample across the floor.
    const bounds = await page.locator("#model").boundingBox();
    for (const x of [.5,.46,.54,.4,.6,.35,.65]) {
      await page.mouse.move(bounds.x + bounds.width*x, bounds.y + bounds.height*.5);
      await frame(page);
      if (await page.locator("#planning .part-hint").isVisible()) break;
    }
    assert.ok(await page.locator("#planning .part-hint").isVisible());
    assert.ok(!requests.some(url => url.includes("/src/advanced/")));

    await page.click("#view-mode");
    await page.waitForSelector("#real-status", { state: "hidden" });
    assert.ok(await page.locator("#real-camera").isVisible());
    assert.equal(await page.inputValue("#real-camera"), "axon");
    assert.ok(await page.locator("#real-labels .room").count());
    assert.equal(await page.locator("#compare-photo").isVisible(), false);
    await page.selectOption("#real-camera","plan");
    await page.click("[data-view=roof]");
    assert.equal(await page.inputValue("#real-camera"), "plan");
    await page.click("[data-view=villa]");
    assert.equal(await page.inputValue("#real-camera"), "front");
    assert.deepEqual(await page.locator("#real-camera optgroup").evaluateAll(opts => opts.map(o=>o.label)),
      ["Exterior", "Ground floor", "First floor"]);
    assert.ok(await page.evaluate(() => {
      const keys = Array.from(document.getElementById("real-camera").options, option => option.value);
      return new Set(keys).size === keys.length && Object.keys(RajSee.adv.scene.cameras).every(key => keys.includes(key));
    }));
    assert.ok(!requests.some(url => url.includes("/Photos%20Ansal")));
    await page.click("#next");
    assert.equal(await page.inputValue("#real-camera"), "street");
    await page.click("#compare-photo");
    assert.ok(await page.locator(".pair:not(.wipe)").isVisible());
    assert.equal(await page.locator("#reference-view option").count(), 24);
    await page.check("#show-wipe");
    const wipe = page.locator(".pair.wipe");
    for (const key of ["kitchen","edge","balcony"]) {
      await page.selectOption("#reference-view",key);
      assert.equal(await page.inputValue("#real-camera"),key);
      await wipe.locator("img").evaluateAll(images => Promise.all(images.map(img=>img.decode())));
      const rect = await wipe.boundingBox();
      assert.ok(rect.height > 100 && Math.abs(rect.width / rect.height - 4/3) < .01);
    }
    await page.keyboard.press("Escape");
    await page.click("[data-view=ground]");
    assert.equal(await page.inputValue("#real-camera"), "plan");
    await page.click("[data-view=villa]");
    assert.equal(await page.inputValue("#real-camera"), "balcony");
    await page.setViewportSize({ width: 900, height: 640 });
    await page.selectOption("#real-light","16.5");
    await settings(page);
    assert.equal(await page.inputValue("#real-quality"), "detail");
    assert.deepEqual(await page.locator("#real-quality option").allTextContents(), ["High","4K"]);
    await page.selectOption("#season","172");
    await page.selectOption("#real-garden","grass");
    await page.selectOption("#real-quality","ultra");
    const download = page.waitForEvent("download");
    await page.click("#save");
    assert.equal(await (await download).failure(),null);
    assert.ok(await page.locator("#real-canvas").evaluate(el => el.width > el.clientWidth));
    await page.click("#planning-mode");
    await page.close();

    const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
    watch(mobile);
    await mobile.goto(villa);
    await mobile.waitForSelector("#model");
    assert.ok((await mobile.locator("#model").boundingBox()).height > 400);
    await mobile.locator("[data-view=ground]").tap();
    await mobile.locator("#view-mode").tap();
    await mobile.waitForSelector("#real-status", { state: "hidden" });
    assert.equal(await mobile.inputValue("#real-camera"), "plan");
    assert.equal(await mobile.innerText("#camera-name"), "Overhead");
    await mobile.locator("[data-view=villa]").tap();
    for (const [width,height] of [[390,844],[320,568],[568,320],[269,583]]) {
      await mobile.setViewportSize({ width,height });
      await frame(mobile);
      if (width <= 300) {
        assert.ok(await mobile.locator("h1").evaluate(el => el.getBoundingClientRect().height < 30), "The brand stays on one line");
      }
      assert.ok(await mobile.evaluate(() => [".dock", "#floor-views", "header", "#light", "#compare-photo"].every(selector => {
        const rect = document.querySelector(selector).getBoundingClientRect();
        return rect.left >= 0 && rect.top >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight;
      })));
      assert.ok(await mobile.evaluate(() => {
        const light = document.querySelector("#light").getBoundingClientRect();
        const compare = document.querySelector("#compare-photo").getBoundingClientRect();
        return light.right <= compare.left || compare.right <= light.left || light.bottom <= compare.top || compare.bottom <= light.top;
      }), "Daylight and photo comparison controls do not overlap");
      await settings(mobile);
      await mobile.locator('[aria-label="Close settings"]').tap();
    }
    assert.deepEqual(errors, []);
    console.log("Offline viewer, navigation, theme, dimensions, picking, cutaways, camera groups, photo fit, daylight, quality, PNG and mobile passed.");
  } finally {
    await browser.close();
  }
}
check().catch(error => { console.error(error); process.exitCode = 1; });
