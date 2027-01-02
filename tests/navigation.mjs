// Run after npm run build: CHROME_PATH=/usr/local/bin/google-chrome node tests/navigation.mjs
import assert from 'node:assert/strict'
import { Document, HeadingLevel, Packer, Paragraph } from 'docx'
import { chromium } from 'playwright'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const url = server.resolvedUrls.local[0]
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
const phone = { viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true }
const errors = []
async function newPage(options) {
  const page = await browser.newPage({ locale: 'zh-CN', ...options })
  await page.addInitScript(() => localStorage.setItem('qingjian.uiLang', 'zh'))
  page.on('pageerror', error => errors.push(error))
  page.setDefaultTimeout(8000)
  return page
}

try {
  const paragraphs = () => Array.from({ length: 38 }, (_, i) => new Paragraph(`示例正文，第 ${i + 1} 段。`))
  const word = await Packer.toBuffer(new Document({ sections: [{ children: [
    new Paragraph({ text: '第一章', heading: HeadingLevel.HEADING_1 }),
    ...paragraphs(),
    new Paragraph({ text: '附录', heading: HeadingLevel.HEADING_4 }),
    ...paragraphs(),
  ] }] }))
  // Real browser-generated bookmarks and a separate untagged document;
  // all test inputs stay in memory.
  const guide = await newPage()
  await guide.setContent(`<style>section { break-before: page } h2 { padding-top: 160px }</style>
    <h1>第一章</h1><section><h2>活动安排</h2></section><section><h1>第二章</h1></section>`)
  const pdf = await guide.pdf({ tagged: true, outline: true })
  const plain = await guide.pdf({ outline: false })

  for (const mobile of [false, true]) {
    const page = await newPage(mobile ? phone : { viewport: { width: 1280, height: 840 } })
    const click = selector => mobile ? page.tap(selector) : page.click(selector)
    const pick = async (type, name, buffer) => {
      const waiting = page.waitForEvent('filechooser')
      await click(`[data-open="${type}"]`)
      await (await waiting).setFiles({ name, buffer, mimeType: type === 'pdf' ? 'application/pdf' : 'application/octet-stream' })
    }
    const panel = page.locator('#document-outline')
    const show = async () => {
      await page.waitForSelector('#document-outline', { state: 'attached' })
      if (mobile) {
        assert.ok(await panel.isHidden())
        await click('[data-act="outline"]')
      }
      await panel.waitFor()
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      if (mobile) assert.ok(await page.evaluate(() =>
        [...document.querySelectorAll('.document-tabs button, #document-outline button')]
          .every(button => button.getBoundingClientRect().height >= 44)))
    }
    const checkPage = index => page.waitForFunction(i => {
      const canvas = document.querySelector(`canvas[data-index="${i}"]`)
      if (!canvas?.width) return false
      const stage = document.querySelector('.pdf-stage').getBoundingClientRect()
      const box = canvas.getBoundingClientRect()
      return box.top <= stage.top + 20 && box.bottom > stage.top
    }, index)

    await page.goto(url)
    await pick('office', '读书会.docx', word)
    await show()
    assert.deepEqual(await panel.locator('.outline-list button').allTextContents(), ['第一章', '附录'])
    await click('.outline-list button:has-text("附录")')
    await page.waitForFunction(() => Math.abs(document.querySelector('h4').getBoundingClientRect().top -
      document.querySelector('.paper-wrap').getBoundingClientRect().top) < 20)
    await page.locator('h4').evaluate(node => {
      node.textContent = '附录修订'
      node.dispatchEvent(new InputEvent('input', { bubbles: true }))
    })
    await page.waitForSelector('.outline-list button:has-text("附录修订")', { state: 'attached' })
    await click('.tab-home')
    await pick('pdf', '有书签.pdf', pdf)
    await show()
    await click('.outline-list button:has-text("活动安排")')
    await checkPage(1)
    if (mobile) assert.ok(await panel.isHidden())
    else {
      const width = await page.locator('canvas').first().evaluate(el => el.clientWidth)
      await click('[data-act="outline"]')
      await page.waitForFunction(old => document.querySelector('canvas').clientWidth > old, width)
      await checkPage(1)
    }
    const offset = await page.evaluate(() => document.querySelector('.pdf-stage').scrollTop)
    await click('.tab-open:has-text("读书会")')
    await page.locator('h4').waitFor()
    assert.equal(await page.textContent('h4'), '附录修订')
    assert.ok(await page.locator('.paper-wrap').evaluate(wrap => wrap.scrollTop > 400))
    await page.fill('.paper', '切换前的最后一次编辑')
    await page.selectOption('[data-block]', 'p')
    await click('.tab-open:has-text("有书签")')
    await checkPage(1)
    assert.ok(Math.abs(offset - await page.locator('.pdf-stage').evaluate(el => el.scrollTop)) < 3)
    await click('.tab-open:has-text("读书会")')
    await page.locator('.paper').waitFor()
    await show()
    assert.match(await panel.innerText(), /暂无标题/)
    assert.equal(await page.textContent('.paper'), '切换前的最后一次编辑')
    await click('.tab-home')
    await pick('pdf', '无书签.pdf', plain)
    await show()
    await panel.getByText(/没有书签/).waitFor()
    await panel.locator('input').fill('2')
    await click('.outline-page button')
    await checkPage(1)
    await click('.file-tab:has-text("有书签") .tab-close')
    assert.equal(await page.textContent('.viewer-title'), '无书签')
    await click('.file-tab:has-text("无书签") .tab-close')
    await page.fill('.paper', '关闭时保存')
    await click('.tab-close')
    await page.locator('.home').waitFor()
    assert.equal(await page.locator('.file-tab').count(), 0)
    await click('.file-open:has-text("读书会")')
    assert.equal(await page.textContent('.paper'), '关闭时保存')
    await click('.tab-home')
    await click('.file-open:has-text("读书会")')
    await page.locator('.paper').waitFor()
    assert.equal(await page.locator('.file-tab').count(), 1)
    await click('.tab-home')
    page.once('dialog', dialog => dialog.accept())
    await click('.file-row:has-text("读书会") [data-del]')
    await page.waitForSelector('.file-tab', { state: 'detached' })
    await click('.file-open:has-text("无书签")')
    await page.waitForSelector('.pdf-stage')
    await click('.tab-home')
    await click('[data-new="sheet"]')
    await page.fill('[data-formula]', '=2+3')
    await click('.tab-open:has-text("无书签")')
    await page.waitForSelector('.pdf-stage')
    await click('.tab-open:has-text("未命名表格")')
    assert.equal(await page.textContent('[data-addr="A1"]'), '5')
    console.log(`✓ ${mobile ? 'Phone' : 'Desktop'}: DOCX headings, PDF bookmarks, fallback, tab switching, close and delete`)
  }

  // Force a slow write and a failed save in the native storage contract.
  const native = await newPage({ ...phone, userAgent: 'Mozilla/5.0 (Linux; Android 15)' })
  await native.addInitScript(() => {
    const files = new Map()
    window.__TAURI_INTERNALS__ = {
      invoke: async (cmd, args) => {
        if (cmd === 'list_files') return structuredClone([...files.values()])
        if (cmd === 'get_file') return structuredClone(files.get(args.id))
        if (cmd === 'save_file') {
          const snapshot = structuredClone(args.file)
          if (window.fail) throw new Error('测试保存失败')
          if (window.delay) {
            window.delay = false
            await new Promise(resolve => { window.release = resolve })
          }
          files.set(snapshot.id, snapshot)
          return
        }
        throw new Error(`Unexpected command: ${cmd}`)
      },
    }
  })
  await native.goto(url)
  await native.tap('[data-new="writer"]')
  await native.fill('.title-input', '甲')
  await native.tap('.tab-home')
  await native.tap('[data-new="writer"]')
  await native.fill('.title-input', '乙')
  await native.evaluate(() => { window.delay = true })
  await native.fill('.paper', '旧内容')
  await native.waitForFunction(() => !!window.release)
  await native.fill('.paper', '最新内容')
  await native.tap('.tab-open:has-text("甲")')
  await native.evaluate(() => window.release())
  await native.waitForFunction(() => document.querySelector('.title-input')?.value === '甲')
  await native.tap('.tab-open:has-text("乙")')
  await native.getByText('最新内容').waitFor()
  await native.evaluate(() => { window.fail = true })
  await native.fill('.paper', '失败后重试')
  const warning = native.waitForEvent('dialog')
  const closing = native.tap('.file-tab:has-text("乙") .tab-close')
  const dialog = await warning
  assert.match(dialog.message(), /保存失败/)
  await dialog.accept()
  await closing
  assert.equal(await native.locator('.file-tab').count(), 2)
  assert.equal(await native.textContent('.paper'), '失败后重试')
  await native.evaluate(() => { window.fail = false })
  await native.goBack()
  await native.waitForSelector('.home')
  await native.tap('.tab-open:has-text("乙")')
  await native.getByText('失败后重试').waitFor()
  console.log('✓ Android IPC contract: slow autosave, blocked close on failure, retry and single-step back')

  const desktop = await newPage()
  await desktop.addInitScript(({ docx, pdf }) => {
    const files = new Map()
    const disk = new Map([['C:\\阅读.docx', docx], ['C:\\日程.pdf', pdf]])
    window.__TAURI_INTERNALS__ = {
      transformCallback(handler) {
        window.reopen = path => handler({ payload: [path] })
        return 1
      },
      invoke: async (cmd, args) => {
        switch (cmd) {
          case 'plugin:event|listen': return 1
          case 'take_opened_files': return [...disk.keys()]
          case 'read_disk_file': return { path: args.path, name: args.path.slice(3), bytes: disk.get(args.path) }
          case 'write_disk_file': disk.set(args.path, args.bytes); return
          case 'storage_dir': return 'C:\\青简'
          case 'save_file': files.set(args.file.id, structuredClone(args.file)); return
          case 'list_files': return structuredClone([...files.values()])
          case 'get_file': return structuredClone(files.get(args.id))
          default: throw new Error(`Unexpected desktop command: ${cmd}`)
        }
      },
    }
  }, { docx: [...word], pdf: [...pdf] })
  await desktop.goto(url)
  await desktop.waitForSelector('.pdf-stage canvas')
  await desktop.evaluate(() => window.reopen('C:\\阅读.docx'))
  await desktop.waitForSelector('.paper h4')
  assert.equal(await desktop.locator('.file-tab').count(), 2)
  await desktop.fill('.paper', '应写回原始文档')
  await desktop.click('.file-tab:has-text("阅读") .tab-close')
  await desktop.waitForSelector('.pdf-stage')
  await desktop.evaluate(() => window.reopen('C:\\阅读.docx'))
  await desktop.locator('.paper').getByText('应写回原始文档').waitFor()
  assert.equal(await desktop.locator('.open-progress').count(), 0)
  console.log('✓ Desktop IPC contract: open multiple files, reactivate tab and reopen written DOCX')

  const slow = await newPage()
  await slow.addInitScript(({ docx }) => {
    const files = new Map()
    const disk = new Map([['C:\\慢读.docx', docx]])
    window.__TAURI_INTERNALS__ = {
      transformCallback(handler) {
        window.reopen = path => handler({ payload: [path] })
        return 1
      },
      invoke: async (cmd, args) => {
        switch (cmd) {
          case 'plugin:event|listen': return 1
          case 'take_opened_files': return []
          case 'read_disk_file': {
            window.reading = args.path
            if (window.holdRead) await new Promise(resolve => { window.releaseRead = resolve })
            if (!disk.has(args.path)) throw new Error('找不到要打开的文件')
            return { path: args.path, name: args.path.slice(3), bytes: disk.get(args.path) }
          }
          case 'write_disk_file': disk.set(args.path, args.bytes); return
          case 'storage_dir': return 'C:\\青简'
          case 'save_file': files.set(args.file.id, structuredClone(args.file)); return
          case 'list_files': return structuredClone([...files.values()])
          case 'get_file': return structuredClone(files.get(args.id))
          default: throw new Error(`Unexpected desktop command: ${cmd}`)
        }
      },
    }
  }, { docx: [...word] })
  await slow.goto(url)
  await slow.waitForSelector('.home')
  await slow.evaluate(() => { window.holdRead = true })
  await slow.evaluate(() => window.reopen('C:\\慢读.docx'))
  await slow.waitForSelector('.open-progress')
  assert.match(await slow.textContent('.open-progress'), /正在打开文件/)
  assert.match(await slow.textContent('.open-progress'), /慢读\.docx/)
  await slow.waitForFunction(() => typeof window.releaseRead === 'function')
  await slow.waitForFunction(() => /正在读取/.test(document.querySelector('.open-progress')?.textContent || ''))
  await slow.evaluate(() => window.releaseRead())
  await slow.waitForSelector('.paper')
  await slow.waitForSelector('.open-progress', { state: 'detached' })
  await slow.evaluate(() => { window.holdRead = false })
  const failed = slow.waitForEvent('dialog')
  await slow.evaluate(() => window.reopen('C:\\缺失.docx'))
  const failDialog = await failed
  assert.match(failDialog.message(), /找不到要打开的文件/)
  await failDialog.accept()
  await slow.waitForSelector('.open-progress', { state: 'detached' })
  await slow.locator('.paper').waitFor()
  console.log('✓ Desktop open progress: shown while reading, dismissed when ready or failed')

  const android = await newPage({ userAgent: 'Mozilla/5.0 (Linux; Android 15)' })
  await android.addInitScript(() => {
    const files = new Map()
    window.__TAURI_INTERNALS__ = {
      invoke: async (cmd, args) => {
        if (cmd === 'list_files') return structuredClone([...files.values()])
        if (cmd === 'get_file') {
          if (window.holdRead) await new Promise(resolve => { window.releaseRead = resolve })
          return structuredClone(files.get(args.id))
        }
        if (cmd === 'save_file') {
          files.set(args.file.id, structuredClone(args.file))
          return
        }
        throw new Error(`Unexpected command: ${cmd}`)
      },
    }
    const read = File.prototype.arrayBuffer
    File.prototype.arrayBuffer = async function () {
      if (window.holdRead) await new Promise(resolve => { window.releaseRead = resolve })
      return read.call(this)
    }
  })
  await android.goto(url)
  await android.waitForSelector('.home')
  await android.evaluate(() => { window.holdRead = true })
  const picking = android.waitForEvent('filechooser')
  await android.click('[data-open="office"]')
  await (await picking).setFiles({ name: '手机文档.docx', buffer: word, mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })
  await android.waitForSelector('.open-progress')
  assert.match(await android.textContent('.open-progress'), /正在打开文件/)
  assert.match(await android.textContent('.open-progress'), /手机文档\.docx/)
  await android.waitForFunction(() => typeof window.releaseRead === 'function')
  await android.waitForFunction(() => /正在读取/.test(document.querySelector('.open-progress')?.textContent || ''))
  await android.evaluate(() => window.releaseRead())
  await android.waitForSelector('.paper')
  await android.waitForSelector('.open-progress', { state: 'detached' })
  await android.click('.tab-home')
  await android.waitForSelector('.home')
  await android.evaluate(() => { window.holdRead = false })
  await android.evaluate(() => {
    window.seenHint = ''
    const obs = new MutationObserver(() => {
      const text = document.querySelector('.open-progress')?.textContent || ''
      if (text) window.seenHint = text
    })
    obs.observe(document.body, { childList: true, subtree: true, characterData: true })
  })
  await android.click('.file-open:has-text("手机文档")')
  await android.waitForSelector('.paper')
  await android.waitForFunction(() => /手机文档/.test(window.seenHint || ''))
  await android.waitForSelector('.open-progress', { state: 'detached' })
  await android.click('.tab-home')
  await android.evaluate(() => { window.holdRead = false })
  const badPick = android.waitForEvent('filechooser')
  await android.click('[data-open="office"]')
  const failedOpen = android.waitForEvent('dialog')
  await (await badPick).setFiles({ name: '损坏.docx', buffer: Buffer.from('not-a-docx'), mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })
  const androidFail = await failedOpen
  assert.match(androidFail.message(), /无法打开文件/)
  await androidFail.accept()
  await android.waitForSelector('.open-progress', { state: 'detached' })
  console.log('✓ Android open progress: shown for picker and recent files, dismissed when ready or failed')

  const english = await browser.newPage({ viewport: { width: 1280, height: 840 } })
  english.on('pageerror', error => errors.push(error))
  await english.goto(url)
  await english.waitForSelector('.home')
  assert.equal(await english.textContent('h1'), 'Qingjian')
  assert.equal(await english.getAttribute('.lang-switch [data-lang="en"]', 'aria-pressed'), 'true')
  await english.click('.home [data-open-about]')
  await english.waitForSelector('.about-view')
  assert.equal(await english.textContent('[data-about-name]'), 'Qingjian')
  assert.match(await english.textContent('[data-about-version]'), /^\d+\.\d+\.\d+$/)
  await english.click('[data-lang="zh"]')
  await english.waitForSelector('.home, .about-view')
  await english.waitForFunction(() => document.documentElement.lang === 'zh-CN')
  assert.equal(await english.evaluate(() => localStorage.getItem('qingjian.uiLang')), 'zh')
  await english.close()
  console.log('✓ English default, About version, and Chinese switch')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
