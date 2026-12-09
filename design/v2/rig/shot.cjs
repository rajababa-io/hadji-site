// Usage: node shot.cjs <url> <out.png> <desktop|phone> [fullPage] [clickSelector...]
// Sets Hadji's dark theme in localStorage before load, logs /api requests, stubs them via stubs.cjs.
const { chromium } = require("/home/user/.cache/hairline-look/node_modules/playwright-core")
;(async () => {
  const [url, out, kind = "desktop", full = "", ...clicks] = process.argv.slice(2)
  const browser = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox"] })
  const phone = kind === "phone"
  const ctx = await browser.newContext({
    viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    deviceScaleFactor: 2,
    isMobile: phone, hasTouch: phone,
    userAgent: phone ? "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1" : undefined,
    timezoneId: "America/New_York",
  })
  await ctx.addInitScript(() => {
    localStorage.setItem("hadji.console.tipsOff", "1")
    localStorage.setItem("hadji.console.appearance", JSON.stringify({ theme: "hadji", mode: "dark" }))
  })
  const page = await ctx.newPage()
  page.on("pageerror", (e) => console.log("PAGEERROR", e.message.slice(0, 300)))
  page.on("console", (m) => { if (m.type() === "error") console.log("CONSOLE", m.text().slice(0, 300)) })
  await page.goto(url, { waitUntil: "networkidle", timeout: 180000 })
  await page.evaluate(() => document.fonts.ready)
  for (const c of clicks) {
    if (c.startsWith("wait:")) { await page.waitForTimeout(+c.slice(5)); continue }
    if (c.startsWith("eval:")) { await page.evaluate(c.slice(5)); continue }
    if (c.startsWith("mouse:")) { const [x, y] = c.slice(6).split(",").map(Number); await page.mouse.move(x, y); continue }
    await page.click(c, { timeout: 10000 }).catch((e) => console.log("CLICKFAIL", c, e.message.split("\n")[0]))
    await page.waitForTimeout(600)
  }
  await page.waitForTimeout(800)
  // Next dev's own overlay badge is not part of the console.
  await page.evaluate(() => document.querySelectorAll("nextjs-portal").forEach((n) => n.remove()))
  await page.screenshot({ path: out, fullPage: full === "full" })
  await browser.close()
})()
