import { createFileRoute, Link } from "@tanstack/react-router"
import { ArrowRight, AudioLines, Landmark, Layers3, Target } from "lucide-react"

import {
  AppShell,
  PageIntro,
  SectionHeader,
} from "@/components/parla/app-shell"
import { LevelCard, ScenarioCard } from "@/components/parla/cards"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  getFeaturedScenarios,
  getBestScoreByScenarioId,
  getScenarioCategories,
  levels,
} from "@/lib/parla-content"
import { useScenariosData } from "@/lib/scenario-data"
import { useAllSessionRecaps } from "@/lib/session-recap-data"

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Parla | Learn Italian Through Real-Life Voice Scenarios" },
    ],
  }),
  component: App,
})

function App() {
  const { scenarios } = useScenariosData()
  const { recaps } = useAllSessionRecaps()
  const featuredScenarios = getFeaturedScenarios(scenarios)
  const scenarioCategories = getScenarioCategories(scenarios)
  const bestScoreByScenarioId = getBestScoreByScenarioId(recaps)

  return (
    <AppShell className="space-y-10 pb-8">
      <PageIntro
        eyebrow="Italian voice coach"
        title="Practice the Italian conversations that matter outside the classroom."
        description="Parla turns real-life situations into AI voice roleplay sessions. Pick a scenario, speak your way through it, and get fast feedback on fluency, pronunciation, and the phrases to revisit next."
        actions={
          <>
            <Button asChild size="lg" className="rounded-full px-6">
              <Link to="/scenarios">Start a scenario</Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="rounded-full px-6"
            >
              <Link to="/levels">Browse levels</Link>
            </Button>
          </>
        }
      />

      <section className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-[2rem] border border-foreground/10 bg-foreground px-6 py-6 text-background shadow-sm sm:px-8">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-4">
              <Badge className="rounded-full bg-background/12 px-3 py-1 text-background">
                Scenario-first flow
              </Badge>
              <h2 className="max-w-xl text-3xl font-semibold tracking-tight text-balance">
                Learn by talking through bars, train stations, work
                introductions, and other real situations.
              </h2>
              <p className="max-w-lg text-sm leading-6 text-background/75">
                Instead of isolated drills, Parla organizes learning around what
                you actually need to do in Italian.
              </p>
            </div>
            <div className="grid gap-3 text-sm">
              {[
                {
                  icon: AudioLines,
                  label: "Voice practice",
                  value: "Live AI roleplay",
                },
                { icon: Layers3, label: "Level structure", value: "A1 to B2" },
                {
                  icon: Landmark,
                  label: "Only Italian",
                  value: "Focused product scope",
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-[1.5rem] border border-background/12 bg-background/6 p-4"
                >
                  <item.icon className="mb-3 size-5 text-background/80" />
                  <p className="text-background/65">{item.label}</p>
                  <p className="mt-1 text-base font-medium text-background">
                    {item.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-[2rem] border border-foreground/10 bg-background/85 p-6 shadow-sm">
          <div className="space-y-4">
            <div>
              <p className="text-sm font-medium tracking-[0.18em] text-muted-foreground uppercase">
                Current map
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight">
                A simple first release.
              </h2>
            </div>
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
            <div className="grid gap-3 text-sm text-muted-foreground">
              <div className="rounded-[1.5rem] bg-muted p-4">
                <p className="font-medium text-foreground">No login friction</p>
                <p className="mt-1 leading-6">
                  Users can discover and start practicing immediately.
                </p>
              </div>
              <div className="rounded-[1.5rem] bg-muted p-4">
                <p className="font-medium text-foreground">
                  Lightweight progress
                </p>
                <p className="mt-1 leading-6">
                  Progress lives inside sessions and a compact summary page.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-5">
        <SectionHeader
          title="Featured scenarios"
          description="Start with a few high-frequency situations that demonstrate the full Parla loop from setup to recap."
          action={
            <Button
              asChild
              variant="ghost"
              className="rounded-full px-0 text-primary hover:bg-transparent"
            >
              <Link to="/scenarios">
                See all scenarios
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          }
        />
        <div className="grid gap-4 lg:grid-cols-3">
          {featuredScenarios.map((scenario) => (
            <ScenarioCard
              key={scenario.id}
              scenario={scenario}
              highestScore={bestScoreByScenarioId[scenario.id]}
            />
          ))}
        </div>
      </section>

      <section className="space-y-5">
        <SectionHeader
          title="Level path"
          description="Levels provide structure, but scenarios stay the main entry point. Each level groups the situations learners are most likely to face next."
        />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {levels.map((level) => (
            <LevelCard key={level.id} level={level} />
          ))}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        {[
          {
            title: "1. Choose a scene",
            description:
              "Pick by level, category, or urgency. The app surfaces the most useful scenarios first.",
          },
          {
            title: "2. Speak through it",
            description:
              "Enter a voice room with the AI agent, follow the context, and recover from mistakes in real time.",
          },
          {
            title: "3. Review fast",
            description:
              "Finish with corrections, strengths, and the next scenario to keep momentum without a heavy dashboard.",
          },
        ].map((item) => (
          <div
            key={item.title}
            className="rounded-[1.75rem] border border-foreground/10 bg-background/80 p-6 shadow-sm"
          >
            <Target className="mb-4 size-5 text-primary" />
            <h3 className="text-xl font-semibold tracking-tight">
              {item.title}
            </h3>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {item.description}
            </p>
          </div>
        ))}
      </section>
    </AppShell>
  )
}
