import assert from 'node:assert/strict'

function userErrorMessage(err, fallback) {
  if (err instanceof Error && err.message.trim()) return err.message
  if (typeof err === 'string' && err.trim()) return err
  return fallback
}

function stageError(stage, err, fallback) {
  const detail = userErrorMessage(err, fallback)
  const prefix =
    stage === 'read'
      ? '读取文件失败'
      : stage === 'parse'
        ? '解析文件失败'
        : stage === 'cache'
          ? '写入应用缓存失败'
          : '写回原件失败'
  return new Error(`${prefix}：${detail}`)
}

assert.equal(userErrorMessage('权限不足', '无法打开文件'), '权限不足')
assert.match(stageError('read', '拒绝', '未知').message, /读取文件失败/)
assert.match(stageError('writeBack', '只读', '未知').message, /写回原件失败/)

console.log('errors.mjs ok')
