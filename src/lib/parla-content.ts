export type LevelId = "a1" | "a2" | "b1" | "b2"

export type Level = {
  id: LevelId
  cefr: string
  title: string
  summary: string
  canDo: Array<string>
}

export type ScenarioCategory =
  | "Everyday"
  | "Travel"
  | "Work"
  | "Food"
  | "Urgent"

export type Scenario = {
  id: string
  title: string
  category: ScenarioCategory
  levelId: LevelId
  duration: string
  summary: string
  learnerRole: string
  agentRole: string
  objective: string
  focus: Array<string>
  opener: string
  coachingTip: string
  outcomes: Array<string>
}

export type SessionRecap = {
  id: string
  scenarioId: string
  score: number
  strengths: Array<string>
  corrections: Array<string>
  messageCorrections?: Array<{
    originalIndex: number
    correction: string
  }>
  transcript?: Array<{
    speaker: string
    text: string
  }>
  createdAt?: number
}

export const levels: Array<Level> = [
  {
    id: "a1",
    cefr: "A1",
    title: "First Exchanges",
    summary:
      "Short, survival-style conversations for greetings, directions, and basic requests.",
    canDo: [
      "Introduce yourself and ask simple questions.",
      "Handle short service interactions.",
      "Understand predictable replies in slow speech.",
    ],
  }
]

export const featuredScenarioIds = [
  "bar-order",
  "buy-train-ticket",
  "hotel-checkin",
]

export const primaryNavigation = [
  { to: "/", label: "Home" },
  { to: "/scenarios", label: "Scenarios" },
  { to: "/levels", label: "Levels" },
  { to: "/progress", label: "Progress" },
] as const

export function getLevel(levelId: string) {
  return levels.find((level) => level.id === levelId)
}

export function getScenario(scenarios: Array<Scenario>, scenarioId: string) {
  return scenarios.find((scenario) => scenario.id === scenarioId)
}

export function getScenariosByLevel(scenarios: Array<Scenario>, levelId: string) {
  return scenarios.filter((scenario) => scenario.levelId === levelId)
}

export function getFeaturedScenarios(scenarios: Array<Scenario>) {
  return featuredScenarioIds
    .map((scenarioId) => getScenario(scenarios, scenarioId))
    .filter((scenario): scenario is Scenario => Boolean(scenario))
}

export function getScenarioCount(scenarios: Array<Scenario>, levelId: LevelId) {
  return scenarios.filter((scenario) => scenario.levelId === levelId).length
}

export function getScenarioCategories(scenarios: Array<Scenario>) {
  return Array.from(
    new Set(scenarios.map((scenario) => scenario.category))
  )
}

export function getLevelCoverage(
  scenarios: Array<Scenario>,
  recaps: Array<SessionRecap>,
  levelId: LevelId
) {
  const levelScenarios = getScenariosByLevel(scenarios, levelId)
  const totalScenarios = levelScenarios.length

  if (totalScenarios === 0) {
    return {
      completion: 0,
      completedScenarios: 0,
      totalScenarios,
    }
  }

  const completedScenarioIds = new Set(recaps.map((recap) => recap.scenarioId))
  const completedScenarios = levelScenarios.filter((scenario) =>
    completedScenarioIds.has(scenario.id)
  ).length

  return {
    completion: Math.round((completedScenarios / totalScenarios) * 100),
    completedScenarios,
    totalScenarios,
  }
}
