import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

export interface GrowthPoint {
  date: string
  height: number
}

export function PlantGrowthChart({ data }: { data: GrowthPoint[] }) {
  if (data.length === 0) return <p className="chart-empty">Record plant heights in observations to see growth history.</p>
  return (
    <div className="chart-wrap" role="img" aria-label="Plant growth history in centimeters">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -20 }}>
          <CartesianGrid stroke="#e9ece4" vertical={false} />
          <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fill: '#7b857b', fontSize: 11 }} />
          <YAxis tickLine={false} axisLine={false} tick={{ fill: '#7b857b', fontSize: 11 }} unit=" cm" />
          <Tooltip />
          <Line type="monotone" dataKey="height" stroke="#a88658" strokeWidth={2.5} dot={{ r: 3, fill: '#a88658' }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
