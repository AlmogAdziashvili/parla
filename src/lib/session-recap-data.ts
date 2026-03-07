import { convexQuery } from "@convex-dev/react-query"
import { useQuery } from "@tanstack/react-query"

import { api } from "../../convex/_generated/api"
import type { SessionRecap } from "@/lib/parla-content"

export function useSessionRecap(sessionId: string) {
  const query = useQuery(convexQuery(api.sessionRecaps.get, { id: sessionId }))

  return {
    ...query,
    recap: (query.data ?? null) as SessionRecap | null,
  }
}

export function useSessionRecapByScenario(scenarioId: string) {
  const query = useQuery(
    convexQuery(api.sessionRecaps.getByScenario, { scenarioId })
  )

  return {
    ...query,
    recap: (query.data ?? null) as SessionRecap | null,
  }
}

export function useSessionRecapHistoryByScenario(
  scenarioId: string,
  limit = 12
) {
  const query = useQuery(
    convexQuery(api.sessionRecaps.getHistoryByScenario, { scenarioId, limit })
  )

  return {
    ...query,
    recaps: (query.data ?? []) as Array<SessionRecap>,
  }
}

export function useRecentSessionRecaps(limit = 5) {
  const query = useQuery(convexQuery(api.sessionRecaps.getRecent, { limit }))

  return {
    ...query,
    recaps: (query.data ?? []) as Array<SessionRecap>,
  }
}

export function useAllSessionRecaps() {
  const query = useQuery(convexQuery(api.sessionRecaps.getAll, {}))

  return {
    ...query,
    recaps: (query.data ?? []) as Array<SessionRecap>,
  }
}