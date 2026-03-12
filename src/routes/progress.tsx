import { createFileRoute, Link } from "@tanstack/react-router"
import { ArrowRight, Clock3, Flame } from "lucide-react"

import { AppShell, PageIntro } from "@/components/parla/app-shell"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import {
  featuredScenarioIds,
  getLevelAverageScore,
  getLevelCoverage,
  getScenario,
  levels,
} from "@/lib/parla-content"
import { useScenariosData } from "@/lib/scenario-data"
import {
  useAllSessionRecaps,
  useRecentSessionRecaps,
} from "@/lib/session-recap-data"

export const Route = createFileRoute("/progress")({
  head: () => ({
    meta: [{ title: "Parla | Progress" }],
  }),
  component: ProgressPage,
})

function ProgressPage() {
  const { scenarios } = useScenariosData()
  const { recaps: allRecaps } = useAllSessionRecaps()
  const { recaps: recentRecaps } = useRecentSessionRecaps(5)
  const recommendedScenario =
    getScenario(scenarios, featuredScenarioIds[1]) ?? scenarios[0]

  return (
    <AppShell className="space-y-8 pb-8">
      <PageIntro
        eyebrow="Lightweight progress"
        title="A compact view of where the learner stands and what to practice next."
        description="This page intentionally stays lightweight. It shows momentum and recommended next steps without introducing account-heavy dashboards or long-term analytics."
      />

      <section className="grid gap-4 md:grid-cols-3">
        {[
          { icon: Flame, label: "Current streak", value: "4 practice days" },
          {
            icon: Clock3,
            label: "Speaking time",
            value: "39 minutes this week",
          },
          {
            icon: ArrowRight,
            label: "Next target",
            value: "Apartment check-in",
          },
        ].map((item) => (
          <Card
            key={item.label}
            className="rounded-[1.75rem] border border-foreground/10 bg-background/85"
          >
            <CardHeader>
              <item.icon className="size-5 text-primary" />
              <CardTitle className="text-lg tracking-tight">
                {item.label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-6 text-muted-foreground">
                {item.value}
              </p>
            </CardContent>
          </Card>
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-[1fr_0.9fr]">
        <Card className="rounded-[2rem] border border-foreground/10 bg-background/85">
          <CardHeader>
            <CardTitle className="text-xl tracking-tight">
              Level coverage
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {levels.map((level) => {
              const coverage = getLevelCoverage(scenarios, allRecaps, level.id)
              const { averageScore, scoredScenarios } = getLevelAverageScore(
                scenarios,
                allRecaps,
                level.id
              )

              return (
                <div key={level.id} className="space-y-2">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span>
                      {level.cefr} · {level.title}
                    </span>
                    <span className="font-medium">
                      {coverage.completion}%
                    </span>
                  </div>
                  <Progress value={coverage.completion} className="h-2" />
                  <p className="text-xs text-muted-foreground">
                    {coverage.completedScenarios} of {coverage.totalScenarios} linked scenarios completed
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Average score: {averageScore === null ? "-" : `${averageScore}%`} from each scenario's best result across {scoredScenarios} scenario{scoredScenarios === 1 ? "" : "s"}
                  </p>
                </div>
              )
            })}
          </CardContent>
        </Card>

        <Card className="rounded-[2rem] border border-foreground/10 bg-background/85">
          <CardHeader>
            <CardTitle className="text-xl tracking-tight">
              Continue quickly
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm leading-6 text-muted-foreground">
            {recommendedScenario ? (
              <>
                <p>
                  {recommendedScenario.title} is the recommended next scenario
                  based on the current level flow.
                </p>
                <Button asChild size="lg" className="w-full rounded-full">
                  <Link
                    to="/scenarios/$scenarioId"
                    params={{ scenarioId: recommendedScenario.id }}
                  >
                    Jump back in
                  </Link>
                </Button>
              </>
            ) : (
              <p>No scenarios are available in Convex yet.</p>
            )}
          </CardContent>
        </Card>
      </section>

      <section>
        <Card className="rounded-[2rem] border border-foreground/10 bg-background/85">
          <CardHeader>
            <CardTitle className="text-xl tracking-tight">
              Recent sessions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentRecaps.length > 0 ? (
              recentRecaps.map((recap) => {
                const scenario = getScenario(scenarios, recap.scenarioId)

                return (
                  <Link
                    key={recap.id}
                    to="/recap/$sessionId"
                    params={{ sessionId: recap.id }}
                    className="flex flex-col gap-3 rounded-[1.5rem] bg-muted p-4 transition hover:bg-muted/80 md:flex-row md:items-center md:justify-between"
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-medium leading-6 text-foreground">
                        {scenario?.title ?? recap.scenarioId}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {formatSessionDate(recap.createdAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="rounded-full px-3 py-1">
                        {recap.score}% score
                      </Badge>
                      <span className="text-sm font-medium text-primary">
                        Open recap
                      </span>
                    </div>
                  </Link>
                )
              })
            ) : (
              <div className="rounded-[1.5rem] bg-muted p-5 text-sm leading-6 text-muted-foreground">
                No session history yet. Complete a conversation to start building your recent practice log.
              </div>
            )}
          </CardContent>
        </Card>
      </section>
    </AppShell>
  )
}

function formatSessionDate(createdAt?: number) {
  if (!createdAt) {
    return "Recently completed"
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(createdAt)
}
