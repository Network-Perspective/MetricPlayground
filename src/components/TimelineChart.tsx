import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { EmailEvent } from "../logic/types";

interface TimelineChartProps {
  events: EmailEvent[];
}

function formatTime(date: Date): string {
  const hours = date.getHours().toString().padStart(2, "0");
  const minutes = date.getMinutes().toString().padStart(2, "0");
  return `${hours}:${minutes}`;
}

export function TimelineChart({ events }: TimelineChartProps) {
  // Convert events to chart data format
  // X-axis: hour of day (0-24 as decimal, e.g., 9.5 = 9:30 AM)
  // Y-axis: always 1 (just to plot the points)
  const chartData = events.map((event) => {
    const hours = event.timestamp.getHours();
    const minutes = event.timestamp.getMinutes();
    const timeDecimal = hours + minutes / 60;

    return {
      time: timeDecimal,
      y: 1,
      timestamp: event.timestamp,
    };
  });

  // Custom tooltip
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white px-3 py-2 border border-gray-300 rounded shadow-lg">
          <p className="text-sm font-semibold">{formatTime(data.timestamp)}</p>
        </div>
      );
    }
    return null;
  };

  // Format X-axis labels (show as HH:00)
  const formatXAxis = (value: number) => {
    const hours = Math.floor(value);
    return `${hours.toString().padStart(2, "0")}:00`;
  };

  return (
    <div className="bg-white border border-gray-300 rounded-lg p-6 shadow-sm">
      <h2 className="text-xl font-semibold mb-4">Message Timeline</h2>

      <ResponsiveContainer width="100%" height={200}>
        <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />

          <XAxis
            type="number"
            dataKey="time"
            name="Time"
            domain={[6, 20]}
            ticks={[6, 8, 10, 12, 14, 16, 18, 20]}
            tickFormatter={formatXAxis}
            label={{ value: "Time of Day", position: "insideBottom", offset: -10 }}
          />

          <YAxis
            type="number"
            dataKey="y"
            domain={[0, 2]}
            hide
          />

          {/* Working hours shading (9-17) */}
          <ReferenceLine
            x={9}
            stroke="#9ca3af"
            strokeDasharray="3 3"
            label={{ value: "9 AM", position: "top", fill: "#6b7280", fontSize: 10 }}
          />
          <ReferenceLine
            x={17}
            stroke="#9ca3af"
            strokeDasharray="3 3"
            label={{ value: "5 PM", position: "top", fill: "#6b7280", fontSize: 10 }}
          />

          <Tooltip content={<CustomTooltip />} />

          <Scatter
            data={chartData}
            fill="#3b82f6"
            shape="circle"
            r={6}
          />
        </ScatterChart>
      </ResponsiveContainer>

      <p className="text-xs text-gray-600 mt-2">
        Each point represents a message sent. The chart shows when messages are sent throughout the day.
      </p>
    </div>
  );
}
