import { createFileRoute } from "@tanstack/react-router"

import { AppShell, PageIntro } from "@/components/parla/app-shell"
import { LevelCard } from "@/components/parla/cards"
import { levels } from "@/lib/parla-content"

export const Route = createFileRoute("/levels/")({
  head: () => ({
    meta: [{ title: "Parla | Level Paths" }],
  }),
  component: LevelsPage,
})

function LevelsPage() {
  return (
    <AppShell className="space-y-8 pb-8">
      <PageIntro
        eyebrow="Level map"
        title="Browse the Italian path from first exchanges to nuanced conversation."
        description="Levels are the structural backbone of Parla, but each level still points learners toward specific real-life scenarios instead of abstract lesson modules."
      />

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {levels.map((level) => (
          <LevelCard key={level.id} level={level} />
        ))}
      </section>
    </AppShell>
  )
}