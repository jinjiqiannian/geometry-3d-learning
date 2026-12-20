/**
 * 统一 AI 服务抽象层（本地直连 API Key / 自建服务器代理双模式）。
 *
 * 第二期（AI 费曼打分与反考）与第三期（英语试卷识图/翻译纠错）
 * 均通过本模块发起请求，确保切换个人服务器代理时业务代码零改动。
 */

import { getConfig } from './storageService'

export function isAiConfigured() {
  const cfg = getConfig()
  if (cfg.aiProviderMode === 'server-proxy') {
    return Boolean(cfg.serverUrl?.trim())
  }
  return Boolean(cfg.aiApiKey?.trim() && cfg.aiBaseUrl?.trim())
}

function resolveEndpoint(cfg) {
  if (cfg.aiProviderMode === 'server-proxy') {
    const base = (cfg.serverUrl || '').replace(/\/+$/, '')
    return {
      url: `${base}/api/ai/chat`,
      headers: {
        'Content-Type': 'application/json',
        ...(cfg.serverToken ? { Authorization: `Bearer ${cfg.serverToken}` } : {}),
      },
    }
  }
  const base = (cfg.aiBaseUrl || '').replace(/\/+$/, '')
  return {
    url: `${base}/chat/completions`,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cfg.aiApiKey}`,
    },
  }
}

/**
 * 通用 OpenAI 兼容对话请求，支持纯文本与多模态图片消息。
 */
export async function chatCompletion({ messages, systemPrompt = '', temperature = 0.4 }) {
  const cfg = getConfig()
  if (!isAiConfigured()) {
    throw new Error('请先在「学习 → 设置」中配置 API Key 或个人服务器地址')
  }

  const { url, headers } = resolveEndpoint(cfg)
  const payloadMessages = systemPrompt
    ? [{ role: 'system', content: systemPrompt }, ...messages]
    : messages

  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: cfg.aiModel || 'deepseek-chat',
      messages: payloadMessages,
      temperature,
    }),
  })

  if (!res.ok) {
    const detail = await res.text().catch(() => '')
    throw new Error(`AI 请求失败（${res.status}）${detail ? `：${detail.slice(0, 120)}` : ''}`)
  }

  const json = await res.json()
  return json?.choices?.[0]?.message?.content ?? ''
}
