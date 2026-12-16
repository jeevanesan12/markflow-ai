import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { Badge } from "../common/Badge";
import { Card } from "../common/Card";

export interface ContentStatusItem {
  status: string;
  count: number;
}

interface ContentStatusChartProps {
  data: ContentStatusItem[];
  isSample?: boolean;
}

export const ContentStatusChart: React.FC<ContentStatusChartProps> = ({
  data,
  isSample = true
}) => {
  return (
    <Card className="flex flex-col">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h2 className="font-serif text-lg font-medium text-ink-900">
            Content Status Overview
          </h2>
          <p className="text-xs text-ink-500">
            Pipeline distribution across editorial stages
          </p>
        </div>
        {isSample ? <Badge variant="default">Sample Data</Badge> : <Badge variant="accent">Live</Badge>}
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
          >
            <CartesianGrid
              stroke="#EAE6E1"
              strokeDasharray="3 3"
              vertical={false}
            />
            <XAxis
              dataKey="status"
              tick={{ fill: "#78716C", fontSize: 12 }}
              axisLine={{ stroke: "#EAE6E1" }}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: "#78716C", fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              allowDecimals={false}
            />
            <Tooltip
              cursor={{ fill: "rgba(209, 91, 40, 0.08)" }}
              contentStyle={{
                backgroundColor: "#FFFFFF",
                border: "1px solid #EAE6E1",
                borderRadius: "12px",
                color: "#18181B",
                fontSize: "12px",
                boxShadow: "0 4px 16px rgba(24,24,27,0.06)"
              }}
            />
            <Bar
              dataKey="count"
              fill="#D15B28"
              radius={[8, 8, 0, 0]}
              maxBarSize={44}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
};
