import { convexQuery } from "@convex-dev/react-query"
import { useQuery } from "@tanstack/react-query"

import { api } from "../../convex/_generated/api"
import type { Scenario } from "@/lib/parla-content"

export function useScenariosData() {
  const query = useQuery(convexQuery(api.scenarios.get, {}))

  return {
    ...query,
    scenarios: (query.data ?? []) as Scenario[],
  }
}