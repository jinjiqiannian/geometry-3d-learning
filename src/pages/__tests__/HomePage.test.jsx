import { render, screen, fireEvent, within, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { vi } from 'vitest'
import { MAIN_TOPIC_MAP } from '../../data/composition/topics'
import HomePage from '../HomePage'
import MaterialsPage from '../MaterialsPage'
import StudyHubPage from '../StudyHubPage'
import EnglishPage from '../EnglishPage'
import PapersPage from '../PapersPage'
import characters from '../../data/composition/characters.json'
import * as aiService from '../../services/aiService'
import { getDueReviewItems } from '../../services/studyData'
import {
  exportStudyData,
  pullBackupFromServer,
  pushBackupToServer,
  saveConfig,
} from '../../services/storageService'

const verifiedNames = characters.filter((c) => c.verified).map((c) => c.name)

function renderWithRouter(ui, entries = ['/']) {
  return render(<MemoryRouter initialEntries={entries}>{ui}</MemoryRouter>)
}

beforeEach(() => {
  window.localStorage.clear()
})

describe('HomePage（全局学习中枢）', () => {
  it('展示今日行动引导与全部学习专区入口', () => {
    renderWithRouter(<HomePage />)
    expect(screen.getByText('艾宾浩斯待复习')).toBeTruthy()
    expect(screen.getByText('每日委托')).toBeTruthy()

    const hub = screen.getByRole('region', { name: '学习专区' })
    expect(within(hub).getByRole('link', { name: /学习与复习/ })).toHaveAttribute('href', '/study')
    expect(within(hub).getByRole('link', { name: /语文素材库/ })).toHaveAttribute('href', '/materials')
    expect(within(hub).getByRole('link', { name: /英语精析/ })).toHaveAttribute('href', '/english')
    expect(within(hub).getByRole('link', { name: /试卷与挑战/ })).toHaveAttribute('href', '/papers')
  })

  it('保留紧凑版已核实今日人物卡片且支持换一批', () => {
    renderWithRouter(<HomePage />)
    const articles = screen.getAllByRole('article')
    expect(articles).toHaveLength(1)

    const shown = verifiedNames.some((name) => screen.queryAllByText(name).length > 0)
    expect(shown).toBe(true)

    const btn = screen.getByRole('button', { name: '换一批' })
    fireEvent.click(btn)
    const stillShown = verifiedNames.some((name) => screen.queryAllByText(name).length > 0)
    expect(stillShown).toBe(true)
  })

  it('首页人物卡只链接到该人物的主方向', () => {
    renderWithRouter(<HomePage />)
    const personCard = screen.getByRole('article')
    const person = characters.find(
      (c) => c.name === within(personCard).getByRole('heading').textContent
    )
    expect(person.verified).toBe(true)
    const link = within(personCard).getByRole('link')
    expect(link).toHaveAccessibleName(MAIN_TOPIC_MAP[person.mainTopic].label)
    expect(link).toHaveAttribute('href', `/materials?topic=${person.mainTopic}`)
  })
})

describe('StudyHubPage（艾宾浩斯复习与每日委托）', () => {
  it('默认展示待复习卡片，展开参考要点并评分后推进复习进度', () => {
    renderWithRouter(<StudyHubPage />)
    expect(screen.getByText(/今日待复习 3 条/)).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: '展开参考要点对照' }))
    fireEvent.click(screen.getByRole('button', { name: /记住了/ }))
    expect(screen.getByText(/今日待复习 2 条/)).toBeTruthy()
  })

  it('支持切换每日委托标签并打卡更新进度', () => {
    renderWithRouter(
      <Routes>
        <Route path="/study" element={<StudyHubPage />} />
      </Routes>,
      ['/study?tab=commissions']
    )
    expect(screen.getByText('0 / 4')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /精读今日 1 条人物素材/ }))
    expect(screen.getByText('1 / 4')).toBeTruthy()
  })

  it('AI 费曼打分后展示分数与卡壳点，并可一键加入艾宾浩斯复习', async () => {
    const spy = vi.spyOn(aiService, 'chatCompletion').mockResolvedValueOnce(
      JSON.stringify({
        expressionScore: 86,
        masteryScore: 74,
        summary: '主干思路清楚，但漏掉了定义域边界检查。',
        stuckPoints: [
          {
            point: '极值点判定漏查端点',
            supplement: '求导找驻点后必须比较区间端点函数值。',
          },
        ],
        followUpQuestion: '若函数在闭区间端点处不可导怎么处理？',
      })
    )

    renderWithRouter(
      <Routes>
        <Route path="/study" element={<StudyHubPage />} />
      </Routes>,
      ['/study?tab=feynman']
    )

    expect(screen.getByText(/今日待复习 3 条/)).toBeTruthy()
    fireEvent.change(screen.getByLabelText(/你的讲解/), {
      target: { value: '求导等于零的点就是函数的极值点。' },
    })
    fireEvent.click(screen.getByRole('button', { name: '提交给 AI 打分与找卡壳点' }))

    await waitFor(() => {
      expect(screen.getByText('86')).toBeTruthy()
      expect(screen.getByText('74')).toBeTruthy()
      expect(screen.getByText('极值点判定漏查端点')).toBeTruthy()
    })

    fireEvent.click(screen.getByRole('button', { name: '+ 加入艾宾浩斯复习' }))
    expect(screen.getByText(/今日待复习 4 条/)).toBeTruthy()

    spy.mockRestore()
  })

  it('拍卷子 AI 反考生成问题后可一键带入讲给 AI 听', async () => {
    const spy = vi.spyOn(aiService, 'chatCompletion').mockResolvedValueOnce(
      JSON.stringify({
        paperSummary: '本题考查函数单调性与参数讨论。',
        questions: [
          {
            question: '为什么需要对参数 a 进行分类讨论？',
            focus: '导函数零点与定义域的相对位置关系',
          },
        ],
      })
    )

    renderWithRouter(
      <Routes>
        <Route path="/study" element={<StudyHubPage />} />
      </Routes>,
      ['/study?tab=feynman']
    )

    fireEvent.click(screen.getByRole('button', { name: '拍卷子 AI 反考' }))
    fireEvent.change(screen.getByLabelText(/粘贴题目/), {
      target: { value: '已知 f(x) = ax - ln x，讨论其单调性。' },
    })
    fireEvent.click(screen.getByRole('button', { name: '让 AI 针对卷子反考我' }))

    await waitFor(() => {
      expect(screen.getByText(/为什么需要对参数 a 进行分类讨论/)).toBeTruthy()
    })

    fireEvent.click(screen.getByRole('button', { name: '我来给 AI 讲这道题' }))
    expect(screen.getByLabelText(/知识点 \/ 题目/).value).toContain('参数 a')

    spy.mockRestore()
  })
})

describe('MaterialsPage', () => {
  it('按主方向筛选后只显示该方向的素材', () => {
    renderWithRouter(<MaterialsPage />, [
      '/materials?topic=adversity-persistence',
    ])
    expect(screen.getAllByText('困境与坚持').length).toBeGreaterThan(0)
    expect(screen.getByText('张桂梅')).toBeTruthy()
  })

  it('兼容旧标签参数（?topic=persistence）', () => {
    renderWithRouter(<MaterialsPage />, ['/materials?topic=persistence'])
    expect(screen.getByText('张桂梅')).toBeTruthy()
  })

  it('无素材的方向给出明确说明，而不是空白', () => {
    renderWithRouter(<MaterialsPage />, [
      '/materials?topic=exploration-imagination',
    ])
    expect(screen.getByText(/还没有已核实的素材/)).toBeTruthy()
  })

  it('筛选条只显示有素材的方向', () => {
    renderWithRouter(<MaterialsPage />)
    expect(screen.queryByRole('button', { name: /探索与想象/ })).toBeNull()
  })

  it('未审定的素材不渲染三段内容', () => {
    const { container } = renderWithRouter(<MaterialsPage />)
    const anyReviewed = characters.some((c) => c.reviewed === true)
    if (!anyReviewed) {
      expect(container.querySelector('.mat-fitfor')).toBeNull()
      expect(container.querySelector('.mat-thesis')).toBeNull()
      expect(container.querySelector('.mat-demo')).toBeNull()
    }
  })

  it('包含扩充的小众已核实人物素材（如俞鸿儒、马宇）', () => {
    renderWithRouter(<MaterialsPage />)
    expect(screen.getByText('俞鸿儒')).toBeTruthy()
    expect(screen.getByText('马宇')).toBeTruthy()
  })
})

describe('EnglishPage（高考英语精析）', () => {
  it('提取高考高频生词与长难句，并支持一键加入艾宾浩斯复习', async () => {
    const spy = vi.spyOn(aiService, 'chatCompletion').mockResolvedValueOnce(
      JSON.stringify({
        summary: '短文讨论城市绿化如何缓解热岛效应。',
        vocabulary: [
          {
            word: 'address',
            phonetic: '/əˈdres/',
            partOfSpeech: 'v.',
            meaning: '设法解决（熟词生义）',
            level: '高考3500高频',
            reason: '阅读题干常见同义替换 solve',
            example: 'Cities are taking steps to address the heat.',
          },
        ],
        sentences: [
          {
            original: 'What matters most is how communities sustain green spaces.',
            structure: '主语从句 What matters most + 系动词 is + 表语从句 how...',
            translation: '最重要的是社区如何持续维护绿地。',
            grammarNote: 'what 引导主语从句并在从句中作主语',
          },
        ],
      })
    )

    renderWithRouter(<EnglishPage />)
    const beforeDue = getDueReviewItems().length

    fireEvent.change(screen.getByLabelText(/粘贴英文段落/), {
      target: { value: 'Cities are taking steps to address the urban heat.' },
    })
    fireEvent.click(screen.getByRole('button', { name: '提取高考 3500 高频词与长难句' }))

    await waitFor(() => {
      expect(screen.getByText('address')).toBeTruthy()
      expect(screen.getByText(/设法解决/)).toBeTruthy()
      expect(screen.getByText(/长难句拆解/)).toBeTruthy()
    })

    const addButtons = screen.getAllByRole('button', { name: '+ 加入艾宾浩斯复习' })
    fireEvent.click(addButtons[0])
    expect(getDueReviewItems().length).toBe(beforeDue + 1)

    spy.mockRestore()
  })

  it('口述翻译纠错返回评分并指出影响做题的理解偏差', async () => {
    const spy = vi.spyOn(aiService, 'chatCompletion').mockResolvedValueOnce(
      JSON.stringify({
        accuracyScore: 78,
        summary: '大意基本正确，但转折词后面的否定含义看反了。',
        mistakes: [
          {
            originalSnippet: 'far from being solved',
            userVersion: '快要解决了',
            correctVersion: '远未得到解决',
            examImpact: '会把作者的担忧态度误判为乐观，导致主旨题选错。',
          },
        ],
      })
    )

    renderWithRouter(<EnglishPage />)
    fireEvent.click(screen.getByRole('tab', { name: '口述翻译纠错' }))
    fireEvent.change(screen.getByLabelText(/英文原文/), {
      target: { value: 'The problem is far from being solved.' },
    })
    fireEvent.change(screen.getByLabelText(/你的口述 \/ 文字翻译/), {
      target: { value: '这个问题快要解决了。' },
    })
    fireEvent.click(screen.getByRole('button', { name: '诊断翻译并定位做题误区' }))

    await waitFor(() => {
      expect(screen.getByText('78')).toBeTruthy()
      expect(screen.getByText(/远未得到解决/)).toBeTruthy()
      expect(screen.getByText(/导致主旨题选错/)).toBeTruthy()
    })

    spy.mockRestore()
  })
})

describe('PapersPage 与个人服务器同步', () => {
  it('录入多学科试卷与卡壳点后自动存档并加入艾宾浩斯复习队列', () => {
    renderWithRouter(<PapersPage />)
    const beforeDue = getDueReviewItems().length

    fireEvent.change(screen.getByLabelText('学科'), { target: { value: 'physics' } })
    fireEvent.change(screen.getByLabelText('试卷名称'), { target: { value: '高三一模物理卷' } })
    fireEvent.change(screen.getByLabelText(/得分/), { target: { value: '86' } })
    fireEvent.change(screen.getByLabelText('满分'), { target: { value: '100' } })
    fireEvent.change(screen.getByLabelText(/错题复盘/), { target: { value: '电磁感应双杆模型动量守恒条件漏判' } })
    fireEvent.click(screen.getByRole('button', { name: '保存本次试卷记录' }))

    expect(screen.getByText('高三一模物理卷')).toBeTruthy()
    expect(screen.getByText(/得分率 86%/)).toBeTruthy()
    expect(getDueReviewItems().length).toBe(beforeDue + 1)
  })

  it('支持通过 PUT / GET /api/study/backup 与个人服务器双向同步', async () => {
    saveConfig({ serverUrl: 'https://my-server.example.com/', serverToken: 'tok-1' })
    const backupJson = exportStudyData()
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({ ok: true, status: 200 })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => backupJson,
      })

    await expect(pushBackupToServer()).resolves.toBe(true)
    expect(fetchSpy).toHaveBeenCalledWith(
      'https://my-server.example.com/api/study/backup',
      expect.objectContaining({ method: 'PUT' })
    )

    const restored = await pullBackupFromServer()
    expect(restored).toBeGreaterThanOrEqual(0)
    expect(fetchSpy).toHaveBeenCalledWith(
      'https://my-server.example.com/api/study/backup',
      expect.objectContaining({ method: 'GET' })
    )

    fetchSpy.mockRestore()
  })
})
