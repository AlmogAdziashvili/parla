import { Outlet, createFileRoute } from "@tanstack/react-router"

export const Route = createFileRoute("/levels")({
  component: LevelsLayout,
})

function LevelsLayout() {
  return <Outlet />
}
