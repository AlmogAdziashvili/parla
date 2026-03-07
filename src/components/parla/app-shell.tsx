import type { ReactNode } from "react"
import { Link } from "@tanstack/react-router"
import { Languages, Mic, Sparkles } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { primaryNavigation } from "@/lib/parla-content"

export function AppShell({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div className="min-h-svh bg-[radial-gradient(circle_at_top_left,rgba(73,160,162,0.18),transparent_28%),radial-gradient(circle_at_top_right,rgba(237,142,95,0.12),transparent_24%),linear-gradient(180deg,rgba(255,255,255,0.98),rgba(248,249,247,1))] text-foreground">
      <div className="mx-auto flex min-h-svh w-full max-w-7xl flex-col px-4 py-4 sm:px-6 lg:px-8">
        <header className="sticky top-4 z-20 mb-8 rounded-full border border-foreground/10 bg-background/85 px-3 py-3 shadow-sm backdrop-blur sm:px-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm">
                <Mic className="size-5" />
              </div>
              <div>
                <Link
                  to="/"
                  className="block text-lg font-semibold tracking-tight"
                >
                  Parla
                </Link>
                <p className="text-xs text-muted-foreground">
                  Real-life Italian voice practice
                </p>
              </div>
            </div>

            <nav className="flex flex-wrap items-center gap-1">
              {primaryNavigation.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  activeProps={{
                    className:
                      "border border-primary/15 bg-primary/10 text-foreground shadow-sm",
                  }}
                  activeOptions={{ exact: item.to === "/" }}
                  className="rounded-full px-3 py-2 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground"
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className="hidden items-center gap-2 md:flex">
              <Badge variant="outline" className="gap-1 rounded-full px-3 py-1">
                <Languages className="size-3.5" />
                Italian only
              </Badge>
              <Button asChild size="sm" className="rounded-full">
                <Link to="/scenarios">Start speaking</Link>
              </Button>
            </div>
          </div>
        </header>

        <main className={cn("flex-1", className)}>{children}</main>

        <footer className="mt-12 flex flex-col gap-3 border-t border-foreground/10 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>
            Parla focuses on voice-driven Italian scenarios, levels, and quick
            feedback loops.
          </p>
          <div className="flex items-center gap-2">
            <Sparkles className="size-4" />
            <span>Scenario-first learning flow</span>
          </div>
        </footer>
      </div>
    </div>
  )
}

export function PageIntro({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string
  title: string
  description: string
  actions?: ReactNode
}) {
  return (
    <section className="grid gap-6 rounded-[2rem] border border-foreground/10 bg-background/80 p-6 shadow-sm backdrop-blur sm:p-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
      <div className="space-y-4">
        <Badge
          variant="outline"
          className="rounded-full px-3 py-1 tracking-[0.18em] uppercase"
        >
          {eyebrow}
        </Badge>
        <div className="max-w-3xl space-y-3">
          <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            {title}
          </h1>
          <p className="max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
            {description}
          </p>
        </div>
      </div>
      {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
    </section>
  )
}

export function SectionHeader({
  title,
  description,
  action,
}: {
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1">
        <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
        <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
          {description}
        </p>
      </div>
      {action}
    </div>
  )
}
