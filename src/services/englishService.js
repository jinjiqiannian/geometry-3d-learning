/**
 * 英语试卷精析 AI 服务：
 * 1. analyzeEnglishPaper —— 提取高考 3500 必考高频生词（含熟词生义）+ 长难句主干拆解。
 * 2. evaluateOralTranslation —— 对比原文与用户口述/文字翻译，指出误译与导致做题出错的关键点。
 */

import { chatCompletion } from './aiService'
import { parseAiJson } from './feynmanService'

function buildUserContent(text, imageDataUrl) {
  if (!imageDataUrl) return text
  return [
    { type: 'text', text },
    { type: 'image_url', image_url: { url: imageDataUrl } },
  ]
}

function clampScore(val, fallback = 75) {
  const n = Number(val)
  if (!Number.isFinite(n)) return fallback
  return Math.max(0, Math.min(100, Math.round(n)))
}

/**
 * 分析英语试卷/阅读文章：筛选高考 3500 必背高频词与长难句。
 */
export async function analyzeEnglishPaper({ paperText = '', imageDataUrl = '' }) {
  const systemPrompt = [
    '你是一位资深中国高考英语命题与阅卷教研员。',
    '请分析学生上传的英语试卷照片或英文文章，做两件事：',
    '1. 筛选最值得背诵的 5-8 个单词/短语（仅限高考 3500 必考高频词、熟词生义、阅读题干高频替换词；忽略初中基础词和生僻超纲专有名词）。',
    '2. 挑出 2-3 个最容易读晕的长难句，拆解主干结构、从句关系与精准中文翻译。',
    '请仅返回合法 JSON，格式如下：',
    '{',
    '  "summary": "一句话概括文章主旨",',
    '  "vocabulary": [',
    '    {',
    '      "word": "address",',
    '      "phonetic": "/əˈdres/",',
    '      "partOfSpeech": "v.",',
    '      "meaning": "处理，设法解决（熟词生义）",',
    '      "level": "高考3500高频",',
    '      "reason": "阅读理解中极高频的熟词生义，常同义替换 solve/tackle",',
    '      "example": "The policy aims to address the issue."',
    '    }',
    '  ],',
    '  "sentences": [',
    '    {',
    '      "original": "英文原句",',
    '      "structure": "主干 + 从句/非谓语拆解说明",',
    '      "translation": "地道中文翻译",',
    '      "grammarNote": "易错语法或逻辑转折提示"',
    '    }',
    '  ]',
    '}',
  ].join('\n')

  const userText = paperText.trim()
    ? `请分析以下英语试卷/文章：\n\n${paperText.trim()}`
    : '请识别图片中的英语试卷或文章，筛选高考 3500 高频必背生词并拆解长难句。'

  const raw = await chatCompletion({
    systemPrompt,
    messages: [{ role: 'user', content: buildUserContent(userText, imageDataUrl) }],
    temperature: 0.3,
  })

  const parsed = parseAiJson(raw)
  const vocabulary = Array.isArray(parsed.vocabulary)
    ? parsed.vocabulary
        .filter((v) => v && v.word)
        .map((v) => ({
          word: String(v.word).trim(),
          phonetic: String(v.phonetic || '').trim(),
          partOfSpeech: String(v.partOfSpeech || '').trim(),
          meaning: String(v.meaning || '').trim(),
          level: String(v.level || '高考高频').trim(),
          reason: String(v.reason || '').trim(),
          example: String(v.example || '').trim(),
        }))
    : []

  const sentences = Array.isArray(parsed.sentences)
    ? parsed.sentences
        .filter((s) => s && s.original)
        .map((s) => ({
          original: String(s.original).trim(),
          structure: String(s.structure || '').trim(),
          translation: String(s.translation || '').trim(),
          grammarNote: String(s.grammarNote || '').trim(),
        }))
    : []

  return {
    summary: String(parsed.summary || '已完成英语试卷精析。').trim(),
    vocabulary,
    sentences,
  }
}

/**
 * 评估学生对英语文章的口述/文字翻译，找出误译和影响做题理解的关键偏差。
 */
export async function evaluateOralTranslation({
  sourceText = '',
  userTranslation = '',
  imageDataUrl = '',
}) {
  const systemPrompt = [
    '你是一位中国高考英语阅读理解辅导专家。',
    '学生正在口述翻译一篇英语文章或段落。请对照英文原文，评估学生的中文翻译是否准确，',
    '重点找出翻错、漏译、主被动混淆或逻辑关系看反的地方，并明确指出“这处理解错误会如何导致做题选错”。',
    '请仅返回合法 JSON，格式如下：',
    '{',
    '  "accuracyScore": 82,',
    '  "summary": "一句话评价整体理解与翻译准确度",',
    '  "mistakes": [',
    '    {',
    '      "originalSnippet": "原文关键片段",',
    '      "userVersion": "学生的翻译",',
    '      "correctVersion": "更准确的中文理解",',
    '      "examImpact": "为什么这处偏差会导致阅读题/完形题选错"',
    '    }',
    '  ]',
    '}',
  ].join('\n')

  const userText = [
    sourceText.trim()
      ? `英文原文：\n${sourceText.trim()}`
      : '英文原文见附带图片。',
    `学生的口述/文字翻译：\n${userTranslation.trim()}`,
  ].join('\n\n')

  const raw = await chatCompletion({
    systemPrompt,
    messages: [{ role: 'user', content: buildUserContent(userText, imageDataUrl) }],
    temperature: 0.3,
  })

  const parsed = parseAiJson(raw)
  const mistakes = Array.isArray(parsed.mistakes)
    ? parsed.mistakes
        .filter((m) => m && (m.originalSnippet || m.correctVersion))
        .map((m) => ({
          originalSnippet: String(m.originalSnippet || '').trim(),
          userVersion: String(m.userVersion || '').trim(),
          correctVersion: String(m.correctVersion || '').trim(),
          examImpact: String(m.examImpact || '').trim(),
        }))
    : []

  return {
    accuracyScore: clampScore(parsed.accuracyScore),
    summary: String(parsed.summary || '已完成翻译理解诊断。').trim(),
    mistakes,
  }
}
