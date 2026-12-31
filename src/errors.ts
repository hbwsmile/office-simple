export type OpenStage = 'read' | 'parse' | 'cache' | 'writeBack'

export class StageError extends Error {
  readonly stage: OpenStage

  constructor(stage: OpenStage, message: string) {
    super(message)
    this.name = 'StageError'
    this.stage = stage
  }
}

export function stageError(stage: OpenStage, err: unknown, fallback: string): StageError {
  const detail = userErrorMessage(err, fallback)
  const prefix =
    stage === 'read'
      ? '读取文件失败'
      : stage === 'parse'
        ? '解析文件失败'
        : stage === 'cache'
          ? '写入应用缓存失败'
          : '写回原件失败'
  return new StageError(stage, `${prefix}：${detail}`)
}

export function userErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof StageError) return err.message
  if (err instanceof Error && err.message.trim()) return err.message
  if (typeof err === 'string' && err.trim()) return err
  return fallback
}

export function isStageError(err: unknown, stage?: OpenStage): err is StageError {
  return err instanceof StageError && (stage === undefined || err.stage === stage)
}