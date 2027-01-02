// Run after npm run build, with CHROME_PATH set if using system Chrome.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  ignoreDefaultArgs: ['--hide-scrollbars'],
})
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) <= 1, `${actual} ≠ ${expected}`)

try {
  const page = await browser.newPage({ viewport: { width: 1800, height: 1400 } })
  await page.addInitScript(() => localStorage.setItem('qingjian.uiLang', 'zh'))
  page.setDefaultTimeout(5000)
  const file = { name: 'photo.png', mimeType: 'image/png', buffer: await page.screenshot() }
  const open = async page => {
    await page.goto(server.resolvedUrls.local[0])
    const chooser = page.waitForEvent('filechooser')
    await page.click('[data-open="image"]')
    await (await chooser).setFiles(file)
    await page.waitForSelector('.image-stage img')
  }

  await page.setViewportSize({ width: 1200, height: 850 })
  await open(page)
  const image = page.locator('.image-stage img')
  const act = name => page.click(`[data-act="${name}"]`)
  const fit = await image.boundingBox()
  const x = Math.round(fit.x + 0.73 * fit.width)
  const y = Math.round(fit.y + 0.32 * fit.height)
  await page.mouse.move(x, y)
  const wheel = async delta => {
    const before = await image.boundingBox()
    await page.mouse.wheel(0, delta)
    await page.waitForFunction(width => document.querySelector('.image-stage img').width !== width, before.width)
    const after = await image.boundingBox()
    assert.equal(after.width > before.width, delta < 0)
    near(after.x + (x - before.x) * after.width / before.width, x)
    near(after.y + (y - before.y) * after.height / before.height, y)
  }
  await wheel(-120)
  await wheel(-120)
  await wheel(-120)
  await wheel(-120)
  await wheel(120)
  console.log('✓ Wheel direction and off-center anchoring across viewport boundaries')

  const pan = async () => {
    const before = await image.boundingBox()
    assert.equal(await image.evaluate(el => getComputedStyle(el).cursor), 'grab')
    await page.mouse.move(x, y)
    await page.mouse.down()
    assert.equal(await image.evaluate(el => getComputedStyle(el).cursor), 'grabbing')
    // Fractional motion per event must not accumulate scroll rounding errors.
    await page.mouse.move(x - 37, y + 72, { steps: 7 })
    await page.mouse.up()
    await page.mouse.move(x, y)
    const after = await image.boundingBox()
    near(after.x, before.x - 37)
    near(after.y, before.y + 72)
    assert.equal(await image.evaluate(el => getComputedStyle(el).cursor), 'grab')
  }
  await pan()
  await act('fit')
  assert.deepEqual(await image.boundingBox(), fit)
  await pan()
  await act('actual')
  const actual = await image.boundingBox()
  assert.ok(actual.x >= 0 && actual.y >= 0 && actual.width === 1800 && actual.height === 1400)
  await act('zoom-in')
  assert.equal(await page.textContent('[data-zoom]'), '115%')
  await act('zoom-out')
  assert.equal(await page.textContent('[data-zoom]'), '100%')
  await act('fit')
  assert.deepEqual(await image.boundingBox(), fit)
  console.log('✓ Drag and release in fit and zoomed modes, cursors, resets and buttons')

  const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  await open(phone)
  await phone.tap('[data-act="actual"]')
  const session = await phone.context().newCDPSession(phone)
  const touch = (type, x, y) => session.send('Input.dispatchTouchEvent', {
    type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
  })
  await touch('touchStart', 300, 600)
  await touch('touchMove', 230, 530)
  await touch('touchMove', 140, 440)
  await touch('touchEnd')
  await phone.waitForFunction(() => {
    const stage = document.querySelector('.image-stage')
    return stage.scrollLeft > 50 && stage.scrollTop > 50 && !stage.classList.contains('dragging')
  })
  console.log('✓ Native two-axis touch scrolling')
} finally {
  await browser.close()
  await server.close()
}
