import { query } from "./_generated/server"

export const get = query({
  args: {},
  handler: async (ctx) => {
    const scenarios = await ctx.db.query("scenarios").collect()

    return scenarios.sort((left, right) => left.title.localeCompare(right.title))
  },
})