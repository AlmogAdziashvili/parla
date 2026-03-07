"use client"

import * as React from "react"
import * as RechartsPrimitive from "recharts"

import { cn } from "@/lib/utils"

export type ChartConfig = {
  [key: string]: {
    label?: React.ReactNode
    icon?: React.ComponentType<{ className?: string }>
    color?: string
    theme?: {
      light: string
      dark: string
    }
  }
}

type ChartContextValue = {
  config: ChartConfig
}

const ChartContext = React.createContext<ChartContextValue | null>(null)

function useChart() {
  const context = React.useContext(ChartContext)

  if (!context) {
    throw new Error("Chart components must be used within a ChartContainer.")
  }

  return context
}

function ChartContainer({
  children,
  className,
  config,
  ...props
}: React.ComponentProps<"div"> & {
  config: ChartConfig
  children: React.ComponentProps<typeof RechartsPrimitive.ResponsiveContainer>["children"]
}) {
  const chartId = React.useId().replace(/:/g, "")

  return (
    <ChartContext.Provider value={{ config }}>
      <div
        data-slot="chart"
        data-chart={chartId}
        className={cn(
          "h-[220px] w-full text-xs [&_.recharts-cartesian-axis-tick_text]:fill-muted-foreground [&_.recharts-cartesian-grid_line]:stroke-border/70 [&_.recharts-curve.recharts-tooltip-cursor]:stroke-border [&_.recharts-layer]:outline-none",
          className
        )}
        {...props}
      >
        <ChartStyle chartId={chartId} config={config} />
        <RechartsPrimitive.ResponsiveContainer>
          {children}
        </RechartsPrimitive.ResponsiveContainer>
      </div>
    </ChartContext.Provider>
  )
}

function ChartStyle({
  chartId,
  config,
}: {
  chartId: string
  config: ChartConfig
}) {
  const rules = Object.entries(config)
    .map(([key, value]) => {
      if (value.theme) {
        return [
          `[data-chart=${chartId}] { --color-${key}: ${value.theme.light}; }`,
          `.dark [data-chart=${chartId}] { --color-${key}: ${value.theme.dark}; }`,
        ].join("\n")
      }

      if (value.color) {
        return `[data-chart=${chartId}] { --color-${key}: ${value.color}; }`
      }

      return null
    })
    .filter(Boolean)
    .join("\n")

  if (!rules) {
    return null
  }

  return <style dangerouslySetInnerHTML={{ __html: rules }} />
}

const ChartTooltip = RechartsPrimitive.Tooltip

function ChartTooltipContent({
  active,
  className,
  hideIndicator = false,
  hideLabel = false,
  indicator = "dot",
  label,
  labelFormatter,
  nameKey,
  payload,
}: React.ComponentProps<typeof RechartsPrimitive.Tooltip> & {
  hideIndicator?: boolean
  hideLabel?: boolean
  indicator?: "dot" | "line" | "dashed"
  nameKey?: string
}) {
  const { config } = useChart()

  if (!active || !payload?.length) {
    return null
  }

  const labelValue = labelFormatter ? labelFormatter(label, payload) : label

  return (
    <div
      className={cn(
        "grid min-w-[8rem] gap-2 rounded-[1rem] border border-border/70 bg-background px-3 py-2 text-xs shadow-xl",
        className
      )}
    >
      {!hideLabel && labelValue ? (
        <div className="font-medium text-foreground">{labelValue}</div>
      ) : null}
      <div className="grid gap-1.5">
        {payload.map((item, index) => {
          const lookupKey =
            (nameKey ? item.payload?.[nameKey] : undefined) ?? item.dataKey ?? item.name
          const itemConfig =
            typeof lookupKey === "string" ? config[lookupKey] : undefined
          const color =
            item.color ?? item.payload?.fill ?? `var(--color-${String(item.dataKey)})`

          return (
            <div key={`${item.dataKey}-${index}`} className="flex items-center gap-2">
              {!hideIndicator ? (
                indicator === "dot" ? (
                  <span
                    className="size-2 shrink-0 rounded-full"
                    style={{ backgroundColor: color }}
                  />
                ) : (
                  <span
                    className={cn(
                      "h-0 w-3 shrink-0 border-t-2",
                      indicator === "dashed" && "border-dashed"
                    )}
                    style={{ borderColor: color }}
                  />
                )
              ) : null}
              <span className="text-muted-foreground">
                {itemConfig?.label ?? item.name ?? item.dataKey}
              </span>
              <span className="ml-auto font-medium text-foreground">
                {item.value}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export { ChartContainer, ChartTooltip, ChartTooltipContent }