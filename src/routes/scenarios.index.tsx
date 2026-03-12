import { Link, createFileRoute } from "@tanstack/react-router"

import { AppShell, PageIntro } from "@/components/parla/app-shell"
import { ScenarioCard } from "@/components/parla/cards"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  getBestScoreByScenarioId,
  getScenarioCategories,
} from "@/lib/parla-content"
import { useScenariosData } from "@/lib/scenario-data"
import { useAllSessionRecaps } from "@/lib/session-recap-data"

export const Route = createFileRoute("/scenarios/")({
  head: () => ({
    meta: [{ title: "Parla | Scenario Library" }],
  }),
  component: ScenariosPage,
})

function ScenariosPage() {
  const { isPending, scenarios } = useScenariosData()
  const { recaps } = useAllSessionRecaps()
  const scenarioCategories = getScenarioCategories(scenarios)
  const bestScoreByScenarioId = getBestScoreByScenarioId(recaps)

  return (
    <AppShell className="space-y-8 pb-8">
      <PageIntro
        eyebrow="Scenario hub"
        title="Browse Italian situations by urgency, context, and level."
        description="This is the primary discovery page for Parla. Learners can jump straight into a practical situation instead of navigating a traditional course dashboard."
        actions={
          <Button asChild size="lg" className="rounded-full px-6">
            <Link to="/progress">View progress</Link>
          </Button>
        }
      />

      <section className="rounded-[2rem] border border-foreground/10 bg-background/80 p-6 shadow-sm">
        <div className="flex flex-wrap gap-2">
          {scenarioCategories.map((category) => (
            <Badge
              key={category}
              variant="secondary"
              className="rounded-full px-3 py-1"
            >
              {category}
            </Badge>
          ))}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {isPending ? (
          <p className="text-sm text-muted-foreground">
            Loading scenarios from Convex...
          </p>
        ) : scenarios.length > 0 ? (
          scenarios.map((scenario) => (
            <ScenarioCard
              key={scenario.id}
              scenario={scenario}
              highestScore={bestScoreByScenarioId[scenario.id]}
              cta="Start conversation"
            />
          ))
        ) : (
          <p className="text-sm text-muted-foreground">
            No scenarios are available in Convex yet.
          </p>
        )}
      </section>
    </AppShell>
  )
}