import { Badge } from "@/components/ui/badge";
import {
  Clock,
  DollarSign,
  Server,
  TrendingDown,
  Trophy,
  Zap,
} from "lucide-react";
import type { EpochResult } from "../lib/simulator";

interface OptimalSolutionPanelProps {
  best: EpochResult | null;
}

export default function OptimalSolutionPanel({
  best,
}: OptimalSolutionPanelProps) {
  if (!best || !best.params) {
    return (
      <div
        data-ocid="optimal.panel"
        className="bg-card border border-border rounded-xl p-6 shadow-card animate-fade-in"
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-lg bg-primary/15 flex items-center justify-center">
            <Trophy className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Optimal Solution</h3>
            <p className="text-xs text-muted-foreground">
              Best PSO result from GWO initialization
            </p>
          </div>
        </div>
        <div
          data-ocid="optimal.empty_state"
          className="text-center py-8 text-muted-foreground text-sm"
        >
          Run a simulation to see the optimal solution.
        </div>
      </div>
    );
  }

  const {
    params,
    cost,
    fitness,
    improvementPct,
    anomalyTotal,
    usageScore,
    epoch,
  } = best;

  const rows = [
    {
      icon: Server,
      label: "Servers (n)",
      value: params.nServers.toFixed(2),
      color: "text-primary",
    },
    {
      icon: DollarSign,
      label: "Cost/Server",
      value: `$${params.costPerServer.toFixed(4)}`,
      color: "text-accent",
    },
    {
      icon: Clock,
      label: "Time (hrs)",
      value: params.timeHrs.toFixed(2),
      color: "text-chart-4",
    },
    {
      icon: Zap,
      label: "Usage Factor",
      value: params.usageFactor.toFixed(3),
      color: "text-chart-3",
    },
    {
      icon: DollarSign,
      label: "Total Cost",
      value: cost?.toFixed(4) ?? "-",
      color: "text-chart-4",
    },
    {
      icon: TrendingDown,
      label: "Usage Score",
      value: usageScore?.toFixed(4) ?? "-",
      color: "text-chart-3",
    },
  ];

  return (
    <div
      data-ocid="optimal.panel"
      className="bg-card border border-primary/30 rounded-xl p-6 shadow-card animate-fade-in"
      style={{
        background:
          "linear-gradient(135deg, oklch(0.17 0.028 240) 0%, oklch(0.19 0.04 255) 100%)",
      }}
    >
      <div className="flex items-start justify-between flex-wrap gap-4 mb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
            <Trophy className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Optimal Solution</h3>
            <p className="text-xs text-muted-foreground">
              Best result from Epoch {epoch}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <Badge className="bg-chart-3/15 text-chart-3 border-chart-3/30 text-sm px-3 py-1">
            Fitness: {fitness?.toFixed(4)}
          </Badge>
          <Badge className="bg-chart-3/15 text-chart-3 border-chart-3/30 text-sm px-3 py-1">
            +{improvementPct?.toFixed(1)}% improvement
          </Badge>
          <Badge className="bg-destructive/15 text-destructive border-destructive/30 text-sm px-3 py-1">
            Anomaly: {anomalyTotal.toFixed(4)}
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {rows.map(({ icon: Icon, label, value, color }) => (
          <div
            key={label}
            className="bg-background/40 rounded-lg p-3 border border-border/50"
          >
            <div className="flex items-center gap-2 mb-1">
              <Icon className={`w-3.5 h-3.5 ${color}`} />
              <span className="text-xs text-muted-foreground">{label}</span>
            </div>
            <span className={`text-base font-bold font-mono ${color}`}>
              {value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
