import { createFileRoute, notFound } from "@tanstack/react-router"

import {
  AppShell,
  PageIntro,
  SectionHeader,
} from "@/components/parla/app-shell"
import { ScenarioCard } from "@/components/parla/cards"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  getBestScoreByScenarioId,
  getLevel,
  getScenariosByLevel,
} from "@/lib/parla-content"
import { useScenariosData } from "@/lib/scenario-data"
import { useAllSessionRecaps } from "@/lib/session-recap-data"

export const Route = createFileRoute("/levels/$levelId")({
  component: LevelDetailPage,
})

function LevelDetailPage() {
  const { levelId } = Route.useParams()
  const level = getLevel(levelId)
  const { scenarios } = useScenariosData()
  const { recaps } = useAllSessionRecaps()

  if (!level) {
    throw notFound()
  }

  const levelScenarios = getScenariosByLevel(scenarios, level.id)
  const bestScoreByScenarioId = getBestScoreByScenarioId(recaps)

  return (
    <AppShell className="space-y-8 pb-8">
      <PageIntro
        eyebrow={`${level.cefr} path`}
        title={level.title}
        description={level.summary}
      />

      <section className="space-y-5">
        <SectionHeader
          title="Mapped scenarios"
          description="These scenarios match the level's expected language complexity and real-world pressure."
          action={
            <Badge variant="outline" className="rounded-full px-3 py-1">
              {levelScenarios.length} available
            </Badge>
          }
        />
        <div className="grid gap-4 xl:grid-cols-3">
          {levelScenarios.map((scenario) => (
            <ScenarioCard
              key={scenario.id}
              scenario={scenario}
              highestScore={bestScoreByScenarioId[scenario.id]}
            />
          ))}
        </div>
      </section>
    </AppShell>
  )
}
