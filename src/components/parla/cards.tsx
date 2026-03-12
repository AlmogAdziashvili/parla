import { Link } from "@tanstack/react-router"
import { ArrowRight, Clock3, MoveUpRight } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import type { Level, Scenario } from "@/lib/parla-content"
import {
  getLevelAverageScore,
  getLevelCoverage,
  getScenarioCount,
} from "@/lib/parla-content"
import { useScenariosData } from "@/lib/scenario-data"
import { useAllSessionRecaps } from "@/lib/session-recap-data"

export function ScenarioCard({
  scenario,
  highestScore,
  cta = "Start conversation",
}: {
  scenario: Scenario
  highestScore?: number
  cta?: string
}) {
  return (
    <Card className="h-full rounded-[1.75rem] border border-foreground/10 bg-background/90">
      <CardHeader>
        <div className="flex items-center justify-between gap-3 mb-2">
          <Badge variant="outline" className="rounded-full px-3 py-1">
            {scenario.category}
          </Badge>
          <div className="flex items-center gap-2">
            {highestScore !== undefined ? (
              <Badge variant="secondary" className="rounded-full px-3 py-1">
                Best {highestScore}%
              </Badge>
            ) : null}
            <Badge className="rounded-full px-3 py-1">
              {scenario.levelId.toUpperCase()}
            </Badge>
          </div>
        </div>
        <CardTitle className="text-xl leading-tight">
          {scenario.title}
        </CardTitle>
        <CardDescription className="leading-6">
          {scenario.summary}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <p className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
            Focus
          </p>
          <div className="flex flex-wrap gap-2">
            {scenario.focus.map((item) => (
              <Badge
                key={item}
                variant="secondary"
                className="rounded-full px-3 py-1"
              >
                {item}
              </Badge>
            ))}
          </div>
        </div>
      </CardContent>
      <CardFooter className="mt-auto flex-col items-start gap-4 border-t border-foreground/10 pt-5">
        <p className="text-sm text-muted-foreground">{scenario.objective}</p>
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm" className="rounded-full">
            <Link
              to="/practice/$scenarioId"
              params={{ scenarioId: scenario.id }}
            >
              {cta}
              <ArrowRight className="size-4" />
            </Link>
          </Button>
          <Button asChild variant="ghost" size="sm" className="rounded-full">
            <Link
              to="/scenarios/$scenarioId"
              params={{ scenarioId: scenario.id }}
            >
              Preview briefing
            </Link>
          </Button>
        </div>
      </CardFooter>
    </Card>
  )
}

export function LevelCard({ level }: { level: Level }) {
  const { scenarios } = useScenariosData()
  const { recaps } = useAllSessionRecaps()
  const scenarioCount = getScenarioCount(scenarios, level.id)
  const { completion } = getLevelCoverage(scenarios, recaps, level.id)
  const { averageScore, scoredScenarios } = getLevelAverageScore(
    scenarios,
    recaps,
    level.id
  )

  return (
    <Card className="rounded-[1.75rem] border border-foreground/10 bg-background/90">
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="rounded-full px-3 py-1">
              {level.cefr}
            </Badge>
            <Badge variant="secondary" className="rounded-full px-3 py-1">
              Avg {averageScore === null ? "-" : `${averageScore}%`}
            </Badge>
          </div>
          <Link
            to="/levels/$levelId"
            params={{ levelId: level.id }}
            className="inline-flex size-10 items-center justify-center rounded-full border border-foreground/10 text-muted-foreground transition hover:border-foreground/20 hover:text-foreground"
          >
            <MoveUpRight className="size-4" />
          </Link>
        </div>
        <div className="space-y-2">
          <CardTitle className="text-xl">{level.title}</CardTitle>
          <CardDescription className="leading-6">
            {level.summary}
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Current coverage</span>
            <span className="font-medium">{completion}%</span>
          </div>
          <Progress value={completion} className="h-2" />
        </div>
        <div className="space-y-2 text-sm text-muted-foreground">
          <p>{scenarioCount} scenarios currently mapped</p>
          <p>
            Based on the best result from {scoredScenarios} scenario
            {scoredScenarios === 1 ? "" : "s"} in this level
          </p>
          <ul className="space-y-1.5">
            {level.canDo.slice(0, 2).map((item) => (
              <li key={item}>• {item}</li>
            ))}
          </ul>
        </div>
      </CardContent>
      <CardFooter className="border-t border-foreground/10 pt-5">
        <Button
          asChild
          variant="ghost"
          className="rounded-full px-0 text-primary hover:bg-transparent"
        >
          <Link to="/levels/$levelId" params={{ levelId: level.id }}>
            Explore level
            <ArrowRight className="size-4" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  )
}
