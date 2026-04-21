import { v } from "convex/values"

import { mutation, query } from "./_generated/server"

const scenarioArgs = {
  id: v.string(),
  title: v.string(),
  category: v.union(
    v.literal("Everyday"),
    v.literal("Travel"),
    v.literal("Work"),
    v.literal("Food"),
    v.literal("Urgent")
  ),
  levelId: v.union(
    v.literal("a1"),
    v.literal("a2"),
    v.literal("b1"),
    v.literal("b2")
  ),
  duration: v.string(),
  summary: v.string(),
  learnerRole: v.string(),
  agentRole: v.string(),
  objective: v.string(),
  focus: v.array(v.string()),
  opener: v.string(),
  coachingTip: v.string(),
  outcomes: v.array(v.string()),
}

export const get = query({
  args: {},
  handler: async (ctx) => {
    const scenarios = await ctx.db.query("scenarios").collect()

    return scenarios.sort((left, right) => left.title.localeCompare(right.title))
  },
})

export const upsert = mutation({
  args: scenarioArgs,
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("scenarios")
      .filter((q) => q.eq(q.field("id"), args.id))
      .first()

    const nextValue = {
      id: args.id,
      title: args.title,
      category: args.category,
      levelId: args.levelId,
      duration: args.duration,
      summary: args.summary,
      learnerRole: args.learnerRole,
      agentRole: args.agentRole,
      objective: args.objective,
      focus: args.focus,
      opener: args.opener,
      coachingTip: args.coachingTip,
      outcomes: args.outcomes,
    }

    if (existing?._id) {
      await ctx.db.patch(existing._id, nextValue)
      return args.id
    }

    await ctx.db.insert("scenarios", nextValue)
    return args.id
  },
})
