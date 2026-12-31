import assert from 'node:assert/strict'
import { stageError, userErrorMessage } from '../src/errors.ts'

assert.equal(userErrorMessage('权限不足', '无法打开文件'), '权限不足')
assert.match(stageError('read', '拒绝', '未知').message, /读取文件失败/)
assert.match(stageError('writeBack', '只读', '未知').message, /写回原件失败/)

console.log('errors.mjs ok')
