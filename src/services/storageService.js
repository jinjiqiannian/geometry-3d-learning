/**
 * 统一存储抽象层（本地优先 + 预留个人服务器迁移接口）。
 *
 * 所有业务数据统一通过本模块读写，避免页面直接耦合 localStorage，
 * 未来切换至自建服务器时只需替换或扩展此层即可。
 */

const PREFIX = 'jidong_v4_'
const CONFIG_KEY = 'app_config'
const BACKUP_KEYS = ['review_items', 'commissions_state', 'weekend_events', 'paper_records']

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

/**
 * 个人服务器双向同步协议（REST）：
 * - 上传：PUT {serverUrl}/api/study/backup  (Body: jidong-study-backup JSON)
 * - 拉取：GET {serverUrl}/api/study/backup  (Resp: jidong-study-backup JSON)
 */
function buildServerEndpoint(cfg) {
  const base = (cfg.serverUrl || '').trim().replace(/\/+$/, '')
  if (!base) {
    throw new Error('请先填写个人服务器地址（Server URL）')
  }
  return {
    url: `${base}/api/study/backup`,
    headers: {
      'Content-Type': 'application/json',
      ...(cfg.serverToken ? { Authorization: `Bearer ${cfg.serverToken}` } : {}),
    },
  }
}

export async function pushBackupToServer() {
  const cfg = getConfig()
  const { url, headers } = buildServerEndpoint(cfg)
  const payload = exportStudyData()
  const res = await fetch(url, {
    method: 'PUT',
    headers,
    body: payload,
  })
  if (!res.ok) {
    throw new Error(`上传同步失败（HTTP ${res.status}）`)
  }
  return true
}

export async function pullBackupFromServer() {
  const cfg = getConfig()
  const { url, headers } = buildServerEndpoint(cfg)
  const res = await fetch(url, {
    method: 'GET',
    headers,
  })
  if (!res.ok) {
    throw new Error(`拉取同步失败（HTTP ${res.status}）`)
  }
  const text = await res.text()
  return importStudyData(text)
}
