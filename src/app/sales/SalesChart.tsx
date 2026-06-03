"use client"

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts"

type DataPoint = {
  label: string
  treatment: number
  product: number
  total: number
}

export default function SalesChart({ data }: { data: DataPoint[] }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ top: 4, right: 8, left: 8, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f5f5f4" />
        <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#78716c" }} />
        <YAxis
          tickFormatter={(v) => `¥${(v / 1000).toFixed(0)}k`}
          tick={{ fontSize: 11, fill: "#78716c" }}
        />
        <Tooltip
          formatter={(value, name) => [
            `¥${Number(value).toLocaleString()}`,
            name === "treatment" ? "施術売上" : "物販売上",
          ]}
          contentStyle={{ borderRadius: "10px", fontSize: "13px" }}
        />
        <Legend
          formatter={(value) => (value === "treatment" ? "施術売上" : "物販売上")}
          iconType="circle"
        />
        <Bar dataKey="treatment" stackId="a" fill="#fb7185" radius={[0, 0, 0, 0]} />
        <Bar dataKey="product" stackId="a" fill="#fbbf24" radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}
