import { useEffect, useState } from "react"
import { Link, createFileRoute, notFound } from "@tanstack/react-router"
import { ArrowRight, CheckCheck, Gauge } from "lucide-react"

import { AppShell, PageIntro } from "@/components/parla/app-shell"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { getScenario } from "@/lib/parla-content"
import { useScenariosData } from "@/lib/scenario-data"
import { useSessionRecap } from "@/lib/session-recap-data"

export const Route = createFileRoute("/recap/$sessionId")({
  component: RecapPage,
})

function RecapPage() {
  const { sessionId } = Route.useParams()
  const { isPending, scenarios } = useScenariosData()
  const {
    recap,
    isPending: isRecapPending,
    refetch: refetchRecap,
  } = useSessionRecap(sessionId)
  const [hasTimedOutWaitingForRecap, setHasTimedOutWaitingForRecap] =
    useState(false)

  useEffect(() => {
    setHasTimedOutWaitingForRecap(false)
  }, [sessionId])

  useEffect(() => {
    if (isRecapPending || recap || hasTimedOutWaitingForRecap) {
      return
    }

    const intervalId = window.setInterval(() => {
      void refetchRecap()
    }, 1_000)

    const timeoutId = window.setTimeout(() => {
      setHasTimedOutWaitingForRecap(true)
      window.clearInterval(intervalId)
    }, 4_000)

    return () => {
      window.clearInterval(intervalId)
      window.clearTimeout(timeoutId)
    }
  }, [hasTimedOutWaitingForRecap, isRecapPending, recap, refetchRecap])

  if (isPending || isRecapPending || (!recap && !hasTimedOutWaitingForRecap)) {
    return (
      <AppShell className="space-y-8 pb-8">
        <PageIntro
          eyebrow="Session recap"
          title="Loading recap"
          description="Loading the saved recap and related scenario after conversation analysis. This can take a few seconds right after the conversation ends."
        />
      </AppShell>
    )
  }

  if (!recap) {
    return (
      <AppShell className="space-y-8 pb-8">
        <PageIntro
          eyebrow="Session recap"
          title="Recap unavailable"
          description="Parla could not find the saved recap for this session. If this keeps happening, verify that the browser and server are pointing at the same Convex deployment."
        />

        <section className="grid gap-4 lg:grid-cols-[1fr_0.9fr]">
          <Card className="rounded-[2rem] border border-foreground/10 bg-background/85">
            <CardHeader>
              <CardTitle className="text-xl tracking-tight">
                What to check
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm leading-6 text-muted-foreground">
              <p>
                Session ID: <span className="font-medium text-foreground">{sessionId}</span>
              </p>
              <p>
                Ensure <span className="font-medium text-foreground">VITE_CONVEX_URL</span> in the browser and <span className="font-medium text-foreground">CONVEX_URL</span> on the server resolve to the same Convex deployment.
              </p>
              <p>
                If they do match, the recap may have failed while being generated or saved on the server.
              </p>
            </CardContent>
          </Card>

          <Card className="rounded-[2rem] border border-foreground/10 bg-foreground text-background">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl tracking-tight text-background">
                <ArrowRight className="size-5" />
                Next step
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm leading-6 text-background/75">
              <p>
                Return to the scenario list and try the session again after checking the environment values.
              </p>
              <Button
                asChild
                variant="secondary"
                size="lg"
                className="w-full rounded-full"
              >
                <Link to="/scenarios">Browse scenarios</Link>
              </Button>
            </CardContent>
          </Card>
        </section>
      </AppShell>
    )
  }

  const scenario = getScenario(scenarios, recap.scenarioId)
  const transcript = recap.transcript ?? []
  const messageCorrections = (recap.messageCorrections ?? []).filter(
    (item) => transcript[item.originalIndex]
  )
  const messageCorrectionsByIndex = new Map(
    messageCorrections.map((item) => [item.originalIndex, item.correction])
  )

  if (!scenario) {
    throw notFound()
  }

  return (
    <AppShell className="space-y-8 pb-8">
      <PageIntro
        eyebrow="Session recap"
        title={`Review: ${scenario.title}`}
        description="Parla closes each scenario with a short review loop: your total result, what worked, and what to tighten next time."
      />

      <section className="grid gap-4 lg:grid-cols-[1fr_0.9fr]">
        <Card className="rounded-[2rem] border border-foreground/10 bg-background/85">
          <CardHeader>
            <CardTitle className="text-xl tracking-tight">
              Performance snapshot
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="rounded-[1.5rem] bg-muted p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm text-muted-foreground">Total score</p>
                  <p className="mt-1 text-3xl font-semibold tracking-tight text-foreground">
                    {recap.score}%
                  </p>
                </div>
                <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Gauge className="size-5" />
                </div>
              </div>
              <Progress value={recap.score} className="mt-4 h-2 bg-foreground/5" />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[2rem] border border-foreground/10 bg-foreground text-background">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl tracking-tight text-background">
              <ArrowRight className="size-5" />
              Keep practicing
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm leading-6 text-background/75">
            <div>
              <p className="text-lg font-medium text-background">
                Back to the scenario library
              </p>
              <p className="mt-2">
                Pick another real-world conversation and keep the review loop
                going.
              </p>
            </div>
            <Button
              asChild
              variant="secondary"
              size="lg"
              className="w-full rounded-full"
            >
              <Link to="/scenarios">
                Browse scenarios
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card className="rounded-[2rem] border border-foreground/10 bg-background/85">
          <CardHeader>
            <CardTitle className="text-xl tracking-tight">Strengths</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-6 text-muted-foreground">
            {recap.strengths.length > 0 ? (
              recap.strengths.map((item) => (
                <div key={item} className="rounded-[1.25rem] bg-muted p-4">
                  {item}
                </div>
              ))
            ) : (
              <div className="rounded-[1.25rem] bg-muted p-4">
                No strong pattern stood out clearly enough to call out in this round.
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-[2rem] border border-foreground/10 bg-background/85">
          <CardHeader>
            <CardTitle className="text-xl tracking-tight">
              Corrections to repeat
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-6 text-muted-foreground">
            {recap.corrections.length > 0 ? (
              recap.corrections.map((item) => (
                <div key={item} className="rounded-[1.25rem] bg-muted p-4">
                  <div className="flex items-start gap-3">
                    <CheckCheck className="mt-0.5 size-4 shrink-0 text-primary" />
                    <span>{item}</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-[1.25rem] bg-muted p-4">
                No high-priority correction stood out in this round.
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      <section>
        <Card className="rounded-[2rem] border border-foreground/10 bg-background/85">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle className="text-xl tracking-tight">
                Conversation transcript
              </CardTitle>
              {messageCorrections.length > 0 ? (
                <p className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
                  {messageCorrections.length} inline rewrite{messageCorrections.length === 1 ? "" : "s"}
                </p>
              ) : null}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {transcript.length > 0 ? (
              transcript.map((turn, index) => {
                const messageCorrection = messageCorrectionsByIndex.get(index)

                return (
                  <div
                    key={`${turn.speaker}-${index}`}
                    className={`rounded-[1.5rem] p-4 ${
                      turn.speaker === "You" ? "bg-primary/10" : "bg-muted"
                    }`}
                  >
                    <p className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
                      {turn.speaker}
                    </p>
                    <p className="mt-2 text-sm leading-6 text-foreground">
                      {turn.text}
                    </p>
                    {messageCorrection ? (
                      <div className="mt-3 rounded-[1rem] border border-foreground/10 bg-background/80 px-3 py-2.5">
                        <p className="text-[11px] font-medium tracking-[0.18em] text-muted-foreground uppercase">
                          Suggested correction
                        </p>
                        <p className="mt-1.5 text-sm leading-6 text-foreground">
                          {messageCorrection}
                        </p>
                      </div>
                    ) : null}
                  </div>
                )
              })
            ) : (
              <div className="rounded-[1.5rem] bg-muted p-5 text-sm leading-6 text-muted-foreground">
                This session recap was saved before transcript storage was enabled, so the full conversation text is not available here.
              </div>
            )}
          </CardContent>
        </Card>
      </section>
    </AppShell>
  )
}
