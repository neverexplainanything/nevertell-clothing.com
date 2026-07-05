'use client'

import { useState } from 'react'

export type TimeSeriesPoint = { date: string; value: number }

type ChartProps = {
  data: TimeSeriesPoint[]
  format?: (value: number) => string
  height?: number
}

const PAD = { top: 12, right: 12, bottom: 22, left: 36 }

function niceMax(value: number): number {
  if (value <= 0) return 10
  const mag = Math.pow(10, Math.floor(Math.log10(value)))
  const norm = value / mag
  let step = 1
  if (norm <= 1) step = 1
  else if (norm <= 2) step = 2
  else if (norm <= 5) step = 5
  else step = 10
  return step * mag
}

function dateLabel(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

function Chart({
  data,
  format = (v) => String(v),
  height = 180,
  kind,
}: ChartProps & { kind: 'line' | 'bar' }) {
  const [hover, setHover] = useState<number | null>(null)
  const width = 600
  const innerW = width - PAD.left - PAD.right
  const innerH = height - PAD.top - PAD.bottom

  const max = niceMax(Math.max(0, ...data.map((d) => d.value)))
  const step = data.length > 1 ? innerW / (data.length - 1) : innerW
  const barW = data.length > 0 ? Math.max(2, innerW / data.length - 2) : 0

  const x = (i: number) => PAD.left + (data.length > 1 ? i * step : innerW / 2)
  const y = (v: number) => PAD.top + innerH - (max > 0 ? (v / max) * innerH : 0)

  const linePath = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(d.value).toFixed(1)}`)
    .join(' ')

  const areaPath =
    data.length > 0
      ? `${linePath} L${x(data.length - 1).toFixed(1)},${(PAD.top + innerH).toFixed(1)} L${x(0).toFixed(1)},${(PAD.top + innerH).toFixed(1)} Z`
      : ''

  const ticks = [0, 0.5, 1].map((t) => Math.round(max * t))

  return (
    <div className="w-full overflow-hidden">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full"
        preserveAspectRatio="none"
        role="img"
        onMouseLeave={() => setHover(null)}
      >
        {/* Y gridlines */}
        {ticks.map((t, i) => {
          const yy = y(t)
          return (
            <g key={i}>
              <line
                x1={PAD.left}
                x2={width - PAD.right}
                y1={yy}
                y2={yy}
                className="stroke-border"
                strokeDasharray="2 3"
                strokeWidth={1}
              />
              <text
                x={PAD.left - 6}
                y={yy + 3}
                textAnchor="end"
                className="fill-muted-foreground text-[10px]"
              >
                {format(t)}
              </text>
            </g>
          )
        })}

        {/* Shapes */}
        {kind === 'line' && data.length > 0 && (
          <>
            <path d={areaPath} className="fill-primary/10" />
            <path
              d={linePath}
              className="stroke-primary fill-none"
              strokeWidth={1.5}
              strokeLinejoin="round"
            />
          </>
        )}
        {kind === 'bar' &&
          data.map((d, i) => (
            <rect
              key={i}
              x={x(i) - barW / 2}
              y={y(d.value)}
              width={barW}
              height={PAD.top + innerH - y(d.value)}
              className={hover === i ? 'fill-primary' : 'fill-primary/60'}
            />
          ))}

        {/* X labels (every ~7 ticks) */}
        {data.map((d, i) => {
          const showLabel =
            data.length <= 10 ||
            i === 0 ||
            i === data.length - 1 ||
            i % Math.ceil(data.length / 6) === 0
          if (!showLabel) return null
          return (
            <text
              key={i}
              x={x(i)}
              y={height - 6}
              textAnchor="middle"
              className="fill-muted-foreground text-[10px]"
            >
              {dateLabel(d.date)}
            </text>
          )
        })}

        {/* Hover hit targets */}
        {data.map((d, i) => (
          <rect
            key={`hit-${i}`}
            x={x(i) - step / 2}
            y={PAD.top}
            width={step}
            height={innerH}
            fill="transparent"
            onMouseEnter={() => setHover(i)}
          />
        ))}

        {/* Hover marker */}
        {hover !== null && data[hover] && (
          <g>
            <line
              x1={x(hover)}
              x2={x(hover)}
              y1={PAD.top}
              y2={PAD.top + innerH}
              className="stroke-foreground/40"
              strokeWidth={1}
              strokeDasharray="2 2"
            />
            {kind === 'line' && (
              <circle cx={x(hover)} cy={y(data[hover].value)} r={3} className="fill-primary" />
            )}
          </g>
        )}
      </svg>

      {hover !== null && data[hover] && (
        <div className="mt-1 text-xs text-muted-foreground flex justify-end gap-3 px-1">
          <span>{dateLabel(data[hover].date)}</span>
          <span className="text-foreground font-medium">{format(data[hover].value)}</span>
        </div>
      )}
    </div>
  )
}

export function LineChart(props: ChartProps) {
  return <Chart {...props} kind="line" />
}

export function BarChart(props: ChartProps) {
  return <Chart {...props} kind="bar" />
}
