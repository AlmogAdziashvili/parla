import { createOllama } from "ollama-ai-provider-v2"
import { generateText, Output } from "ai"
import { z } from "zod"
const ollama = createOllama()
const recapSchema = z.object({
  score: z.number().min(0).max(100),
  strengths: z.array(z.string().min(1)).min(2).max(4),
  corrections: z.array(z.string().min(1)).min(2).max(4),
})
function getTranscriptText(
  transcript
) {
  return transcript.map((turn) => `${turn.speaker}: ${turn.text}`).join("\n")
}
const data = {
  scenarioId: "spanish-restaurant",
  scenarioTitle: "Ordering at a Restaurant in Spanish",
  objective: "Practice ordering food and drinks in Spanish at a restaurant.",
  learnerRole: "A student learning Spanish who is ordering food at a restaurant.",
  agentRole: "A waiter at a Spanish restaurant taking the order.",
  transcript: [
    { speaker: "Learner", text: "Hola, me gustaría una mesa para uno, por favor." },
    { speaker: "Agent", text: "Claro, sígame por favor." },
    { speaker: "Learner", text: "Gracias. ¿Me puede traer el menú?" },
  ],
}
const { output } = await generateText({
  model: ollama.chat('gpt-oss:20b'),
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
    "Reply in english, even if the conversation is in another language.",
    "Transcript:",
    getTranscriptText(data.transcript),
  ].join("\n\n"),
})
