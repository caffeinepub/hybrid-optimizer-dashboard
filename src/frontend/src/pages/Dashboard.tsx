import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Activity, BarChart3, Cpu, Loader2, Play, Target } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import type { EpochLog, SimulationRun } from "../backend.d";
import KPICard from "../components/KPICard";
import OptimalSolutionPanel from "../components/OptimalSolutionPanel";
import { useSaveRun } from "../hooks/useQueries";
import { type EpochResult, runSimulationEpoch } from "../lib/simulator";

const GRID_COLOR = "#223240";
const AXIS_TICK_COLOR = "#9AA9B7";
const BLUE_LINE = "#3B82F6";
const TEAL_LINE = "#22C1C3";
const RED_LINE = "#EF4444";
const AMBER_LINE = "#F59E0B";
const PURPLE_LINE = "#A78BFA";
const GREEN_LINE = "#34D399";

export default function Dashboard() {
  const [totalEpochs, setTotalEpochs] = useState(50);
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentEpoch, setCurrentEpoch] = useState(0);
  const [results, setResults] = useState<EpochResult[]>([]);
  const abortRef = useRef(false);
  const saveRun = useSaveRun();

  const optimizedResults = results.filter((r) => r.optimized);
  const bestResult = optimizedResults.reduce<EpochResult | null>(
    (best, r) =>
      !best ||
      (r.fitness ?? Number.POSITIVE_INFINITY) <
        (best.fitness ?? Number.POSITIVE_INFINITY)
        ? r
        : best,
    null,
  );
  const avgAnomaly =
    results.length > 0
      ? results.reduce((s, r) => s + r.anomalyTotal, 0) / results.length
      : 0;

  const fitnessData = results.map((r) => ({
    epoch: r.epoch,
    fitness: r.optimized ? (r.fitness?.toFixed(4) ?? null) : null,
  }));

  const anomalyData = results.map((r) => ({
    epoch: r.epoch,
    anomaly: r.anomalyTotal.toFixed(4),
  }));

  const paramData = results.map((r) => ({
    epoch: r.epoch,
    nServers: r.optimized ? (r.params?.nServers?.toFixed(1) ?? null) : null,
    costPerServer: r.optimized
      ? (r.params?.costPerServer?.toFixed(2) ?? null)
      : null,
    timeHrs: r.optimized ? (r.params?.timeHrs?.toFixed(2) ?? null) : null,
    usageFactor: r.optimized
      ? (r.params?.usageFactor?.toFixed(3) ?? null)
      : null,
  }));

  const sparkFitness = optimizedResults.map((r) => r.fitness ?? 0);
  const sparkAnomaly = results.map((r) => r.anomalyTotal);

  const runSimulation = useCallback(async () => {
    abortRef.current = false;
    setIsRunning(true);
    setProgress(0);
    setCurrentEpoch(0);
    setResults([]);

    const allResults: EpochResult[] = [];

    const runEpoch = (epoch: number) => {
      if (abortRef.current) {
        setIsRunning(false);
        return;
      }

      const result = runSimulationEpoch(epoch, totalEpochs);
      allResults.push(result);
      setResults([...allResults]);
      setCurrentEpoch(epoch + 1);
      setProgress(Math.round(((epoch + 1) / totalEpochs) * 100));

      if (epoch + 1 < totalEpochs) {
        requestAnimationFrame(() => setTimeout(() => runEpoch(epoch + 1), 0));
      } else {
        setIsRunning(false);
        toast.success(
          `Simulation complete! ${allResults.filter((r) => r.optimized).length} epochs optimized.`,
        );

        const optimized = allResults.filter((r) => r.optimized);
        const best = optimized.reduce<EpochResult | null>(
          (b, r) =>
            !b ||
            (r.fitness ?? Number.POSITIVE_INFINITY) <
              (b.fitness ?? Number.POSITIVE_INFINITY)
              ? r
              : b,
          null,
        );
        const avg =
          allResults.reduce((s, r) => s + r.anomalyTotal, 0) /
          allResults.length;

        const epochLogs: EpochLog[] = optimized.map((r) => ({
          epochNumber: BigInt(r.epoch),
          anomalyScore: r.anomalyTotal,
          anomalyTotal: BigInt(Math.round(r.anomalyTotal * 10000)),
          costPerServer: BigInt(
            Math.round((r.params?.costPerServer ?? 0) * 10000),
          ),
          cost: BigInt(Math.round((r.cost ?? 0) * 10000)),
          nServers: BigInt(Math.round(r.params?.nServers ?? 0)),
          usageScore: r.usageScore ?? 0,
          improvementPct: r.improvementPct ?? 0,
          fitness: r.fitness ?? 0,
          usageFactor: r.params?.usageFactor ?? 0,
          timeHrs: r.params?.timeHrs ?? 0,
        }));

        const run: SimulationRun = {
          runId: BigInt(0),
          timestamp: BigInt(Date.now()) * BigInt(1_000_000),
          totalEpochs: BigInt(totalEpochs),
          optimizedEpochs: BigInt(optimized.length),
          bestFitness: best?.fitness ?? 0,
          avgAnomaly: avg,
          epochLogs,
        };

        saveRun.mutate(run);
      }
    };

    requestAnimationFrame(() => setTimeout(() => runEpoch(0), 0));
  }, [totalEpochs, saveRun]);

  return (
    <main className="flex-1 overflow-auto">
      {/* Top bar */}
      <header className="sticky top-0 z-10 bg-background/80 backdrop-blur border-b border-border px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            AI Optimizer Dashboard
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Grey Wolf + Darwinian PSO Hybrid
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <label
              htmlFor="epoch-count"
              className="text-xs text-muted-foreground whitespace-nowrap"
            >
              Epochs
            </label>
            <Input
              id="epoch-count"
              data-ocid="sim.epochs.input"
              type="number"
              min={5}
              max={500}
              value={totalEpochs}
              onChange={(e) =>
                setTotalEpochs(
                  Math.max(
                    5,
                    Math.min(500, Number.parseInt(e.target.value) || 50),
                  ),
                )
              }
              className="w-20 h-8 text-sm bg-muted border-border text-foreground"
              disabled={isRunning}
            />
          </div>
          <Button
            data-ocid="sim.run.primary_button"
            onClick={runSimulation}
            disabled={isRunning}
            className="bg-primary hover:bg-primary/90 text-primary-foreground h-8"
          >
            {isRunning ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Running...
              </>
            ) : (
              <>
                <Play className="w-4 h-4 mr-2" />
                Run Simulation
              </>
            )}
          </Button>
        </div>
      </header>

      <div className="p-6 space-y-6">
        {/* Progress */}
        {isRunning && (
          <div
            data-ocid="sim.loading_state"
            className="bg-card border border-border rounded-xl p-4 space-y-2"
          >
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">
                Running simulation...
              </span>
              <span className="text-foreground font-mono">
                Epoch {currentEpoch} / {totalEpochs}
              </span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        )}

        {/* KPI cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard
            ocid="kpi.total_epochs.card"
            title="Total Epochs"
            value={results.length}
            icon={<BarChart3 className="w-5 h-5 text-primary" />}
            iconBg="bg-primary/15"
            sparkData={
              results.length > 1 ? results.map((_, i) => i + 1) : undefined
            }
            sparkColor={BLUE_LINE}
          />
          <KPICard
            ocid="kpi.optimized_epochs.card"
            title="Optimized Epochs"
            value={optimizedResults.length}
            icon={<Cpu className="w-5 h-5 text-accent" />}
            iconBg="bg-accent/15"
            sparkData={optimizedResults.length > 1 ? sparkFitness : undefined}
            sparkColor={TEAL_LINE}
            subtitle={`${
              results.length > 0
                ? ((optimizedResults.length / results.length) * 100).toFixed(0)
                : 0
            }% of epochs`}
          />
          <KPICard
            ocid="kpi.best_fitness.card"
            title="Best Fitness"
            value={bestResult?.fitness?.toFixed(4) ?? "—"}
            icon={<Target className="w-5 h-5 text-chart-3" />}
            iconBg="bg-chart-3/15"
            sparkData={sparkFitness.length > 1 ? sparkFitness : undefined}
            sparkColor="#22C55E"
            subtitle={bestResult ? `Epoch ${bestResult.epoch}` : undefined}
          />
          <KPICard
            ocid="kpi.avg_anomaly.card"
            title="Avg Anomaly Score"
            value={results.length > 0 ? avgAnomaly.toFixed(4) : "—"}
            icon={<Activity className="w-5 h-5 text-destructive" />}
            iconBg="bg-destructive/15"
            sparkData={sparkAnomaly.length > 1 ? sparkAnomaly : undefined}
            sparkColor={RED_LINE}
          />
        </div>

        {/* Charts row - top two */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div
            data-ocid="fitness.chart"
            className="bg-card border border-border rounded-xl p-5 shadow-card"
          >
            <h3 className="text-sm font-semibold text-foreground mb-4">
              Fitness Convergence (GWO + D-PSO)
            </h3>
            {fitnessData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={fitnessData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={GRID_COLOR} />
                  <XAxis
                    dataKey="epoch"
                    tick={{ fill: AXIS_TICK_COLOR, fontSize: 11 }}
                  />
                  <YAxis tick={{ fill: AXIS_TICK_COLOR, fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      background: "#121E28",
                      border: "1px solid #223240",
                      borderRadius: 8,
                    }}
                    labelStyle={{ color: "#E6EEF6" }}
                    itemStyle={{ color: TEAL_LINE }}
                  />
                  <Legend
                    wrapperStyle={{ color: AXIS_TICK_COLOR, fontSize: 12 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="fitness"
                    stroke={TEAL_LINE}
                    strokeWidth={2}
                    dot={{ r: 2, strokeWidth: 0, fill: TEAL_LINE }}
                    connectNulls={false}
                    name="Fitness"
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[220px] flex items-center justify-center text-muted-foreground text-sm">
                No data yet. Run a simulation.
              </div>
            )}
          </div>

          <div
            data-ocid="anomaly.chart"
            className="bg-card border border-border rounded-xl p-5 shadow-card"
          >
            <h3 className="text-sm font-semibold text-foreground mb-4">
              Anomaly Score per Epoch
            </h3>
            {anomalyData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={anomalyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={GRID_COLOR} />
                  <XAxis
                    dataKey="epoch"
                    tick={{ fill: AXIS_TICK_COLOR, fontSize: 11 }}
                  />
                  <YAxis tick={{ fill: AXIS_TICK_COLOR, fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      background: "#121E28",
                      border: "1px solid #223240",
                      borderRadius: 8,
                    }}
                    labelStyle={{ color: "#E6EEF6" }}
                    itemStyle={{ color: RED_LINE }}
                  />
                  <Legend
                    wrapperStyle={{ color: AXIS_TICK_COLOR, fontSize: 12 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="anomaly"
                    stroke={RED_LINE}
                    strokeWidth={2}
                    dot={{ r: 2, strokeWidth: 0, fill: RED_LINE }}
                    connectNulls={false}
                    name="Anomaly Score"
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[220px] flex items-center justify-center text-muted-foreground text-sm">
                No data yet. Run a simulation.
              </div>
            )}
          </div>
        </div>

        {/* Parameter Evolution Chart - full width */}
        <div
          data-ocid="params.chart"
          className="bg-card border border-border rounded-xl p-5 shadow-card"
        >
          <h3 className="text-sm font-semibold text-foreground mb-4">
            Parameter Evolution (Optimized Epochs)
          </h3>
          {paramData.some((d) => d.nServers !== null) ? (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={paramData}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_COLOR} />
                <XAxis
                  dataKey="epoch"
                  tick={{ fill: AXIS_TICK_COLOR, fontSize: 11 }}
                />
                <YAxis tick={{ fill: AXIS_TICK_COLOR, fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    background: "#121E28",
                    border: "1px solid #223240",
                    borderRadius: 8,
                  }}
                  labelStyle={{ color: "#E6EEF6" }}
                />
                <Legend
                  wrapperStyle={{ color: AXIS_TICK_COLOR, fontSize: 12 }}
                />
                <Line
                  type="monotone"
                  dataKey="nServers"
                  stroke={BLUE_LINE}
                  strokeWidth={2}
                  dot={{ r: 2, strokeWidth: 0, fill: BLUE_LINE }}
                  connectNulls={false}
                  name="nServers"
                />
                <Line
                  type="monotone"
                  dataKey="costPerServer"
                  stroke={AMBER_LINE}
                  strokeWidth={2}
                  dot={{ r: 2, strokeWidth: 0, fill: AMBER_LINE }}
                  connectNulls={false}
                  name="costPerServer"
                />
                <Line
                  type="monotone"
                  dataKey="timeHrs"
                  stroke={PURPLE_LINE}
                  strokeWidth={2}
                  dot={{ r: 2, strokeWidth: 0, fill: PURPLE_LINE }}
                  connectNulls={false}
                  name="timeHrs"
                />
                <Line
                  type="monotone"
                  dataKey="usageFactor"
                  stroke={GREEN_LINE}
                  strokeWidth={2}
                  dot={{ r: 2, strokeWidth: 0, fill: GREEN_LINE }}
                  connectNulls={false}
                  name="usageFactor"
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[260px] flex items-center justify-center text-muted-foreground text-sm">
              No data yet. Run a simulation.
            </div>
          )}
        </div>

        {/* Optimal Solution Panel */}
        <OptimalSolutionPanel best={bestResult} />

        {/* Bottom row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div
            data-ocid="history.table"
            className="lg:col-span-2 bg-card border border-border rounded-xl shadow-card overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-border">
              <h3 className="text-sm font-semibold text-foreground">
                Epoch History Logs
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                {results.length} total epochs
              </p>
            </div>
            <ScrollArea className="h-80">
              <Table>
                <TableHeader>
                  <TableRow className="border-border hover:bg-transparent">
                    <TableHead className="text-xs text-muted-foreground">
                      Epoch
                    </TableHead>
                    <TableHead className="text-xs text-muted-foreground">
                      Status
                    </TableHead>
                    <TableHead className="text-xs text-muted-foreground">
                      Anomaly
                    </TableHead>
                    <TableHead className="text-xs text-muted-foreground">
                      Cost
                    </TableHead>
                    <TableHead className="text-xs text-muted-foreground">
                      Fitness
                    </TableHead>
                    <TableHead className="text-xs text-muted-foreground">
                      Servers
                    </TableHead>
                    <TableHead className="text-xs text-muted-foreground">
                      Improve %
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {results.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={7}
                        className="text-center text-muted-foreground text-sm py-8"
                      >
                        <span data-ocid="history.empty_state">
                          No epochs run yet.
                        </span>
                      </TableCell>
                    </TableRow>
                  ) : (
                    results.map((r, idx) => (
                      <TableRow
                        key={r.epoch}
                        data-ocid={`history.item.${idx + 1}`}
                        className="border-border text-xs hover:bg-muted/50"
                      >
                        <TableCell className="font-mono text-foreground">
                          {r.epoch}
                        </TableCell>
                        <TableCell>
                          {r.optimized ? (
                            <Badge className="text-[10px] px-1.5 py-0 bg-teal-500/15 text-teal-400 border-teal-500/30">
                              Optimized
                            </Badge>
                          ) : (
                            <Badge className="text-[10px] px-1.5 py-0 bg-muted text-muted-foreground border-border">
                              Skipped
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge
                            className={`text-[10px] px-1.5 py-0 ${
                              r.anomalyTotal > 0.6
                                ? "bg-destructive/15 text-destructive border-destructive/30"
                                : "bg-chart-4/15 text-chart-4 border-chart-4/30"
                            }`}
                          >
                            {r.anomalyTotal.toFixed(4)}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-mono text-muted-foreground">
                          {r.cost?.toFixed(4) ?? "—"}
                        </TableCell>
                        <TableCell className="font-mono text-accent">
                          {r.fitness?.toFixed(4) ?? "—"}
                        </TableCell>
                        <TableCell className="font-mono text-foreground">
                          {r.params?.nServers.toFixed(1) ?? "—"}
                        </TableCell>
                        <TableCell>
                          {r.optimized ? (
                            <span className="text-chart-3 font-mono">
                              {(r.improvementPct ?? 0) > 0 ? "+" : ""}
                              {r.improvementPct?.toFixed(1)}%
                            </span>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </ScrollArea>
          </div>

          <div
            data-ocid="params.panel"
            className="bg-card border border-border rounded-xl shadow-card"
          >
            <div className="px-5 py-4 border-b border-border">
              <h3 className="text-sm font-semibold text-foreground">
                Optimization Parameters
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                GWO + D-PSO config
              </p>
            </div>
            <div className="p-5 space-y-4">
              {[
                {
                  label: "GWO Iterations",
                  value: "20",
                  note: "per optimization run",
                },
                { label: "Swarm Size", value: "50", note: "particles" },
                {
                  label: "PSO Generations",
                  value: "15",
                  note: "Darwinian stages",
                },
                {
                  label: "Elite Candidates",
                  value: "5",
                  note: "Top GWO solutions",
                },
                { label: "w (inertia)", value: "0.729", note: "PSO weight" },
                { label: "c1 / c2", value: "1.494", note: "cognitive/social" },
                {
                  label: "Fitness Weights",
                  value: "0.6 / 0.3 / 0.1",
                  note: "cost/usage/anomaly",
                },
                {
                  label: "Anomaly Threshold",
                  value: "0.3",
                  note: "triggers optimization",
                },
              ].map(({ label, value, note }) => (
                <div
                  key={label}
                  className="flex items-start justify-between gap-2"
                >
                  <div>
                    <p className="text-xs font-medium text-foreground">
                      {label}
                    </p>
                    <p className="text-[10px] text-muted-foreground">{note}</p>
                  </div>
                  <span className="text-xs font-mono text-accent shrink-0">
                    {value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
