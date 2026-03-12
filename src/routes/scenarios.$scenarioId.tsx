import { Link, createFileRoute, notFound } from "@tanstack/react-router"
import {
  ArrowLeft,
  ArrowRight,
  Mic,
  UserRound,
  WandSparkles,
} from "lucide-react"
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts"

import { AppShell, PageIntro } from "@/components/parla/app-shell"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { Separator } from "@/components/ui/separator"
import { getScenario } from "@/lib/parla-content"
import { useScenariosData } from "@/lib/scenario-data"
import { useSessionRecapHistoryByScenario } from "@/lib/session-recap-data"

export const Route = createFileRoute("/scenarios/$scenarioId")({
  component: ScenarioDetailPage,
})

function ScenarioDetailPage() {
  const { scenarioId } = Route.useParams()
  const { isPending, scenarios } = useScenariosData()
  const { recaps: scenarioHistory } = useSessionRecapHistoryByScenario(scenarioId)
  const scenario = getScenario(scenarios, scenarioId)
  const orderedScenarioHistory = [...scenarioHistory].sort(compareSessionRecaps)
  const chartData = orderedScenarioHistory.map((recap, index) => ({
    session: index + 1,
    score: recap.score,
    shortDate: formatChartShortDate(recap.createdAt, index + 1),
    fullDate: formatChartLongDate(recap.createdAt, index + 1),
  }))

  if (isPending) {
    return (
      <AppShell className="space-y-8 pb-8">
        <PageIntro
          eyebrow="Scenario"
          title="Loading scenario"
          description="Fetching the latest scenario details from Convex."
        />
      </AppShell>
    )
  }

  if (!scenario) {
    throw notFound()
  }

  return (
    <AppShell className="space-y-8 pb-8">
      <PageIntro
        eyebrow={`${scenario.levelId.toUpperCase()} scenario`}
        title={scenario.title}
        description={scenario.summary}
        actions={
          <>
            <Button asChild size="lg" className="rounded-full px-6">
              <Link
                to="/practice/$scenarioId"
                params={{ scenarioId: scenario.id }}
              >
                Start conversation
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="rounded-full px-6"
            >
              <Link to="/scenarios">
                <ArrowLeft className="size-4" />
                Back to scenarios
              </Link>
            </Button>
          </>
        }
      />

      <section className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <Card className="rounded-[2rem] border border-foreground/10 bg-background/85">
          <CardHeader>
            <div className="flex flex-wrap gap-2">
              <Badge className="rounded-full px-3 py-1">
                {scenario.category}
              </Badge>
              <Badge variant="outline" className="rounded-full px-3 py-1">
                {scenario.duration}
              </Badge>
            </div>
            <CardTitle className="text-2xl tracking-tight">Briefing</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-[1.5rem] bg-muted p-5">
                <div className="mb-3 flex items-center gap-2 text-sm font-medium text-foreground">
                  <UserRound className="size-4" />
                  Learner role
                </div>
                <p className="text-sm leading-6 text-muted-foreground">
                  {scenario.learnerRole}
                </p>
              </div>
              <div className="rounded-[1.5rem] bg-muted p-5">
                <div className="mb-3 flex items-center gap-2 text-sm font-medium text-foreground">
                  <Mic className="size-4" />
                  AI role
                </div>
                <p className="text-sm leading-6 text-muted-foreground">
                  {scenario.agentRole}
                </p>
              </div>
            </div>

            <div className="rounded-[1.5rem] border border-dashed border-foreground/15 p-5">
              <p className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
                Objective
              </p>
              <p className="mt-3 text-base leading-7 text-foreground">
                {scenario.objective}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
                Success criteria
              </p>
              <ul className="mt-3 space-y-2 text-sm leading-6 text-muted-foreground">
                {scenario.outcomes.map((item) => (
                  <li key={item}>• {item}</li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-4">
          <Card className="rounded-[2rem] border border-foreground/10 bg-background/85">
            <CardHeader>
              <CardTitle className="text-xl tracking-tight">
                Language focus
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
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
              <Separator />
              <div>
                <p className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
                  First line you hear
                </p>
                <p className="mt-3 text-lg font-medium">{scenario.opener}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-[2rem] border border-foreground/10 bg-foreground text-background">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl tracking-tight text-background">
                <WandSparkles className="size-5" />
                Coaching tip
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5 text-sm leading-6 text-background/75">
              <p>{scenario.coachingTip}</p>
              <Button
                asChild
                variant="secondary"
                size="lg"
                className="w-full rounded-full"
              >
                <Link
                  to="/practice/$scenarioId"
                  params={{ scenarioId: scenario.id }}
                >
                  Open conversation page
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </section>

      <section>
        <Card className="rounded-[2rem] border border-foreground/10 bg-background/85">
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <CardTitle className="text-xl tracking-tight">
                  Score trend
                </CardTitle>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Track how previous sessions for this scenario have improved over time.
                </p>
              </div>
              <Badge variant="outline" className="rounded-full px-3 py-1">
                {orderedScenarioHistory.length} sessions
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            {orderedScenarioHistory.length > 0 ? (
              <>
                <div className="grid gap-3 md:grid-cols-3">
                  <div className="rounded-[1.25rem] bg-muted p-4">
                    <p className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
                      Latest
                    </p>
                    <p className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
                      {orderedScenarioHistory.at(-1)?.score ?? 0}%
                    </p>
                  </div>
                  <div className="rounded-[1.25rem] bg-muted p-4">
                    <p className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
                      Best
                    </p>
                    <p className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
                      {Math.max(...orderedScenarioHistory.map((recap) => recap.score))}%
                    </p>
                  </div>
                  <div className="rounded-[1.25rem] bg-muted p-4">
                    <p className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
                      Attempts
                    </p>
                    <p className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
                      {orderedScenarioHistory.length}
                    </p>
                  </div>
                </div>

                <ScenarioScoreChart data={chartData} />

                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                  {orderedScenarioHistory.slice(-4).reverse().map((recap) => (
                    <Link
                      key={recap.id}
                      to="/recap/$sessionId"
                      params={{ sessionId: recap.id }}
                      className="rounded-[1.25rem] bg-muted p-4 transition hover:bg-muted/80"
                    >
                      <p className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
                        {formatLongDate(recap.createdAt)}
                      </p>
                      <p className="mt-2 text-xl font-semibold tracking-tight text-foreground">
                        {recap.score}%
                      </p>
                      <p className="mt-2 text-sm text-primary">Open recap</p>
                    </Link>
                  ))}
                </div>
              </>
            ) : (
              <div className="rounded-[1.5rem] bg-muted p-5 text-sm leading-6 text-muted-foreground">
                No completed sessions for this scenario yet. Finish a conversation here to start building score history.
              </div>
            )}
          </CardContent>
        </Card>
      </section>
    </AppShell>
  )
}

const scenarioScoreChartConfig = {
  score: {
    label: "Score",
    color: "var(--chart-2)",
  },
} satisfies ChartConfig

function ScenarioScoreChart({
  data,
}: {
  data: Array<{
    session: number
    score: number
    shortDate: string
    fullDate: string
  }>
}) {
  return (
    <div className="rounded-[1.5rem] border border-foreground/10 bg-muted/40 p-4">
      <ChartContainer
        config={scenarioScoreChartConfig}
        className="min-h-[220px] w-full"
      >
        <LineChart accessibilityLayer data={data} margin={{ left: 8, right: 8, top: 12 }}>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="session"
            tickLine={false}
            axisLine={false}
            tickMargin={10}
            minTickGap={24}
            tickFormatter={(_, index) => data[index]?.shortDate ?? ""}
          />
          <YAxis
            domain={[0, 100]}
            tickLine={false}
            axisLine={false}
            tickMargin={10}
            width={28}
          />
          <ChartTooltip
            formatter={(value) =>
              typeof value === "number" ? `${value}%` : value
            }
            content={
              <ChartTooltipContent
                labelFormatter={(_, payload) => payload?.[0]?.payload?.fullDate}
              />
            }
          />
          <Line
            type="monotone"
            dataKey="score"
            stroke="var(--color-score)"
            strokeWidth={2.5}
            dot={{
              fill: "var(--background)",
              r: 4,
              stroke: "var(--color-score)",
              strokeWidth: 2,
            }}
            activeDot={{ r: 5 }}
          />
        </LineChart>
      </ChartContainer>
    </div>
  )
}

function formatShortDate(createdAt?: number) {
  if (!createdAt) {
    return "Recent"
  }

  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
  }).format(createdAt)
}

function formatLongDate(createdAt?: number) {
  if (!createdAt) {
    return "Recent session"
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(createdAt)
}

function formatChartShortDate(createdAt: number | undefined, session: number) {
  if (!createdAt) {
    return `Session ${session}`
  }

  return formatShortDate(createdAt)
}

function formatChartLongDate(createdAt: number | undefined, session: number) {
  if (!createdAt) {
    return `Session ${session}`
  }

  return formatLongDate(createdAt)
}

function compareSessionRecaps(
  left: { createdAt?: number },
  right: { createdAt?: number }
) {
  if (left.createdAt && right.createdAt) {
    return left.createdAt - right.createdAt
  }

  if (left.createdAt) {
    return -1
  }

  if (right.createdAt) {
    return 1
  }

  return 0
}
