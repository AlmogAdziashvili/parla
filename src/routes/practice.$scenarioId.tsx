import { useCallback, useEffect, useRef, useState } from "react"
import {
  Link,
  createFileRoute,
  notFound,
  useNavigate,
} from "@tanstack/react-router"
import { useServerFn } from "@tanstack/react-start"
import {
  CheckCircle2,
  CircleDashed,
  LoaderCircle,
  Mic,
  MicOff,
  PhoneOff,
  Radio,
  Sparkles,
  TriangleAlert,
  Volume2,
} from "lucide-react"

import { AppShell, PageIntro } from "@/components/parla/app-shell"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { getScenario } from "@/lib/parla-content"
import { useScenariosData } from "@/lib/scenario-data"
import { useElevenLabsConversation } from "@/lib/use-elevenlabs-conversation"
import { createRecap } from "@/server/create-recap"

export const Route = createFileRoute("/practice/$scenarioId")({
  component: PracticePage,
})

function PracticePage() {
  const { scenarioId } = Route.useParams()
  const { isPending, scenarios } = useScenariosData()
  const scenario = getScenario(scenarios, scenarioId)
  const [hasAutoStarted, setHasAutoStarted] = useState(false)
  const transcriptEndRef = useRef<HTMLDivElement | null>(null)
  const navigate = useNavigate()

  if (isPending) {
    return (
      <AppShell className="space-y-8 pb-8">
        <PageIntro
          eyebrow="Conversation"
          title="Loading scenario"
          description="Preparing the live conversation context from Convex."
        />
      </AppShell>
    )
  }

  if (!scenario) {
    throw notFound()
  }

  return (
    <ConversationPage
      hasAutoStarted={hasAutoStarted}
      navigateToRecap={async (sessionId) => {
        await navigate({ to: "/recap/$sessionId", params: { sessionId } })
      }}
      onAutoStarted={() => {
        setHasAutoStarted(true)
      }}
      scenario={scenario}
      transcriptEndRef={transcriptEndRef}
    />
  )
}

function ConversationPage({
  hasAutoStarted,
  navigateToRecap,
  onAutoStarted,
  scenario,
  transcriptEndRef,
}: {
  hasAutoStarted: boolean
  navigateToRecap: (sessionId: string) => Promise<void>
  onAutoStarted: () => void
  scenario: NonNullable<ReturnType<typeof getScenario>>
  transcriptEndRef: { current: HTMLDivElement | null }
}) {
  const [achievedOutcomes, setAchievedOutcomes] = useState<number[]>([])
  const onUpdateCriteriaStatus = useCallback(({ ids }: { ids: number[] }) => {
    setAchievedOutcomes((previously) =>
      [...previously, ...normalizeAchievedOutcomes(ids, scenario.outcomes.length)]
    )
  }, [])

  const {
    conversationId,
    endConversation,
    error,
    hasEnded,
    isConfigured,
    isSpeaking,
    micMuted,
    mode,
    startConversation,
    status,
    toggleMute,
    transcript,
  } = useElevenLabsConversation(scenario, onUpdateCriteriaStatus)
  const [processingStage, setProcessingStage] = useState<
    "idle" | "ending" | "analyzing" | "saving"
  >("idle")
  const [processingError, setProcessingError] = useState<string | null>(null)
  const createRecapMutation = useServerFn(createRecap)
  const hasSeenActiveSessionRef = useRef(false)
  const recapStartedForConversationRef = useRef<string | null>(null)

  useEffect(() => {
    if (!isConfigured || hasAutoStarted) {
      return
    }

    onAutoStarted()
    void startConversation()
  }, [hasAutoStarted, isConfigured, onAutoStarted, startConversation])

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    })
  }, [transcript.length, transcriptEndRef])

  useEffect(() => {
    if (status === "connecting" || status === "connected") {
      hasSeenActiveSessionRef.current = true
    }
  }, [status])

  const isLive = status === "connecting" || status === "connected"
  const isEnding = status === "disconnecting"
  const isProcessing = processingStage !== "idle"
  const statusTone = status === "connected" ? "secondary" : "outline"
  const transcriptEmptyState = getTranscriptEmptyState({
    error: processingError ?? error,
    hasEnded,
    isConfigured,
    isProcessing,
    processingStage,
    status,
  })

  const generateAndNavigateToRecap = useCallback(async () => {
    if (!conversationId) {
      return
    }

    if (transcript.length === 0) {
      return
    }

    recapStartedForConversationRef.current = conversationId
    setProcessingError(null)
    setProcessingStage("analyzing")

    try {
      const payload = await createRecapMutation({
        data: {
          conversationId,
          scenarioId: scenario.id,
          scenarioTitle: scenario.title,
          objective: scenario.objective,
          learnerRole: scenario.learnerRole,
          agentRole: scenario.agentRole,
          transcript: transcript.map((turn) => ({
            speaker: turn.speaker,
            text: turn.text,
          })),
        },
      })

      setProcessingStage("saving")

      if (!payload.sessionId) {
        throw new Error("The recap service did not return a session ID.")
      }

      await navigateToRecap(payload.sessionId)
    } catch (nextError) {
      recapStartedForConversationRef.current = null
      setProcessingStage("idle")
      setProcessingError(
        nextError instanceof Error
          ? nextError.message
          : "Failed to generate and save the recap."
      )
    }
  }, [
    conversationId,
    createRecapMutation,
    navigateToRecap,
    scenario.agentRole,
    scenario.id,
    scenario.learnerRole,
    scenario.objective,
    scenario.title,
    transcript,
  ])

  useEffect(() => {
    const hasActiveSessionEnded =
      status === "disconnected" && hasSeenActiveSessionRef.current

    if (!hasActiveSessionEnded) {
      return
    }

    if (
      !conversationId ||
      transcript.length === 0 ||
      (processingStage !== "idle" && processingStage !== "ending")
    ) {
      return
    }

    if (recapStartedForConversationRef.current === conversationId) {
      return
    }

    void generateAndNavigateToRecap()
  }, [
    conversationId,
    generateAndNavigateToRecap,
    processingStage,
    status,
    transcript.length,
  ])

  async function handleEndConversation() {
    if (!conversationId) {
      setProcessingError(
        "The conversation has not finished connecting yet, so Parla cannot save a recap."
      )
      return
    }

    if (transcript.length === 0) {
      setProcessingError(
        "Parla needs at least one transcript turn before it can generate a recap."
      )
      return
    }

    setProcessingError(null)
    setProcessingStage("ending")

    try {
      await endConversation()
    } catch (nextError) {
      setProcessingStage("idle")
      setProcessingError(
        nextError instanceof Error
          ? nextError.message
          : "Failed to generate and save the recap."
      )
    }
  }

  return (
    <AppShell className="space-y-8 pb-8">
      <PageIntro
        eyebrow="Conversation"
        title={`Live roleplay: ${scenario.title}`}
        description="Parla starts an ElevenLabs voice session for this scenario and streams the transcript into the conversation panel in real time."
        actions={
          <Button
            asChild
            variant="outline"
            size="lg"
            className="rounded-full px-6"
          >
            <Link
              to="/scenarios/$scenarioId"
              params={{ scenarioId: scenario.id }}
            >
              Preview briefing
            </Link>
          </Button>
        }
      />

      <section className="grid gap-4 lg:grid-cols-[0.82fr_1.18fr]">
        <div className="space-y-4">
          <Card className="rounded-[2rem] border border-foreground/10 bg-background/85">
            <CardHeader>
              <div className="flex items-center justify-between gap-3">
                <CardTitle className="text-xl tracking-tight">
                  Session context
                </CardTitle>
                <Badge className="rounded-full px-3 py-1">
                  {scenario.duration}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-5 text-sm leading-6 text-muted-foreground">
              <div>
                <p className="text-xs font-medium tracking-[0.18em] uppercase">
                  Objective
                </p>
                <p className="mt-2 text-foreground">{scenario.objective}</p>
              </div>
              <div>
                <p className="text-xs font-medium tracking-[0.18em] uppercase">
                  AI prompt
                </p>
                <p className="mt-2 text-foreground">{scenario.opener}</p>
              </div>
              <div>
                <p className="text-xs font-medium tracking-[0.18em] uppercase">
                  Session status
                </p>
                <div className="mt-3 space-y-3 text-foreground">
                  <div className="flex flex-wrap gap-2">
                    <Badge
                      variant={statusTone}
                      className="rounded-full px-3 py-1"
                    >
                      Connection: {formatStatusLabel(status)}
                    </Badge>
                    <Badge variant="outline" className="rounded-full px-3 py-1">
                      {isSpeaking
                        ? "Agent speaking"
                        : micMuted
                          ? "Muted"
                          : formatModeLabel(mode)}
                    </Badge>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-[2rem] border border-foreground/10 bg-foreground text-background">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <CardTitle className="flex items-center gap-2 text-xl tracking-tight text-background">
                  <Sparkles className="size-5" />
                  Live criteria status
                </CardTitle>
                <Badge
                  variant="secondary"
                  className="rounded-full border-0 bg-background/10 px-3 py-1 text-background"
                >
                  {achievedOutcomes.length}/{scenario.outcomes.length} done
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 text-sm leading-6 text-background/75">
              <p>
                The conversation agent updates this checklist live as each
                success criterion is satisfied.
              </p>
              <div className="space-y-3">
                {scenario.outcomes.map((outcome, index) => {
                  const criterionNumber = index + 1
                  const isCompleted = achievedOutcomes.includes(criterionNumber)

                  return (
                    <div
                      key={outcome}
                      className={`rounded-[1.25rem] border px-4 py-3 transition-colors ${
                        isCompleted
                          ? "border-emerald-300/35 bg-emerald-400/12 text-background"
                          : "border-background/15 bg-background/5"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        {isCompleted ? (
                          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-200" />
                        ) : (
                          <CircleDashed className="mt-0.5 size-4 shrink-0 text-background/55" />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-medium tracking-[0.18em] text-background/55 uppercase">
                              Criterion {criterionNumber}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-medium tracking-[0.14em] uppercase ${
                                isCompleted
                                  ? "bg-emerald-200/20 text-emerald-100"
                                  : "bg-background/10 text-background/65"
                              }`}
                            >
                              {isCompleted ? "Done" : "Watching"}
                            </span>
                          </div>
                          <p className="mt-2 text-sm leading-6 text-background/82">
                            {outcome}
                          </p>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="rounded-[2rem] border border-foreground/10 bg-background/85">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle className="text-xl tracking-tight">
                Conversation panel
              </CardTitle>
              <div className="flex items-center gap-2">
                <Badge variant={statusTone} className="rounded-full px-3 py-1">
                  <Radio className="size-3.5" />
                  {formatStatusLabel(status)}
                </Badge>
                <Badge variant="outline" className="rounded-full px-3 py-1">
                  <Volume2 className="size-3.5" />
                  {isSpeaking
                    ? "Agent speaking"
                    : micMuted
                      ? "Mic muted"
                      : formatModeLabel(mode)}
                </Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            {(processingError ?? error) ? (
              <div className="rounded-[1.5rem] border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive">
                <div className="flex items-start gap-3">
                  <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                  <p>{processingError ?? error}</p>
                </div>
              </div>
            ) : null}

            {isProcessing ? (
              <div className="rounded-[1.5rem] border border-foreground/10 bg-muted/60 p-4 text-sm text-foreground">
                <div className="flex items-start gap-3">
                  <LoaderCircle className="mt-0.5 size-4 shrink-0 animate-spin" />
                  <div className="space-y-1">
                    <p className="font-medium">
                      {getProcessingTitle(processingStage)}
                    </p>
                    <p className="text-muted-foreground">
                      {getProcessingDescription(processingStage)}
                    </p>
                  </div>
                </div>
              </div>
            ) : null}

            <div className="max-h-[30rem] space-y-4 overflow-y-auto pr-1">
              {transcript.length > 0 ? (
                transcript.map((turn) => (
                  <div
                    key={turn.id}
                    className={`rounded-[1.5rem] p-4 ${
                      turn.source === "user" ? "bg-primary/10" : "bg-muted"
                    }`}
                  >
                    <p className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
                      {turn.speaker}
                    </p>
                    <p className="mt-2 text-sm leading-6 text-foreground">
                      {turn.text}
                    </p>
                  </div>
                ))
              ) : (
                <div className="rounded-[1.5rem] bg-muted p-5 text-sm leading-6 text-muted-foreground">
                  {transcriptEmptyState}
                </div>
              )}
              <div ref={transcriptEndRef} />
            </div>

            <Separator />

            <div className="grid gap-3 sm:grid-cols-3">
              <Button
                variant="outline"
                size="lg"
                className="rounded-full"
                disabled={!isLive || isProcessing}
                onClick={toggleMute}
              >
                {micMuted ? (
                  <Mic className="size-4" />
                ) : (
                  <MicOff className="size-4" />
                )}
                {micMuted ? "Unmute" : "Mute"}
              </Button>
              <Button
                variant="destructive"
                size="lg"
                className="rounded-full"
                disabled={!isLive || isProcessing}
                onClick={() => {
                  void handleEndConversation()
                }}
              >
                {isProcessing ? (
                  <LoaderCircle className="size-4 animate-spin" />
                ) : (
                  <PhoneOff className="size-4" />
                )}
                {isProcessing
                  ? getProcessingButtonLabel(processingStage)
                  : "End conversation"}
              </Button>
              {!isLive ? (
                <Button
                  size="lg"
                  className="rounded-full"
                  disabled={!isConfigured || isEnding || isProcessing}
                  onClick={() => {
                    void startConversation()
                  }}
                >
                  {isEnding ? (
                    <>
                      <LoaderCircle className="size-4 animate-spin" />
                      Ending
                    </>
                  ) : (
                    <>
                      <Mic className="size-4" />
                      {hasEnded ? "Start again" : "Retry connection"}
                    </>
                  )}
                </Button>
              ) : null}
            </div>
          </CardContent>
        </Card>
      </section>
    </AppShell>
  )
}

function formatStatusLabel(status: string) {
  switch (status) {
    case "connected":
      return "Connected"
    case "connecting":
      return "Connecting"
    case "disconnecting":
      return "Ending"
    case "error":
      return "Error"
    default:
      return "Ready"
  }
}

function formatModeLabel(mode: string) {
  return mode === "speaking" ? "Agent speaking" : "Listening"
}

function getTranscriptEmptyState({
  error,
  hasEnded,
  isConfigured,
  isProcessing,
  processingStage,
  status,
}: {
  error: string | null
  hasEnded: boolean
  isConfigured: boolean
  isProcessing: boolean
  processingStage: "idle" | "ending" | "analyzing" | "saving"
  status: string
}) {
  if (!isConfigured) {
    return "Add VITE_ELEVENLABS_AGENT_ID to start a live ElevenLabs conversation from this page."
  }

  if (isProcessing) {
    return getProcessingDescription(processingStage)
  }

  if (error) {
    return "The conversation did not start cleanly. Use Retry connection to request the microphone again and restart the session."
  }

  if (hasEnded) {
    return "This conversation has ended. Start again to open a fresh live session for the same scenario."
  }

  if (status === "connecting") {
    return "Connecting to ElevenLabs and waiting for the first live turn to appear here."
  }

  if (status === "connected") {
    return "The session is live. Speak naturally and each turn will appear here as the transcript streams in."
  }

  return "Preparing the microphone and live transcript for this scenario."
}

function getProcessingTitle(stage: "idle" | "ending" | "analyzing" | "saving") {
  switch (stage) {
    case "ending":
      return "Ending call"
    case "analyzing":
      return "Analyzing conversation"
    case "saving":
      return "Saving recap"
    default:
      return "Working"
  }
}

function getProcessingDescription(
  stage: "idle" | "ending" | "analyzing" | "saving"
) {
  switch (stage) {
    case "ending":
      return "Closing the live session and freezing the final transcript before recap analysis starts."
    case "analyzing":
      return "Reviewing the conversation with the local Ollama model to extract strengths and corrections."
    case "saving":
      return "Saving the recap in Convex and preparing the review page."
    default:
      return "Working on your session recap."
  }
}

function getProcessingButtonLabel(
  stage: "idle" | "ending" | "analyzing" | "saving"
) {
  switch (stage) {
    case "ending":
      return "Ending"
    case "analyzing":
      return "Analyzing"
    case "saving":
      return "Saving"
    default:
      return "Processing"
  }
}

function normalizeAchievedOutcomes(outcomes: number[], totalOutcomes: number) {
  return Array.from(
    new Set(
      outcomes.filter(
        (outcome) =>
          Number.isInteger(outcome) && outcome >= 1 && outcome <= totalOutcomes
      )
    )
  ).sort((left, right) => left - right)
}
