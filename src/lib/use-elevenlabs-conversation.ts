import { startTransition, useCallback, useMemo, useState } from "react"
import { useConversation } from "@elevenlabs/react"
import type { Mode } from "@elevenlabs/react"

import type { Scenario } from "@/lib/parla-content"

export type ConversationTranscriptEntry = {
  id: string
  source: "user" | "ai"
  speaker: string
  text: string
}

type ConversationMessage = {
  event_id?: number
  message: string
  source: "user" | "ai"
}

const ELEVENLABS_AGENT_ID = import.meta.env.VITE_ELEVENLABS_AGENT_ID?.trim()
const ELEVENLABS_SERVER_LOCATION =
  import.meta.env.VITE_ELEVENLABS_SERVER_LOCATION ?? "us"

function buildScenarioPrompt(scenario: Scenario) {
  return [
    "You are Parla's Italian roleplay partner.",
    `Scenario title: ${scenario.title}`,
    `Scenario summary: ${scenario.summary}`,
    `Learner role: ${scenario.learnerRole}`,
    `Your role: ${scenario.agentRole}`,
    `Objective: ${scenario.objective}`,
    `Language focus: ${scenario.focus.join(", ")}`,
    "Success outcomes:",
    scenario.outcomes
      .map((outcome, index) => `${index + 1}. ${outcome}`)
      .join("\n"),
    `Coaching note: ${scenario.coachingTip}`,
    "Stay in character, speak natural Italian, and keep turns concise enough for spoken practice.",
    "If the learner struggles, help without breaking roleplay unless clarity is necessary.",
    "When one of the success outcomes is met, call the updateCriteriaStatus tool with the list of outcomes that have been achieved so far. For example, if the learner has met the first and third outcomes, call updateCriteriaStatus with {ids: [1, 3]}",
    "Always call the updateCriteriaStatus tool as soon as an outcome is met, before the next message in the conversation.",
  ].join("\n")
}

function upsertTranscriptEntry(
  previous: Array<ConversationTranscriptEntry>,
  nextMessage: ConversationMessage
) {
  const entryId = `${nextMessage.source}-${nextMessage.event_id ?? nextMessage.message}`
  const nextEntry: ConversationTranscriptEntry = {
    id: entryId,
    source: nextMessage.source,
    speaker: nextMessage.source === "user" ? "You" : "AI agent",
    text: nextMessage.message,
  }

  const existingIndex = previous.findIndex((entry) => entry.id === entryId)

  if (existingIndex === -1) {
    return [...previous, nextEntry]
  }

  const updated = [...previous]
  updated[existingIndex] = nextEntry
  return updated
}

function getErrorMessage(error: unknown) {
  if (typeof error === "string") {
    return error
  }

  if (error instanceof Error) {
    return error.message
  }

  return "Unable to start the ElevenLabs conversation."
}

export function useElevenLabsConversation(
  scenario: Scenario,
  onUpdateCriteriaStatus: ({ ids }: { ids: number[] }) => void
) {
  const [transcript, setTranscript] = useState<
    Array<ConversationTranscriptEntry>
  >([])
  const [micMuted, setMicMuted] = useState(false)
  const [mode, setMode] = useState<Mode>("listening")
  const [conversationId, setConversationId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [hasEnded, setHasEnded] = useState(false)

  const scenarioPrompt = useMemo(
    () => buildScenarioPrompt(scenario),
    [scenario]
  )

  const conversation = useConversation({
    micMuted,
    serverLocation: ELEVENLABS_SERVER_LOCATION,
    onMessage: (message) => {
      startTransition(() => {
        setTranscript((previous) => upsertTranscriptEntry(previous, message))
      })
      setError(null)
    },
    onModeChange: ({ mode: nextMode }) => {
      setMode(nextMode)
    },
    onError: (nextError) => {
      setError(getErrorMessage(nextError))
    },
    onDisconnect: (details) => {
      setHasEnded(true)

      if (details.reason === "error" && details.message) {
        setError(details.message)
      }
    },
  })

  const startConversation = useCallback(async () => {
    if (!ELEVENLABS_AGENT_ID) {
      setError(
        "Missing VITE_ELEVENLABS_AGENT_ID. Add a public ElevenLabs agent ID before starting a conversation."
      )
      return null
    }

    if (
      conversation.status === "connecting" ||
      conversation.status === "connected" ||
      conversation.status === "disconnecting"
    ) {
      return conversation.getId() ?? conversationId
    }

    setError(null)
    setHasEnded(false)
    setTranscript([])
    setConversationId(null)
    onUpdateCriteriaStatus({ ids: [] })

    try {
      await navigator.mediaDevices.getUserMedia({ audio: true })

      const nextConversationId = await conversation.startSession({
        agentId: ELEVENLABS_AGENT_ID,
        connectionType: "webrtc",
        userId: scenario.id,
        overrides: {
          agent: {
            prompt: { prompt: scenarioPrompt },
            firstMessage: scenario.opener,
          },
          conversation: {
            textOnly: false,
          },
        },
        clientTools: {
          updateCriteriaStatus: onUpdateCriteriaStatus,
        },
      })

      setConversationId(nextConversationId)
      return nextConversationId
    } catch (nextError) {
      setError(getErrorMessage(nextError))
      return null
    }
  }, [
    conversation,
    conversationId,
    onUpdateCriteriaStatus,
    scenario.id,
    scenario.opener,
    scenarioPrompt,
  ])

  const endConversation = useCallback(async () => {
    setHasEnded(true)

    try {
      await conversation.endSession()
    } catch (nextError) {
      setError(getErrorMessage(nextError))
    }
  }, [conversation])

  const toggleMute = useCallback(() => {
    setMicMuted((previous) => !previous)
  }, [])

  return {
    transcript,
    micMuted,
    mode,
    error,
    hasEnded,
    conversationId,
    isConfigured: Boolean(ELEVENLABS_AGENT_ID),
    status: conversation.status,
    isSpeaking: conversation.isSpeaking,
    startConversation,
    endConversation,
    toggleMute,
  }
}
