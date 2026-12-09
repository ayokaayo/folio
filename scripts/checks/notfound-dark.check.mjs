// A dark canvas must still display the glyph 404, not silently clamp all bright ink away.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const base = process.env.SITE_URL ?? 'http://127.0.0.1:3187'
const browser = await chromium.launch({channel:'chrome'})
try {
  for (const width of [390,1440]) {
    const page = await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce',colorScheme:'dark'})
    await page.goto(base+'/does-not-exist')
    await page.locator('.moire-hero canvas').waitFor()
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(1500)
    const box = await page.locator('[data-shape-box]:visible').first().boundingBox()
    assert.ok(box?.width > 0)
    const png = await page.screenshot({clip:box})
    const bright = await page.evaluate(async data => {
      const image = new Image()
      image.src = data
      await image.decode()
      const canvas = new OffscreenCanvas(image.width,image.height)
      const ctx = canvas.getContext('2d')
      ctx.drawImage(image,0,0)
      const pixels = ctx.getImageData(0,0,image.width,image.height).data
      let count = 0
      for (let i=0;i<pixels.length;i+=4) if (pixels[i+1]>90) count++
      return count
    }, 'data:image/png;base64,'+png.toString('base64'))
    assert.ok(bright > 300,`${width}: visible 404 ink, got ${bright} bright pixels`)
    console.log(`PASS ${width}: ${bright} visible 404 ink pixels`)
    await page.close()
  }
} finally { await browser.close() }
