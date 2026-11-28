import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { fromDateKey } from '../lib/dates.ts'
import { HEX } from '../lib/colors.ts'

export interface Point {
  date: string
  value: number | null
}

const shortDate = (d: string) => fromDateKey(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })

/**
 * Single-series line chart: 2px line, small dots, recessive grid,
 * crosshair + tooltip on hover/touch. No legend (the card title names the series).
 */
export default function TrendChart({
  data,
  color,
  domain = ['auto', 'auto'],
  unit = '',
  ticks,
}: {
  data: Point[]
  color: string
  domain?: [number | string | ((v: number) => number), number | string | ((v: number) => number)]
  unit?: string
  ticks?: number[]
}) {
  return (
    <div className="h-48 select-none">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid stroke={HEX.border} strokeOpacity={0.6} vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={shortDate}
            tick={{ fill: HEX.muted, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            minTickGap={28}
          />
          <YAxis
            domain={domain}
            ticks={ticks}
            tick={{ fill: HEX.muted, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={36}
            allowDecimals
            tickFormatter={(v: number) => String(Math.round(v * 10) / 10)}
          />
          <Tooltip
            cursor={{ stroke: HEX.muted, strokeWidth: 1 }}
            content={({ active, payload, label }) => {
              const v = payload?.[0]?.value
              if (!active || typeof v !== 'number') return null
              return (
                <div className="rounded-xl border border-border bg-surface-2 px-3 py-2 text-sm shadow-lg">
                  <p className="text-muted">{shortDate(String(label))}</p>
                  <p className="font-semibold tabular-nums">
                    {Math.round(v * 10) / 10}
                    {unit}
                  </p>
                </div>
              )
            }}
          />
          <Line
            type="linear"
            dataKey="value"
            stroke={color}
            strokeWidth={2}
            dot={{ r: 3, fill: color, strokeWidth: 0 }}
            activeDot={{ r: 5, fill: color, stroke: HEX.surface, strokeWidth: 2 }}
            connectNulls
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
