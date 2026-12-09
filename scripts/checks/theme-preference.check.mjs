import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const base = process.env.SITE_URL ?? 'http://127.0.0.1:3187'
const browser = await chromium.launch({channel:'chrome'})
const light = 'rgb(247, 245, 240)', dark = 'rgb(6, 17, 20)'
async function choose(page, theme) {
  const current = await page.locator('html').getAttribute('data-theme')
  if (current !== theme) await page.getByRole('button',{name:`Switch to ${theme} theme`}).click()
}
async function appearance(page, expected) {
  await page.waitForFunction(bg => getComputedStyle(document.body).backgroundColor === bg, expected)
  assert.equal(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), expected)
}
try {
  // Reconcile changes made after the initial paint but before React can subscribe.
  {
    const context = await browser.newContext({colorScheme:'dark',reducedMotion:'reduce'})
    const page = await context.newPage()
    let release
    const gate = new Promise(resolve => { release = resolve })
    await page.route('**/_next/**/*.js*',async route => { await gate; await route.continue() })
    const loading = page.goto(base+'/about',{waitUntil:'domcontentloaded'})
    await page.waitForFunction(() => document.documentElement.dataset.theme === 'dark')
    await page.evaluate(() => localStorage.setItem('folio-theme','light'))
    release()
    await loading
    await page.waitForFunction(() => document.querySelector('.theme-toggle')?.getAttribute('aria-label') === 'Switch to dark theme')
    await appearance(page,light)
    console.log('PASS preference changed between boot and hydration')
    await context.close()
  }
  for (const scheme of ['light','dark']) {
    const context = await browser.newContext({colorScheme:scheme,viewport:{width:390,height:844},reducedMotion:'reduce'})
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.goto(base+'/about')
    const toggle = page.locator('.theme-toggle')
    await toggle.waitFor()
    assert.equal(await toggle.textContent(),'','icon only, no visible text')
    assert.equal(await page.getByRole('combobox').count(),0,'no theme dropdown')
    await appearance(page,scheme === 'light' ? light : dark)
    for (const os of ['light','dark']) {
      await page.emulateMedia({colorScheme:os})
      await appearance(page,os === 'light' ? light : dark)
      assert.ok(await page.locator(os === 'light' ? '.theme-icon-sun' : '.theme-icon-moon').isVisible())
    }
    const menuBox = await page.getByRole('button',{name:'Open menu',exact:true}).boundingBox()
    const themeBox = await toggle.boundingBox()
    assert.ok(themeBox.x >= menuBox.x + menuBox.width,'theme icon is to the right of the mobile menu')
    assert.ok(themeBox.width >= 44 && themeBox.height >= 44,'touch target remains accessible')
    await choose(page,'light')
    await choose(page,'dark')
    await appearance(page,dark)
    await page.emulateMedia({colorScheme:'light'})
    await appearance(page,dark)
    await page.reload()
    await page.getByRole('button',{name:'Switch to light theme'}).waitFor()
    await appearance(page,dark)
    await choose(page,'light')
    await appearance(page,light)
    await page.goto(base+'/work/nexus')
    await appearance(page,light)
    const other = await context.newPage()
    await other.goto(base+'/about')
    await choose(other,'dark')
    await appearance(page,dark)
    await page.getByRole('button',{name:'Switch to light theme'}).waitFor()
    await other.evaluate(() => localStorage.removeItem('folio-theme'))
    await appearance(page,light)
    await choose(page,'dark')
    await choose(page,'light')
    // A queued event from an earlier write must not overwrite the latest persisted choice.
    await page.evaluate(() => window.dispatchEvent(new StorageEvent('storage',{key:'folio-theme',newValue:'dark',storageArea:localStorage})))
    assert.equal(await page.locator('html').getAttribute('data-theme'),'light','stale cross-tab event respects latest saved preference')
    await page.goto(base+'/')
    await page.mouse.move(0,0)
    await page.waitForFunction(() => document.querySelector('.site-navigation').dataset.darkSurface === 'true')
    assert.equal(await toggle.evaluate(el=>getComputedStyle(el).color),'rgb(177, 202, 197)','light theme keeps header readable over dark artwork')
    await page.evaluate(() => window.scrollTo(0,document.querySelector('.singularity-hero').getBoundingClientRect().height+80))
    await page.waitForFunction(() => !document.querySelector('.site-navigation').hasAttribute('data-dark-surface'))
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.theme-toggle')).color === 'rgb(107, 107, 107)')
    await page.getByRole('button',{name:'Open menu',exact:true}).click()
    assert.equal(await page.locator('#mobile-nav-panel').evaluate(el=>getComputedStyle(el).color),'rgb(42, 42, 44)')
    await page.keyboard.press('Escape')
    assert.deepEqual(errors,[])
    console.log('PASS preference, reload, routes, live OS changes and cross-tab sync:',scheme)
    await context.close()
  }

  // Block hydration chunks: the inline boot must already resolve persisted preferences.
  for (const [saved,scheme,expected] of [['light','dark',light],['dark','light',dark],['invalid','dark',dark]]) {
    const context = await browser.newContext({colorScheme:scheme,reducedMotion:'reduce'})
    await context.addInitScript(value => localStorage.setItem('folio-theme',value),saved)
    await context.route('**/*.js*', route => route.abort())
    const page = await context.newPage()
    await page.goto(base+'/about')
    await appearance(page,expected)
    assert.ok(await page.locator(expected === light ? '.theme-icon-sun' : '.theme-icon-moon').isVisible(),'correct icon before hydration')
    console.log('PASS before hydration:',saved,scheme)
    await context.close()
  }
  for (const scheme of ['light','dark']) {
    const context = await browser.newContext({colorScheme:scheme,javaScriptEnabled:false})
    const page = await context.newPage()
    await page.goto(base+'/about')
    await appearance(page,scheme === 'light' ? light : dark)
    await page.emulateMedia({media:'print'})
    await page.waitForTimeout(100)
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme),'light','print uses light colours without JavaScript')
    console.log('PASS no-JavaScript system appearance:',scheme)
    await context.close()
  }
  const blocked = await browser.newContext({colorScheme:'dark',reducedMotion:'reduce'})
  await blocked.addInitScript(() => Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Blocked','SecurityError')}}))
  const page = await blocked.newPage()
  const errors = []
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(base+'/about')
  await appearance(page,dark)
  await choose(page,'light')
  await appearance(page,light)
  await choose(page,'dark')
  await appearance(page,dark)
  await page.emulateMedia({colorScheme:'light'})
  await appearance(page,dark)
  assert.deepEqual(errors,[])
  console.log('PASS blocked storage still allows manual theme toggles')
  await blocked.close()
} finally { await browser.close() }
