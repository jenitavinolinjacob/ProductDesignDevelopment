import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

export interface TemperaturePoint {
  date: string
  temperature: number
}

export function TemperatureChart({ data }: { data: TemperaturePoint[] }) {
  if (data.length === 0) return <p className="chart-empty">Log compost observations to see temperature history.</p>
  return (
    <div className="chart-wrap" role="img" aria-label="Compost temperature history in degrees Celsius">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -20 }}>
          <CartesianGrid stroke="#e9ece4" vertical={false} />
          <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fill: '#7b857b', fontSize: 11 }} />
          <YAxis tickLine={false} axisLine={false} tick={{ fill: '#7b857b', fontSize: 11 }} unit="°" />
          <Tooltip />
          <Line type="monotone" dataKey="temperature" stroke="#71936d" strokeWidth={2.5} dot={{ r: 3, fill: '#71936d' }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
