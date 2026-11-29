/**
 * 作文方向。
 *
 * 两层结构：
 * - MAIN_TOPICS：5 个主方向，用于筛选条与卡片主标签
 * - TOPICS：原有 10 个细分标签，保留为次要标签，各自映射到一个主方向
 *
 * 每条素材在 characters.json / quotes.json 里带 `mainTopic`（主方向 id），
 * 原来的 `topics` 数组保留为次要标签。
 */

export const MAIN_TOPICS = [
  {
    id: 'tech-humanity',
    label: '科技与人',
    desc: '工具与人的关系、AI 时代人的价值',
  },
  {
    id: 'adversity-persistence',
    label: '困境与坚持',
    desc: '逆境、长期主义、把一件事做到底',
  },
  {
    id: 'exploration-imagination',
    label: '探索与想象',
    desc: '未知、突破边界、想象力',
  },
  {
    id: 'heritage-culture',
    label: '传承与文化',
    desc: '传统文化的现代表达、审美与生活',
  },
  {
    id: 'individual-collective',
    label: '人与集体',
    desc: '个人选择与时代、合作、规则',
  },
]

export const MAIN_TOPIC_MAP = Object.fromEntries(
  MAIN_TOPICS.map((t) => [t.id, t])
)

/** 旧标签：保留为次要标签，`main` 指向所属主方向 */
export const TOPICS = [
  { id: 'tech-humanity', label: '科技与人文', desc: '工具与人的关系、AI 时代人的价值', main: 'tech-humanity' },
  { id: 'critical-thinking', label: '独立思考', desc: '信息辨别、答案与问题、不盲从', main: 'tech-humanity' },
  { id: 'youth-responsibility', label: '青年担当', desc: '个人选择与时代需要', main: 'individual-collective' },
  { id: 'persistence', label: '坚持与积累', desc: '长期主义、慢功夫、日复一日', main: 'adversity-persistence' },
  { id: 'setback-growth', label: '挫折与成长', desc: '逆境、试错、韧性', main: 'adversity-persistence' },
  { id: 'inheritance-innovation', label: '传承与创新', desc: '传统文化的现代表达', main: 'heritage-culture' },
  { id: 'ordinary-greatness', label: '平凡与伟大', desc: '普通岗位上的长期坚守', main: 'individual-collective' },
  { id: 'rules-flexibility', label: '规则与变通', desc: '原则性与灵活性', main: 'individual-collective' },
  { id: 'cooperation-competition', label: '合作与竞争', desc: '个体与集体、共赢与博弈', main: 'individual-collective' },
  { id: 'aesthetics-life', label: '审美与生活', desc: '美育、诗意栖居、生活态度', main: 'heritage-culture' },
]

export const TOPIC_MAP = Object.fromEntries(TOPICS.map((t) => [t.id, t]))

/** 取展示名：优先主方向，其次次要标签 */
export function topicLabel(id) {
  return MAIN_TOPIC_MAP[id]?.label || TOPIC_MAP[id]?.label || id
}

/** 次要标签 → 主方向 id */
export function mainTopicOf(id) {
  return TOPIC_MAP[id]?.main || id
}
