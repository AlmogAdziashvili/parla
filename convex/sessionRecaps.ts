import { v } from "convex/values"

import { mutation, query } from "./_generated/server"

export const save = mutation({
  args: {
    id: v.string(),
    scenarioId: v.string(),
    score: v.number(),
    strengths: v.array(v.string()),
    corrections: v.array(v.string()),
    messageCorrections: v.array(
      v.object({
        originalIndex: v.number(),
        correction: v.string(),
      })
    ),
    transcript: v.array(
      v.object({
        speaker: v.string(),
        text: v.string(),
      })
    ),
    createdAt: v.number(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("sessionRecaps")
      .filter((q) => q.eq(q.field("id"), args.id))
      .first()

    const nextValue = {
      id: args.id,
      scenarioId: args.scenarioId,
      score: args.score,
      strengths: args.strengths,
      corrections: args.corrections,
      messageCorrections: args.messageCorrections,
      transcript: args.transcript,
      createdAt: args.createdAt,
    }

    if (existing?._id) {
      await ctx.db.patch(existing._id, nextValue)
      return args.id
    }

    await ctx.db.insert("sessionRecaps", nextValue)
    return args.id
  },
})

export const get = query({
  args: { id: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("sessionRecaps")
      .filter((q) => q.eq(q.field("id"), args.id))
      .first()
  },
})

export const getByScenario = query({
  args: { scenarioId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("sessionRecaps")
      .filter((q) => q.eq(q.field("scenarioId"), args.scenarioId))
      .first()
  },
})

export const getHistoryByScenario = query({
  args: { scenarioId: v.string(), limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const limit = Math.max(1, args.limit ?? 12)

    return (await ctx.db.query("sessionRecaps").collect())
      .filter((recap) => recap.scenarioId === args.scenarioId)
      .sort((left, right) => (left.createdAt ?? 0) - (right.createdAt ?? 0))
      .slice(-limit)
  },
})

export const getRecent = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const recaps = await ctx.db.query("sessionRecaps").collect()
    const limit = Math.max(1, args.limit ?? 5)

    return recaps
      .sort((left, right) => (right.createdAt ?? 0) - (left.createdAt ?? 0))
      .slice(0, limit)
  },
})

export const getAll = query({
  args: {},
  handler: async (ctx) => {
    return (await ctx.db.query("sessionRecaps").collect()).sort(
      (left, right) => (right.createdAt ?? 0) - (left.createdAt ?? 0)
    )
  },
})