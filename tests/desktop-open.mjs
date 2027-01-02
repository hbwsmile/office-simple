import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Document, Packer, Paragraph } from 'docx'
import { chromium } from 'playwright'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const fixtureDir = join(root, '.tmp-desktop-open')
mkdirSync(fixtureDir, { recursive: true })
const copyPath = join(fixtureDir, 'sample.docx')
const envFixture = process.env.QINGJIAN_DESKTOP_OPEN_FIXTURE
if (envFixture) {
  copyFileSync(envFixture, copyPath)
} else {
  const generated = await Packer.toBuffer(new Document({
    sections: [{ children: [new Paragraph('desktop-open fixture')] }],
  }))
  writeFileSync(copyPath, generated)
}
const sha = (path) => createHash('sha256').update(readFileSync(path)).digest('hex')
const beforeHash = sha(copyPath)
const word = readFileSync(copyPath)

const dist = join(root, 'dist')
const { spawn } = await import('node:child_process')
const server = spawn('npx', ['vite', 'preview', '--host', '127.0.0.1', '--port', '4175'], {
  cwd: root,
  stdio: ['ignore', 'pipe', 'pipe'],
})
await new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error('preview timeout')), 30_000)
  const onData = (chunk) => {
    if (chunk.toString().includes('4175')) {
      clearTimeout(timer)
      resolve()
    }
  }
  server.stdout.on('data', onData)
  server.stderr.on('data', onData)
})
const url = 'http://127.0.0.1:4175'

const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  const ipcLog = async (target) => target.evaluate(() => [...(window.__calls ?? [])])
  await page.exposeFunction('nodeWriteDisk', (path, bytes) => {
    writeFileSync(path, Buffer.from(bytes))
  })
  await page.addInitScript(({ docxPath, docxBytes }) => {
    const files = new Map()
    const disk = new Map([[docxPath, docxBytes]])
    window.test = {
      reopen(path) {
        window.__reopen?.(path)
      },
    }
    window.__calls = []
    const inner = {
      transformCallback(handler) {
        window.__reopen = (path) => handler({ payload: [path] })
        return 1
      },
      invoke: async (cmd, args) => {
        window.__calls.push(cmd)
        switch (cmd) {
          case 'plugin:event|listen':
            return 1
          case 'take_open_path_errors':
            return []
          case 'take_opened_files':
            return [docxPath]
          case 'read_disk_file':
            return { path: args.path, name: 'sample.docx', bytes: disk.get(args.path) }
          case 'write_disk_file':
            if (!Array.isArray(args.bytes)) throw '写盘参数必须是 bytes 数组'
            disk.set(args.path, args.bytes)
            await window.nodeWriteDisk(args.path, args.bytes)
            return
          case 'storage_dir':
            return 'C:\\青简'
          case 'save_file':
            files.set(args.file.id, structuredClone(args.file))
            return
          case 'list_files':
            return structuredClone([...files.values()])
          case 'get_file':
            return structuredClone(files.get(args.id))
          default:
            throw new Error(`Unexpected: ${cmd}`)
        }
      },
    }
    window.__TAURI_INTERNALS__ = inner
  }, { docxPath: copyPath, docxBytes: [...word] })

  await page.goto(url)
  await page.waitForSelector('.paper')
  assert.deepEqual(
    (await ipcLog(page)).filter((cmd) => cmd === 'write_disk_file'),
    [],
    'opening must not write back to source',
  )
  assert.equal(sha(copyPath), beforeHash, 'source hash unchanged after open')

  await page.fill('.paper', '打开后编辑但未保存到原件')
  await page.click('.file-tab .tab-close')
  await page.waitForSelector('.home')
  assert.deepEqual(
    (await ipcLog(page)).filter((cmd) => cmd === 'write_disk_file'),
    [],
    'autosave must not write back without explicit save',
  )

  await page.evaluate((path) => window.test.reopen(path), copyPath)
  await page.waitForSelector('.paper')
  const reopened = await page.locator('.paper').innerText()
  assert.ok(!reopened.includes('打开后编辑但未保存到原件'), 'disk file still original without save-to-source')

  await page.fill('.paper', '显式保存内容')
  await page.click('button[data-act="save"]')
  await page.waitForFunction(() => window.__calls?.includes('write_disk_file'))
  assert.ok((await ipcLog(page)).includes('write_disk_file'), 'explicit save writes back')
  assert.notEqual(sha(copyPath), beforeHash, 'source changes only after explicit save')

  const page2 = await browser.newPage()
  await page2.addInitScript(({ docxPath, docxBytes }) => {
    window.__TAURI_INTERNALS__ = {
      transformCallback(handler) {
        window.__reopen = (path) => handler({ payload: [path] })
        return 1
      },
      invoke: async (cmd, args) => {
        switch (cmd) {
          case 'plugin:event|listen':
            return 1
          case 'take_open_path_errors':
            return []
          case 'take_opened_files':
            return [docxPath]
          case 'read_disk_file':
            return { path: args.path, name: 'sample.docx', bytes: docxBytes }
          case 'write_disk_file':
            throw '拒绝写回'
          case 'storage_dir':
            return 'C:\\青简'
          case 'save_file':
            throw '缓存失败'
          case 'list_files':
            return []
          default:
            throw new Error(cmd)
        }
      },
    }
  }, { docxPath: copyPath, docxBytes: [...word] })

  let cacheFailMessage = ''
  page2.on('dialog', async (dialog) => {
    cacheFailMessage = dialog.message()
    await dialog.accept()
  })
  await page2.goto(url)
  await page2.waitForSelector('.paper')
  assert.ok(cacheFailMessage === '', 'cache failure still shows document without format error')

  const page3 = await browser.newPage()
  let readError = ''
  page3.on('dialog', async (dialog) => {
    readError = dialog.message()
    await dialog.accept()
  })
  await page3.addInitScript(() => {
    window.__TAURI_INTERNALS__ = {
      transformCallback() {
        return 1
      },
      invoke: async (cmd) => {
        if (cmd === 'plugin:event|listen') return 1
        if (cmd === 'take_open_path_errors') return []
        if (cmd === 'take_opened_files') return ['C:\\missing.docx']
        if (cmd === 'read_disk_file') throw '路径不存在'
        return
      },
    }
  })
  await page3.goto(url)
  await page3.waitForTimeout(500)
  assert.match(readError, /读取文件失败/)

  console.log('desktop-open.mjs ok')
} finally {
  await browser.close()
  server.kill()
}