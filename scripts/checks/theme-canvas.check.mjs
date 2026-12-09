import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const base=process.env.SITE_URL ?? 'http://127.0.0.1:3187'
const browser=await chromium.launch({channel:'chrome'})
async function mean(page) {
  await page.locator('.moire-hero canvas').waitFor()
  await page.evaluate(()=>document.fonts.ready)
  await page.waitForTimeout(500)
  const png=await page.locator('.moire-hero canvas').screenshot()
  return page.evaluate(async data=>{
    const image=new Image();image.src=data;await image.decode()
    const canvas=new OffscreenCanvas(image.width,image.height),ctx=canvas.getContext('2d')
    ctx.drawImage(image,0,0)
    const pixels=ctx.getImageData(0,0,image.width,image.height).data
    let sum=0,count=0
    for(let i=1;i<pixels.length;i+=64){sum+=pixels[i];count++}
    return sum/count
  },'data:image/png;base64,'+png.toString('base64'))
}
try {
  const page=await browser.newPage({viewport:{width:1440,height:900},colorScheme:'dark',reducedMotion:'reduce'})
  await page.goto(base+'/does-not-exist')
  assert.ok(await mean(page)<100)
  await page.locator('.moire-hero a[href="/work"]').click()
  await page.waitForURL('**/work')
  await page.getByRole('combobox',{name:'Colour theme'}).selectOption('light')
  await page.goBack()
  assert.ok(await mean(page)>150,'remounted 404 canvas must use the current light theme')
  await page.getByRole('combobox',{name:'Colour theme'}).selectOption('dark')
  assert.ok(await mean(page)<100,'mounted 404 canvas redraws on dark theme change')
  await page.getByRole('combobox',{name:'Colour theme'}).selectOption('light')
  assert.ok(await mean(page)>150,'mounted 404 canvas redraws on light theme change')
  console.log('PASS 404 theme cache across client navigation and live switches')
} finally {await browser.close()}
