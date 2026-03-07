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

const recapSchema = z.object({
  score: z.number().min(0).max(100),
  strengths: z.array(z.string().min(1)).min(2).max(4),
  corrections: z.array(z.string().min(1)).min(2).max(4),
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
  return transcript.map((turn) => `${turn.speaker}: ${turn.text}`).join("\n")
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
          "You review language-learning roleplay conversations. Return concise, specific coaching output only.",
        prompt: [
          `Scenario title: ${data.scenarioTitle ?? data.scenarioId}`,
          `Objective: ${data.objective ?? "Unknown"}`,
          `Learner role: ${data.learnerRole ?? "Unknown"}`,
          `Agent role: ${data.agentRole ?? "Unknown"}`,
          "Analyze the conversation and produce:",
          "- a score from 0 to 100",
          "- 2 to 4 strengths that describe what the learner did well",
          "- 2 to 4 corrections that are specific, actionable, and phrased naturally",
          "Base your response only on the transcript below.",
          "Transcript:",
          getTranscriptText(data.transcript),
        ].join("\n\n"),
      })

      const convex = new ConvexHttpClient(convexUrl)

      await convex.mutation(anyApi.sessionRecaps.save, {
        id: data.conversationId,
        scenarioId: data.scenarioId,
        score: output.score,
        strengths: output.strengths,
        corrections: output.corrections,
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
