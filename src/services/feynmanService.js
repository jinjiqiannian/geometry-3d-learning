/**
 * AI 费曼学习法服务：
 * 1. evaluateFeynman —— 听用户讲解知识点/试卷，返回表达与掌握度打分、卡壳点及补充知识、追问。
 * 2. generatePaperQuestions —— 根据上传的试卷照片或题目文本，生成针对性反考问题。
 *
 * 统一通过 aiService 发起请求，自动兼容“本地 API Key 直连”与“个人服务器代理”双模式。
 */

import { chatCompletion } from './aiService'
import { SUBJECT_MAP } from './studyData'

/** 从模型输出中稳健提取 JSON 对象（兼容 ```json 代码块包裹） */
export function parseAiJson(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    throw new Error('AI 未返回有效内容')
  }
  const fenced = rawText.match(/```(?:json)?\s*([\s\S]*?)```/i)
  const candidate = fenced ? fenced[1].trim() : rawText.trim()
  const firstBrace = candidate.indexOf('{')
  const lastBrace = candidate.lastIndexOf('}')
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error('AI 返回格式无法解析为结构化报告，请重试')
  }
  return JSON.parse(candidate.slice(firstBrace, lastBrace + 1))
}

function clampScore(val, fallback = 70) {
  const n = Number(val)
  if (!Number.isFinite(n)) return fallback
  return Math.max(0, Math.min(100, Math.round(n)))
}

function buildUserContent(text, imageDataUrl) {
  if (!imageDataUrl) return text
  return [
    { type: 'text', text },
    { type: 'image_url', image_url: { url: imageDataUrl } },
  ]
}

/**
 * 评估用户的费曼讲解（支持纯文字讲解或结合试卷照片讲题）。
 */
export async function evaluateFeynman({
  subject = 'general',
  topic = '',
  explanation = '',
  imageDataUrl = '',
}) {
  const subjectLabel = SUBJECT_MAP[subject] || '通用学科'
  const systemPrompt = [
    '你是一位严格但善引导的高中全科费曼学习导师。',
    '学生正在用费曼学习法把一个知识点或试卷题目讲给你听。',
    '请从「表达清晰度 (expressionScore, 0-100)」和「知识掌握度 (masteryScore, 0-100)」打分，',
    '精准指出学生讲解中卡壳、模糊、跳步或理解错误的地方，并给出清晰、可直接背诵/应用的补充知识点。',
    '请仅返回合法 JSON，不要输出多余说明，格式如下：',
    '{',
    '  "expressionScore": 80,',
    '  "masteryScore": 75,',
    '  "summary": "一句到两句整体评价",',
    '  "stuckPoints": [',
    '    { "point": "卡壳点标题", "supplement": "对应的补充知识点与正确理解" }',
    '  ],',
    '  "followUpQuestion": "一个直击薄弱处的追问"',
    '}',
  ].join('\n')

  const userText = [
    `学科：${subjectLabel}`,
    topic.trim() ? `主题/题目：${topic.trim()}` : '主题/题目：见附带试卷图片或讲解内容',
    `学生的讲解：\n${explanation.trim()}`,
  ].join('\n\n')

  const raw = await chatCompletion({
    systemPrompt,
    messages: [{ role: 'user', content: buildUserContent(userText, imageDataUrl) }],
    temperature: 0.3,
  })

  const parsed = parseAiJson(raw)
  const stuckPoints = Array.isArray(parsed.stuckPoints)
    ? parsed.stuckPoints
        .filter((item) => item && (item.point || item.supplement))
        .map((item) => ({
          point: String(item.point || '待巩固知识点').trim(),
          supplement: String(item.supplement || '').trim(),
        }))
    : []

  return {
    expressionScore: clampScore(parsed.expressionScore),
    masteryScore: clampScore(parsed.masteryScore),
    summary: String(parsed.summary || '已完成本次费曼评估。').trim(),
    stuckPoints,
    followUpQuestion: String(parsed.followUpQuestion || '').trim(),
  }
}

/**
 * 根据上传的试卷/作业照片或题目文本，生成针对性反考问题。
 */
export async function generatePaperQuestions({
  subject = 'general',
  paperText = '',
  imageDataUrl = '',
}) {
  const subjectLabel = SUBJECT_MAP[subject] || '通用学科'
  const systemPrompt = [
    '你是一位擅长费曼反考法的高中全科老师。',
    '请根据学生提供的试卷、作业或题目，提出 3 个层层递进的考察问题（由基础概念到易错细节再到迁移应用），检验学生是否真正掌握。',
    '请仅返回合法 JSON，格式如下：',
    '{',
    '  "paperSummary": "一句话概括这份试卷/题目的核心考点",',
    '  "questions": [',
    '    { "question": "具体反考问题", "focus": "这道题考察的核心能力或易错点" }',
    '  ]',
    '}',
  ].join('\n')

  const userText = [
    `学科：${subjectLabel}`,
    paperText.trim()
      ? `题目/卷子内容：\n${paperText.trim()}`
      : '请仔细识别附带图片中的试卷或题目，并据此出 3 道反考题。',
  ].join('\n\n')

  const raw = await chatCompletion({
    systemPrompt,
    messages: [{ role: 'user', content: buildUserContent(userText, imageDataUrl) }],
    temperature: 0.4,
  })

  const parsed = parseAiJson(raw)
  const questions = Array.isArray(parsed.questions)
    ? parsed.questions
        .filter((q) => q && q.question)
        .map((q) => ({
          question: String(q.question).trim(),
          focus: String(q.focus || '核心掌握度检测').trim(),
        }))
    : []

  return {
    paperSummary: String(parsed.paperSummary || '已提炼核心考点，请逐题讲给 AI 听。').trim(),
    questions,
  }
}
