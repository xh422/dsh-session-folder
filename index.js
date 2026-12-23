import { mkdir } from 'node:fs/promises'
import path from 'node:path'

export const inject = ['workingDirectory']

function pad(value, width = 2) {
  return String(value).padStart(width, '0')
}

function timestamp(date) {
  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
  ].join('') + '-' + [
    pad(date.getHours()),
    pad(date.getMinutes()),
    pad(date.getSeconds()),
  ].join('')
}

function safeSegment(value, fallback) {
  const cleaned = String(value ?? '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-').trim()
  return cleaned.length > 0 ? cleaned : fallback
}

function shortSessionId(sessionId) {
  const cleaned = String(sessionId ?? '').replace(/[^A-Za-z0-9_-]/g, '')
  return cleaned.slice(0, 8) || 'session'
}

export function apply(ctx, config = {}) {
  const rootConfig = typeof config.root === 'string' && config.root.trim().length > 0
    ? config.root.trim()
    : '工作区'
  const prefix = safeSegment(config.prefix, '会话')

  ctx.on('agent/created', async ({ agent, source }) => {
    const session = agent?.session
    const sessionId = session?.id
    try {
      if (source !== 'startup') return
      const header = session.header ?? {}
      if (header.parentSession || header.origin) return

      const baseDirectory = header.cwd ?? ctx.workingDirectory.defaultDirectory
      const root = path.resolve(baseDirectory, rootConfig)
      const folderName = `${prefix}-${timestamp(new Date())}-${shortSessionId(sessionId)}`
      const folder = path.join(root, folderName)

      await mkdir(folder, { recursive: true })
      const cwd = await ctx.workingDirectory.set(agent, folder)
      ctx.logger?.info?.(`session-folder: ${sessionId} -> ${cwd}`)
    } catch (error) {
      ctx.logger?.warn?.(`session-folder: failed for ${sessionId}: ${String(error)}`)
    }
  })
}
