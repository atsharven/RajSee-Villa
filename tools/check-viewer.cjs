// Optional developer check. The villa itself does not use Playwright.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const path = require("node:path");

async function check() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
    args: ["--enable-unsafe-swiftshader"]
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("request", request => {
      if (/^https?:/.test(request.url())) errors.push("Unexpected network request");
    });
    await page.goto(pathToFileURL(path.join(__dirname, "../index.html")).href);
    await page.click("[data-view=first]");
    await page.check("#measure");
    await page.waitForSelector("#measure-lines text");
    await page.click("#overlay");
    await page.selectOption("#sheet-level","roof");
    await page.keyboard.press("Escape");
    await page.click("[data-view=villa]");
    await page.selectOption("#finish","ajmer");
    await page.click("#view-mode");
    await page.waitForSelector("#real-status",{state:"hidden"});
    await page.click("#compare-photo");
    await page.click("#fit-views button:first-child");
    await page.waitForSelector("#wipe");
    await page.keyboard.press("Escape");
    await page.selectOption("#real-camera","entry");
    await page.selectOption("#variant","side");
    await page.waitForFunction(() => document.querySelector("#real-canvas").width > 0);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const canvas = page.locator("#real-canvas"), box = await canvas.boundingBox();
    await canvas.click({position:{x:box.width*.69,y:box.height*.45}});
    assert.match(await page.innerText("#evidence"),/granite separating pier/);
    await page.click('[aria-label="Warm pearl granite"]');
    assert.equal(await page.innerText("#real-hex"),"#B9A58E");
    await page.click("#compare-layout");
    const download = page.waitForEvent("download");
    await page.click("#export-pair");
    assert.equal(await (await download).failure(),null);
    await page.keyboard.press("Escape");
    await page.click("#planning-mode");
    assert.equal(await page.inputValue("#finish"),"ajmer");
    await page.setViewportSize({width:390,height:844});
    await page.reload();
    await page.click("#show-inspector");
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
    assert.deepEqual(errors,[]);
    console.log("Offline viewer, photo fit, picking, swatch, export and mobile layout passed.");
  } finally {
    await browser.close();
  }
}
check().catch(error => { console.error(error); process.exitCode = 1; });
