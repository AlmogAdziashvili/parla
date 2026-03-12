import { createServerFn } from "@tanstack/react-start"
import { z } from "zod"
import { generateText, Output } from "ai"
import { ConvexHttpClient } from "convex/browser"
import { anyApi } from "convex/server"
import { createOllama } from "ollama-ai-provider-v2"

const recapRequestSchema = z.object({
  conversationId: z.string().min(1),
  scenarioId: z.string().min(1),
  scenarioTitle: z.string().optional(),
  objective: z.string().optional(),
  learnerRole: z.string().optional(),
  agentRole: z.string().optional(),
  transcript: z
    .array(
      z.object({
        speaker: z.string().min(1),
        text: z.string().min(1),
      })
    )
    .min(1),
})

const messageCorrectionSchema = z.object({
  originalIndex: z.number().int().min(0),
  correction: z.string().min(1),
})

const recapSchema = z.object({
  score: z.number().min(0).max(100),
  strengths: z.array(z.string().min(1)).min(1).max(3),
  corrections: z.array(z.string().min(1)).max(3),
  messageCorrections: z.array(messageCorrectionSchema).max(4).default([]),
})

const messageCorrectionsOnlySchema = z.object({
  messageCorrections: z.array(messageCorrectionSchema).max(4).default([]),
})

function getConvexUrl() {
  return process.env.CONVEX_URL ?? process.env.VITE_CONVEX_URL
}

function getTranscriptText(
  transcript: Array<{
    speaker: string
    text: string
  }>
) {
  return transcript
    .map((turn, index) => `[${index}] ${turn.speaker}: ${turn.text}`)
    .join("\n")
}

function getLearnerTranscriptText(
  transcript: Array<{
    speaker: string
    text: string
  }>
) {
  return transcript
    .flatMap((turn, index) =>
      turn.speaker === "You" && turn.text.trim()
        ? [`[${index}] ${turn.text}`]
        : []
    )
    .join("\n")
}

function normalizeRecapList(items: string[], maxItems: number) {
  return Array.from(
    new Set(items.map((item) => item.trim()).filter(Boolean))
  ).slice(0, maxItems)
}

function normalizeMessageCorrections(
  messageCorrections: Array<{
    originalIndex: number
    correction: string
  }>,
  transcript: Array<{
    speaker: string
    text: string
  }>
) {
  const learnerMessageIndexes = new Set(
    transcript.flatMap((turn, index) =>
      turn.speaker === "You" && turn.text.trim() ? [index] : []
    )
  )
  const seenIndexes = new Set<number>()

  return messageCorrections
    .map((item) => ({
      originalIndex: item.originalIndex,
      correction: item.correction.trim(),
    }))
    .filter((item) => {
      if (!learnerMessageIndexes.has(item.originalIndex)) {
        return false
      }

      if (item.correction.length === 0 || seenIndexes.has(item.originalIndex)) {
        return false
      }

      seenIndexes.add(item.originalIndex)
      return true
    })
    .slice(0, 4)
}

async function generateFallbackMessageCorrections({
  ollama,
  modelId,
  transcript,
  scenarioId,
  scenarioTitle,
  objective,
  learnerRole,
  agentRole,
  corrections,
}: {
  ollama: ReturnType<typeof createOllama>
  modelId: string
  transcript: Array<{
    speaker: string
    text: string
  }>
  scenarioId: string
  scenarioTitle?: string
  objective?: string
  learnerRole?: string
  agentRole?: string
  corrections: string[]
}) {
  const learnerTranscript = getLearnerTranscriptText(transcript)

  if (!learnerTranscript) {
    return []
  }

  const { output } = await generateText({
    model: ollama.chat(modelId),
    output: Output.object({
      schema: messageCorrectionsOnlySchema,
    }),
    system:
      "You extract targeted rewrites for a language-learning conversation. Review only learner messages. Return up to 4 concise rewrites for messages that materially need improvement. Do not rewrite tiny slips that sound natural in speech. Prefer 1 or 2 strong rewrites over returning none when a clear grammar, clarity, word-choice, or task-completion problem is present.",
    prompt: [
      `Scenario title: ${scenarioTitle ?? scenarioId}`,
      `Objective: ${objective ?? "Unknown"}`,
      `Learner role: ${learnerRole ?? "Unknown"}`,
      `Agent role: ${agentRole ?? "Unknown"}`,
      corrections.length > 0
        ? `Earlier recap corrections:\n${corrections.map((item) => `- ${item}`).join("\n")}`
        : "Earlier recap corrections: none",
      "Return messageCorrections only for learner messages shown below. Each item must use the exact transcript index as originalIndex.",
      "If any correction above maps to a learner message, include a rewrite for that message unless the issue is too minor for live speech.",
      "Learner messages:",
      learnerTranscript,
      "Full transcript for context:",
      getTranscriptText(transcript),
    ].join("\n\n"),
  })

  return normalizeMessageCorrections(output.messageCorrections, transcript)
}

function normalizeRecapOutput(
  output: z.infer<typeof recapSchema>,
  transcript: Array<{
    speaker: string
    text: string
  }>
) {
  return {
    score: output.score,
    strengths: normalizeRecapList(output.strengths, 3),
    corrections: normalizeRecapList(output.corrections, 3),
    messageCorrections: normalizeMessageCorrections(
      output.messageCorrections,
      transcript
    ),
  }
}

export const createRecap = createServerFn({ method: "POST" })
  .inputValidator(recapRequestSchema)
  .handler(async ({ data }) => {
    const convexUrl = getConvexUrl()

    if (!convexUrl) {
      throw new Error(
        "Missing CONVEX_URL or VITE_CONVEX_URL for recap persistence."
      )
    }

    const modelId = process.env.OLLAMA_MODEL ?? "llama3.2"
    const ollama = createOllama()

    try {
      const { output } = await generateText({
        model: ollama.chat(modelId),
        output: Output.object({
          schema: recapSchema,
        }),
        system:
          "You review language-learning roleplay conversations. Be candid, concise, and proportionate. Do not inflate praise and do not invent corrections for tiny slips that would sound natural in speech.",
        prompt: [
          `Scenario title: ${data.scenarioTitle ?? data.scenarioId}`,
          `Objective: ${data.objective ?? "Unknown"}`,
          `Learner role: ${data.learnerRole ?? "Unknown"}`,
          `Agent role: ${data.agentRole ?? "Unknown"}`,
          "Analyze the conversation and produce:",
          "- a score from 0 to 100",
          "- 1 to 3 strengths, only when the learner clearly did something well; keep them specific and avoid cheerleading language",
          "- 0 to 3 corrections, only for mistakes or misses that materially affect grammar, clarity, word choice, or task completion",
          "- messageCorrections: an array of targeted rewrites for specific learner (Marked 'You') messages that genuinely need correction; use the transcript index as originalIndex and return [] when none are needed",
          "- when you list any correction that clearly maps to a learner message, include the corresponding messageCorrections entry instead of leaving it empty",
          "- be slightly proactive: if the learner made a material mistake in a specific message, prefer returning a rewrite for that message",
          "Ignore tiny slips, punctuation, casing, filler words, or phrasing differences that would still sound natural in live speech.",
          "Prefer fewer stronger points over padded lists.",
          "Base your response only on the transcript below.",
          "Transcript:",
          getTranscriptText(data.transcript),
        ].join("\n\n"),
      })
      let normalizedOutput = normalizeRecapOutput(output, data.transcript)

      const hasLearnerMessages = data.transcript.some(
        (turn) => turn.speaker === "You" && turn.text.trim()
      )
      const shouldRequestFallbackMessageCorrections =
        hasLearnerMessages &&
        normalizedOutput.messageCorrections.length === 0 &&
        (normalizedOutput.corrections.length > 0 || normalizedOutput.score < 95)

      if (shouldRequestFallbackMessageCorrections) {
        const fallbackMessageCorrections = await generateFallbackMessageCorrections({
          ollama,
          modelId,
          transcript: data.transcript,
          scenarioId: data.scenarioId,
          scenarioTitle: data.scenarioTitle,
          objective: data.objective,
          learnerRole: data.learnerRole,
          agentRole: data.agentRole,
          corrections: normalizedOutput.corrections,
        })

        if (fallbackMessageCorrections.length > 0) {
          normalizedOutput = {
            ...normalizedOutput,
            messageCorrections: fallbackMessageCorrections,
          }
        }
      }

      const convex = new ConvexHttpClient(convexUrl)

      await convex.mutation(anyApi.sessionRecaps.save, {
        id: data.conversationId,
        scenarioId: data.scenarioId,
        score: normalizedOutput.score,
        strengths: normalizedOutput.strengths,
        corrections: normalizedOutput.corrections,
        messageCorrections: normalizedOutput.messageCorrections,
        transcript: data.transcript,
        createdAt: Date.now(),
      })

      return {
        sessionId: data.conversationId,
      }
    } catch (error) {
      console.log("Recap generation or saving failed:", error)
      throw new Error(
        error instanceof Error ? error.message : "Failed to generate recap."
      )
    }
  })
