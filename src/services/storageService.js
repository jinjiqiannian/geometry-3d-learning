/**
 * 统一存储抽象层（本地优先 + 预留个人服务器迁移接口）。
 *
 * 所有业务数据统一通过本模块读写，避免页面直接耦合 localStorage，
 * 未来切换至自建服务器时只需替换或扩展此层即可。
 */

const PREFIX = 'jidong_v4_'
const CONFIG_KEY = 'app_config'
const BACKUP_KEYS = ['review_items', 'commissions_state', 'weekend_events']

export const DEFAULT_CONFIG = {
  storageMode: 'local', // 'local' | 'server'
  serverUrl: '',
  serverToken: '',
  aiProviderMode: 'direct', // 'direct' | 'server-proxy'
  aiBaseUrl: 'https://api.deepseek.com/v1',
  aiApiKey: '',
  aiModel: 'deepseek-chat',
}

function safeStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage
    }
  } catch {
    // 隐私模式或受限环境兜底
  }
  return null
}

export function getItem(key, fallback = null) {
  const store = safeStorage()
  if (!store) return fallback
  try {
    const raw = store.getItem(PREFIX + key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

export function setItem(key, value) {
  const store = safeStorage()
  if (!store) return false
  try {
    store.setItem(PREFIX + key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export function removeItem(key) {
  const store = safeStorage()
  if (!store) return
  try {
    store.removeItem(PREFIX + key)
  } catch {
    // ignore
  }
}

export function getConfig() {
  const saved = getItem(CONFIG_KEY, {})
  return { ...DEFAULT_CONFIG, ...(saved && typeof saved === 'object' ? saved : {}) }
}

export function saveConfig(partial) {
  const next = { ...getConfig(), ...partial }
  setItem(CONFIG_KEY, next)
  return next
}

/** 导出全部学习数据为 JSON 字符串（不含敏感密钥） */
export function exportStudyData() {
  const data = {}
  for (const key of BACKUP_KEYS) {
    const val = getItem(key, null)
    if (val !== null) data[key] = val
  }
  return JSON.stringify(
    {
      schema: 'jidong-study-backup',
      version: 1,
      exportedAt: new Date().toISOString(),
      data,
    },
    null,
    2
  )
}

/** 导入 JSON 备份并覆盖对应学习记录 */
export function importStudyData(jsonText) {
  const parsed = JSON.parse(jsonText)
  if (!parsed || parsed.schema !== 'jidong-study-backup' || typeof parsed.data !== 'object') {
    throw new Error('备份文件格式不正确')
  }
  let restored = 0
  for (const key of BACKUP_KEYS) {
    if (key in parsed.data) {
      setItem(key, parsed.data[key])
      restored += 1
    }
  }
  return restored
}
