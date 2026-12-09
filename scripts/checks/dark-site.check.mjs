// Render the built app without a listening server, or check a deployed build via SITE_URL.
// Local font fetching can be supplied through Next's test hook; no test config enters production.
import { chromium } from 'playwright-core'
import { readFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import assert from 'node:assert/strict'
const base = process.env.SITE_URL ?? 'http://folio.test'
const output = process.env.SITE_SHOTS ?? '/private/tmp/folio-dark-check'
await mkdir(output, { recursive: true })
const types = { '.html':'text/html', '.rsc':'text/x-component', '.js':'application/javascript', '.css':'text/css', '.json':'application/json', '.woff2':'font/woff2', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.png':'image/png', '.svg':'image/svg+xml', '.webp':'image/webp', '.ico':'image/x-icon', '.pdf':'application/pdf' }
const browser = await chromium.launch({ channel: 'chrome' })
const context = await browser.newContext({ viewport: { width:390, height:844 }, reducedMotion:'reduce', colorScheme:'dark' })
if (!process.env.SITE_URL) {
  await context.route('http://folio.test/**', async route => {
    const url = new URL(route.request().url())
    let target
    let status = 200
    if (url.pathname.startsWith('/_next/static/')) target = '.next/static/' + url.pathname.slice('/_next/static/'.length)
    else if (url.pathname === '/_next/image') target = 'public/' + (url.searchParams.get('url') ?? '').replace(/^\//, '')
    else if (path.extname(url.pathname)) target = 'public' + url.pathname
    else {
      const page = url.pathname === '/' ? '/index' : url.pathname
      const suffix = url.searchParams.has('_rsc') ? '.rsc' : '.html'
      target = '.next/server/app' + page + suffix
      try { await readFile(target) } catch { target = '.next/server/app/_not-found' + suffix; status = 404 }
    }
    try { await route.fulfill({ status, body: await readFile(target), contentType:types[path.extname(target)] ?? 'application/octet-stream' }) }
    catch { await route.fulfill({status:404, body:''}) }
  })
}
// Observe the actual geometry sent to the GPU, without adding test APIs to the component.
await context.addInitScript(() => {
  const names = new WeakMap()
  const p = WebGL2RenderingContext.prototype
  const get = p.getUniformLocation
  p.getUniformLocation = function (program, name) { const loc = get.call(this,program,name); if (loc) names.set(loc,name); return loc }
  const set = p.uniform3f
  p.uniform3f = function (loc,x,y,r) { if (names.get(loc) === 'uSingularity') window.__hole = { x,y,r }; return set.call(this,loc,x,y,r) }
})
const page = await context.newPage()
const errors = []
page.on('pageerror', e => errors.push(e.message))
const routes = ['/', '/about', '/kallax', '/privacy', '/projects', '/work', '/projects/norma', '/projects/exotica-radio', '/projects/kallax', '/projects/codex-tarot', '/projects/word-war-one', '/work/design-native-agent', '/work/nexus', '/work/dna', '/work/dropdown-builder', '/work/fast-track-ai', '/work/sms-characters', '/work/time-management', '/does-not-exist', '/work/nope']
try {
  for (const width of [390,1440]) {
    await page.setViewportSize({width,height:900})
    for (const route of routes) {
      errors.length = 0
      const response = await page.goto(base+route, {waitUntil:'load'})
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(600)
      assert.equal(response.status(), route.includes('nope') || route.includes('does-not-exist') ? 404 : 200, route)
      const state = await page.evaluate(() => {
        const style = getComputedStyle(document.body)
        return { bg:style.backgroundColor, scheme:getComputedStyle(document.documentElement).colorScheme, overflow:document.documentElement.scrollWidth > window.innerWidth, h1:document.querySelector('h1')?.textContent }
      })
      assert.equal(state.scheme,'dark',`${width} ${route} native dark`)
      assert.ok(state.bg.match(/\d+/g).slice(0,3).every(n => Number(n)<60), `${route} dark canvas ${state.bg}`)
      assert.ok(state.h1,`${route} heading`)
      assert.equal(state.overflow,false,`${width} ${route} horizontal overflow`)
      assert.deepEqual(errors,[],`${width} ${route} runtime errors`)
      if (['/','/about','/work/nexus','/projects/norma','/does-not-exist'].includes(route)) await page.screenshot({path:`${output}/${width}-${route.replaceAll('/','_')}.png`})
      console.log(`PASS ${width} ${route}`)
    }
  }
  for (const [width,height] of [[320,740],[390,844],[768,1024],[844,390],[1023,900],[1024,900],[1440,900]]) {
    await page.setViewportSize({width,height})
    await page.goto(base+'/',{waitUntil:'load'})
    await page.waitForFunction(() => window.__hole)
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(300)
    const layout = await page.evaluate(() => {
      const hero = document.querySelector('.singularity-hero').getBoundingClientRect()
      const copy = document.querySelector('.prism-copy-layout').getBoundingClientRect()
      return { hole:window.__hole, copyTop:copy.top-hero.top, heroWidth:hero.width }
    })
    if (width < 1024) {
      assert.ok(layout.hole.y-layout.hole.r*2>=95.9,`navigation clearance ${width}`)
      assert.ok(layout.hole.y+layout.hole.r*2<=layout.copyTop-23.9,`headline clearance ${width}`)
    } else assert.ok(Math.abs(layout.hole.x-layout.heroWidth*.7)<1,'desktop placement')
    await page.screenshot({path:`${output}/hero-${width}x${height}.png`})
    console.log('PASS hero',width,height,layout)
  }
  await page.setViewportSize({width:390,height:844})
  await page.goto(base+'/about',{waitUntil:'load'})
  await page.evaluate(() => window.scrollTo(0,600))
  await page.getByRole('button',{name:'Open menu',exact:true}).click()
  await page.waitForTimeout(350)
  assert.equal(await page.locator('#mobile-nav-panel').getAttribute('aria-hidden'),'false')
  assert.equal(await page.evaluate(() => document.body.style.overflow),'hidden')
  await page.screenshot({path:output+'/mobile-menu.png'})
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('#mobile-nav-panel').getAttribute('aria-hidden'),'true')
  assert.equal(await page.getByRole('button',{name:'Open menu',exact:true}).evaluate(el => el === document.activeElement),true)
  assert.equal(await page.evaluate(() => document.body.style.overflow),'')
  await page.goto(base+'/',{waitUntil:'load'})
  await page.emulateMedia({media:'print'})
  await page.waitForFunction(() => parseFloat(getComputedStyle(document.querySelector('.prism-content')).paddingTop) < 96)
  assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme),'light')
  const print = await page.evaluate(() => ({
    canvas: getComputedStyle(document.querySelector('.singularity-hero canvas')).display,
    padding: parseFloat(getComputedStyle(document.querySelector('.prism-content')).paddingTop),
    ink: getComputedStyle(document.querySelector('.singularity-hero h1')).color,
  }))
  assert.equal(print.canvas,'none')
  assert.ok(print.padding < 96)
  assert.ok(print.ink.match(/\d+/g).every(n => Number(n)<100))
  await page.emulateMedia({media:'screen'})
  const fallback = await context.newPage()
  await fallback.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function(type,...args) { return type === 'webgl2' ? null : get.call(this,type,...args) }
  })
  await fallback.goto(base+'/',{waitUntil:'load'})
  await fallback.waitForSelector('[data-art-unavailable]')
  await fallback.waitForFunction(() => parseFloat(getComputedStyle(document.querySelector('.prism-content')).paddingTop) < 160)
  assert.ok(await fallback.locator('.prism-content').evaluate(el => parseFloat(getComputedStyle(el).paddingTop)) < 160)
  await fallback.close()
  console.log('PASS scrolled mobile menu, Escape, print and WebGL fallback')
} finally { await browser.close() }
