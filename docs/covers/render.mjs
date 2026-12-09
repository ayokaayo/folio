// Render the case-study cover HTML files to JPG using the installed Chrome.
// Usage: node docs/covers/render.mjs
import { chromium } from 'playwright-core'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '../..')

const jobs = [
  { html: 'docs/covers/dna-dark.html', out: 'public/img/dna/cover-working-code-petrol.jpg' },
  { html: 'docs/covers/dna-native.html', out: 'public/img/dna-native/cover-petrol-safe.jpg' },
  { html: 'docs/covers/nexus-reclaim.html', out: 'public/img/nexus/cover-design-debt-petrol.jpg' },
]

const browser = await chromium.launch({ channel: 'chrome' })
for (const j of jobs) {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 2 })
  await page.goto(pathToFileURL(path.join(root, j.html)).href)
  await page.waitForFunction(() => window.__ready === true, { timeout: 20000 })
  await page.evaluate(async () => {
    await document.fonts.ready
    for (const weight of [400, 500, 600]) {
      const loaded = [...document.fonts].some(face =>
        face.family.includes('IBM Plex Mono') && face.weight === String(weight) && face.status === 'loaded')
      if (!loaded || !document.fonts.check(`${weight} 20px "IBM Plex Mono"`)) {
        throw new Error(`IBM Plex Mono ${weight} did not load; do not export fallback typography`)
      }
    }
    // The full export is taller than its card crop. Fail before exporting text
    // that would disappear in the desktop card or its 5% hover zoom.
    for (const element of document.querySelectorAll('h1, .kicker, .meta, .axis')) {
      const { left, right, top, bottom } = element.getBoundingClientRect()
      if (left < 96 || right > 1504 || top < 200 || bottom > 800) {
        throw new Error(`Cover text outside the crop-safe area: ${element.textContent.trim()}`)
      }
    }
  })
  await page.waitForTimeout(250)
  await page.screenshot({ path: path.join(root, j.out), type: 'jpeg', quality: 90 })
  console.log('rendered', j.out)
  await page.close()
}
await browser.close()
