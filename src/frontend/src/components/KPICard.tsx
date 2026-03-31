import type { ReactNode } from "react";
import { Line, LineChart, ResponsiveContainer } from "recharts";

interface KPICardProps {
  title: string;
  value: string | number;
  icon: ReactNode;
  iconBg: string;
  sparkData?: number[];
  sparkColor?: string;
  subtitle?: string;
  ocid: string;
}

export default function KPICard({
  title,
  value,
  icon,
  iconBg,
  sparkData,
  sparkColor = "#3B82F6",
  subtitle,
  ocid,
}: KPICardProps) {
  const chartData = sparkData?.map((v, i) => ({ i, v })) ?? [];

  return (
    <div
      data-ocid={ocid}
      className="bg-card border border-border rounded-xl p-5 flex flex-col gap-3 shadow-card animate-fade-in"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
            {title}
          </p>
          <p className="text-2xl font-bold text-foreground">{value}</p>
          {subtitle && (
            <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
          )}
        </div>
        <div
          className={`w-10 h-10 rounded-lg flex items-center justify-center ${iconBg}`}
        >
          {icon}
        </div>
      </div>
      {sparkData && sparkData.length > 1 && (
        <div className="h-10">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <Line
                type="monotone"
                dataKey="v"
                stroke={sparkColor}
                strokeWidth={1.5}
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
