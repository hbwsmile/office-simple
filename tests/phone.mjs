import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const url = server.resolvedUrls.local[0]
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'zh-CN', timezoneId: 'Asia/Shanghai', deviceScaleFactor: 2 }
const page = await browser.newPage(phone)
await page.addInitScript(() => localStorage.setItem('qingjian.uiLang', 'zh'))
page.setDefaultTimeout(8000)
const errors = []
page.on('pageerror', error => {
  console.error(error)
  errors.push(error)
})
page.on('dialog', async dialog => {
  errors.push(dialog.message())
  await dialog.dismiss()
})

const tap = selector => page.locator(selector).tap()
const act = name => tap(`[data-act="${name}"]`)
const back = async () => {
  await act('back')
  await page.waitForSelector('.home')
}
const save = async () => {
  await act('save')
  await page.getByText('已保存', { exact: true }).waitFor()
}
const pick = async (kind, file) => {
  const chooser = page.waitForEvent('filechooser')
  await tap(`[data-open="${kind}"]`)
  await (await chooser).setFiles(file)
}
const exports = []
const exportAs = async extension => {
  const wait = page.waitForEvent('download')
  await act('export')
  const download = await wait
  const name = download.suggestedFilename()
  assert.ok(name.endsWith(`.${extension}`), name)
  const buffer = await readFile(await download.path())
  assert.ok(buffer.length > 0)
  if (extension !== 'md') exports.push({ name, buffer, mimeType: 'application/octet-stream' })
  return buffer
}
async function checkView(name) {
  for (const viewport of [{ width: 320, height: 568 }, { width: 844, height: 390 }, phone.viewport]) {
    await page.setViewportSize(viewport)
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    const bounds = await page.evaluate(() => {
      const shell = document.querySelector('.editor-shell')
      return {
        width: document.documentElement.scrollWidth,
        height: shell ? document.documentElement.scrollHeight : 0,
        clipped: [...document.querySelectorAll('.topbar button, .home button')].some(button => {
          const rect = button.getBoundingClientRect()
          return rect.width && (rect.left < 0 || rect.right > innerWidth || rect.height < 44)
        }),
      }
    })
    assert.ok(bounds.width <= viewport.width && bounds.height <= viewport.height && !bounds.clipped,
      `${name} ${JSON.stringify({ viewport, bounds })}`)
  }
  if (process.env.PHONE_SHOTS) {
    if (name === 'pdf') await waitForInk()
    await page.screenshot({ path: `${process.env.PHONE_SHOTS}/android-${name}.png`, scale: 'css', fullPage: name === 'home' })
  }
  console.log(`✓ ${name}`)
}

function waitForInk() {
  return page.waitForFunction(() => {
    const canvas = document.querySelector('canvas')
    if (!canvas?.width) return false
    // The green band in the test document should extend across the entire page.
    const [r, g, b] = canvas.getContext('2d').getImageData(canvas.width - 10, 8, 1, 1).data
    return g > r && g > b
  })
}

try {
  await page.goto(url)
  await tap('[data-new="writer"]')
  await page.fill('.title-input', '春季读书会方案')
  await page.locator('.paper').fill('春季读书会')
  await page.selectOption('[data-block]', 'h1')
  await page.keyboard.press('End')
  await page.keyboard.press('Enter')
  await page.keyboard.insertText('本期主题是城市与自然。每位读者带一本喜欢的书，分享一段令自己难忘的文字。')
  await page.keyboard.press('Enter')
  await page.keyboard.insertText('活动地点：一楼阅览室')
  await act('table')
  assert.equal(await page.locator('.paper td').count(), 9)
  for (const [i, text] of ['环节', '时长', '负责人', '共读', '30 分钟', '小林', '交流', '20 分钟', '小周'].entries()) {
    await page.locator('.paper td').nth(i).fill(text)
  }
  await save()
  await page.reload()
  await page.getByText('共读', { exact: true }).waitFor()
  await checkView('writer')
  await exportAs('docx')
  await back()

  await tap('[data-new="sheet"]')
  await page.fill('.title-input', '读书会预算')
  for (const [addr, value] of Object.entries({
    A1: '项目', B1: '数量', C1: '金额（元）', A2: '书签', B2: '30', C2: '60',
    A3: '茶点', B3: '20', C3: '120', A4: '海报', B4: '2', C4: '40',
    A5: '合计', B5: '=SUM(B2:B4)', C5: '=SUM(C2:C4)',
  })) {
    await tap(`[data-addr="${addr}"]`)
    await page.fill('[data-formula]', value)
  }
  await save()
  assert.equal(await page.textContent('[data-addr="C5"]'), '220')
  await tap('[data-fmt="bold"]')
  await save()
  await checkView('sheet')
  await exportAs('xlsx')
  await back()

  await tap('[data-new="slides"]')
  await page.fill('.title-input', '读书会开场')
  const title = page.locator('.stage.active .slide-el-text').first()
  await title.tap()
  await title.fill('春季读书会')
  await page.locator('.stage.active .slide-el-text').nth(1).fill('城市与自然 · 共读与分享')
  await tap('[data-add="rect"]')
  const shape = page.locator('.stage.active .rect')
  const box = await shape.boundingBox()
  const session = await page.context().newCDPSession(page)
  const touch = (type, x, y) => session.send('Input.dispatchTouchEvent', {
    type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
  })
  await touch('touchStart', box.x + 10, box.y + 10)
  await touch('touchMove', box.x + 95, box.y + 30)
  await touch('touchEnd')
  assert.ok((await shape.boundingBox()).x > box.x + 40)
  await page.getByText('已保存', { exact: true }).waitFor()
  await session.detach()
  await page.reload()
  assert.ok((await shape.boundingBox()).x > box.x + 40)
  await act('dup-slide')
  assert.equal(await page.locator('.stage').count(), 2)
  await title.fill('分享你喜欢的一段文字')
  await save()
  await page.reload()
  await title.waitFor()
  await checkView('slides')
  await act('present')
  await act('next')
  assert.match(await page.textContent('.present-stage'), /分享你喜欢/)
  await act('previous')
  assert.match(await page.textContent('.present-stage'), /春季读书会/)
  await act('stop')
  await exportAs('pptx')
  await back()

  const markdown = '# 读书会备忘\n\n## 准备清单\n- 确认报名人数\n- 打印活动流程\n- 布置阅览室\n\n请提前 **十五分钟** 到场。'
  await pick('text', { name: '活动清单.md', mimeType: 'text/markdown', buffer: Buffer.from(markdown) })
  await page.fill('textarea', markdown + '\n\n记得携带书签。')
  await act('preview')
  await page.locator('.markdown-preview strong').waitFor()
  await save()
  await checkView('text')
  assert.match((await exportAs('md')).toString(), /书签/)
  await back()

  // Render both viewer inputs in memory; never write a document fixture.
  const guide = await browser.newPage({ viewport: { width: 600, height: 740 } })
  await guide.setContent(`<style>body{margin:0;padding:60px;color:#1e3d36;border-top:20px solid #2f6f5e;
    font:24px/1.8 sans-serif}h1{font-size:52px}h2{color:#aa482c}p{border-bottom:1px solid #d9d0c1;padding-bottom:18px}</style>
    青简 · 阅读计划<h1>春季读书会</h1><h2>城市与自然</h2><p>地点　一楼阅览室</p>
    <p>14:00　签到与自我介绍</p><p>14:15　阅读与摘录</p><p>14:45　小组交流</p>`)
  await pick('image', { name: '读书会海报.png', mimeType: 'image/png', buffer: await guide.screenshot() })
  await page.waitForSelector('.image-stage img')
  await checkView('image')
  await act('actual')
  assert.ok(await page.locator('.image-stage').evaluate(el => el.scrollWidth > el.clientWidth && el.querySelector('img').getBoundingClientRect().left >= 0))
  await act('fit')
  await back()
  const buffer = await guide.pdf({ width: '600px', height: '740px', printBackground: true })
  await pick('pdf', { name: '活动日程.pdf', mimeType: 'application/pdf', buffer })
  await waitForInk()
  await checkView('pdf')
  await act('zoom-in')
  await page.waitForFunction(() => {
    const stage = document.querySelector('.pdf-stage')
    return stage.scrollWidth > stage.clientWidth && stage.querySelector('canvas').getBoundingClientRect().left >= 0
  })
  await act('fit')
  await page.waitForFunction(() => document.querySelector('.pdf-stage').scrollWidth <= innerWidth)
  await back()
  await checkView('home')
  for (const file of exports) {
    await pick('office', file)
    await page.waitForSelector('.title-input')
    assert.equal(await page.inputValue('.title-input'), file.name.split('.')[0])
    if (file.name.endsWith('.docx')) assert.match(await page.textContent('.paper'), /小林/)
    if (file.name.endsWith('.xlsx')) assert.equal(await page.textContent('[data-addr="C5"]'), '220')
    if (file.name.endsWith('.pptx')) assert.equal(await page.locator('.stage').count(), 2)
    await back()
  }
  assert.deepEqual(errors, [])
  console.log('✓ Office round trips, Markdown export, PDF and image zoom')

  const desktop = await browser.newPage({ viewport: { width: 1280, height: 840 } })
  await desktop.goto(url)
  await desktop.click('[data-new="slides"]')
  await desktop.click('[data-act="add-slide"]')
  await desktop.click('[data-act="present"]')
  await desktop.keyboard.press('Escape')
  assert.ok(await desktop.locator('.present-layer').isHidden())
  assert.equal(await desktop.locator('.slide-list').evaluate(el => el.clientWidth), 220)
  console.log('✓ Desktop layout and keyboard presentation controls')

  // Contract test only. No Android runtime is involved in this browser check.
  const native = await browser.newPage({ ...phone, userAgent: 'Mozilla/5.0 (Linux; Android 15)' })
  await native.addInitScript(() => {
    const files = new Map()
    window.__TAURI_INTERNALS__ = {
      invoke: async (cmd, args) => {
        switch (cmd) {
          case 'list_files': return [...files.values()]
          case 'save_file': files.set(args.file.id, structuredClone(args.file)); return
          case 'get_file': return files.get(args.id)
          case 'export_document': window.lastExport = args; return
          default: throw new Error(`Unexpected Android call: ${cmd}`)
        }
      },
    }
  })
  native.on('pageerror', error => errors.push(error))
  await native.goto(url)
  await native.tap('[data-new="writer"]')
  await native.fill('.title-input', '测试文档')
  await native.fill('.paper', '本机保存测试')
  await native.tap('[data-act="export"]')
  await native.waitForFunction(() => window.lastExport?.bytes.length > 0)
  assert.equal(await native.evaluate(() => window.lastExport.filename), '测试文档.docx')
  await native.goBack()
  await native.tap('.file-open')
  assert.match(await native.textContent('.paper'), /本机保存测试/)
  await native.tap('[data-act="back"]')
  await native.waitForSelector('.home')
  assert.deepEqual(errors, [])
  console.log('✓ Android storage, export and back-navigation contract (mocked IPC)')
} finally {
  await browser.close()
  await server.close()
}
