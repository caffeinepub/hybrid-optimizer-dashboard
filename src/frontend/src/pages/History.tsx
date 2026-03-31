import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { format } from "date-fns";
import { Clock, History as HistoryIcon, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useClearHistory, useListRuns } from "../hooks/useQueries";

export default function History() {
  const { data: runs, isLoading } = useListRuns();
  const clearHistory = useClearHistory();

  const handleClear = async () => {
    try {
      await clearHistory.mutateAsync();
      toast.success("History cleared.");
    } catch {
      toast.error("Failed to clear history.");
    }
  };

  return (
    <main className="flex-1 overflow-auto">
      <header className="sticky top-0 z-10 bg-background/80 backdrop-blur border-b border-border px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <HistoryIcon className="w-5 h-5 text-primary" />
          <div>
            <h1 className="text-2xl font-bold text-foreground">
              Simulation History
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Past saved optimization runs
            </p>
          </div>
        </div>
        <Button
          data-ocid="history.clear.delete_button"
          variant="destructive"
          size="sm"
          onClick={handleClear}
          disabled={clearHistory.isPending || isLoading || !runs?.length}
          className="gap-2"
        >
          <Trash2 className="w-4 h-4" />
          Clear All
        </Button>
      </header>

      <div className="p-6">
        <div
          data-ocid="history.runs.table"
          className="bg-card border border-border rounded-xl shadow-card overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">All Runs</h3>
            {!isLoading && (
              <Badge className="bg-muted text-muted-foreground border-border text-xs">
                {runs?.length ?? 0} runs
              </Badge>
            )}
          </div>

          {isLoading ? (
            <div data-ocid="history.loading_state" className="p-6 space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-10 w-full bg-muted" />
              ))}
            </div>
          ) : !runs?.length ? (
            <div
              data-ocid="history.empty_state"
              className="text-center py-16 text-muted-foreground"
            >
              <HistoryIcon className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="text-sm">No simulation runs saved yet.</p>
              <p className="text-xs mt-1">
                Go to Dashboard and run a simulation.
              </p>
            </div>
          ) : (
            <ScrollArea className="max-h-[600px]">
              <Table>
                <TableHeader>
                  <TableRow className="border-border hover:bg-transparent">
                    <TableHead className="text-xs text-muted-foreground">
                      Run ID
                    </TableHead>
                    <TableHead className="text-xs text-muted-foreground">
                      Timestamp
                    </TableHead>
                    <TableHead className="text-xs text-muted-foreground">
                      Total Epochs
                    </TableHead>
                    <TableHead className="text-xs text-muted-foreground">
                      Optimized
                    </TableHead>
                    <TableHead className="text-xs text-muted-foreground">
                      Best Fitness
                    </TableHead>
                    <TableHead className="text-xs text-muted-foreground">
                      Avg Anomaly
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {runs.map((run, idx) => {
                    const ts = Number(run.timestamp / BigInt(1_000_000));
                    const dateStr =
                      ts > 0 ? format(new Date(ts), "MMM d, yyyy HH:mm") : "—";
                    return (
                      <TableRow
                        key={String(run.runId)}
                        data-ocid={`history.runs.item.${idx + 1}`}
                        className="border-border text-xs hover:bg-muted/50"
                      >
                        <TableCell className="font-mono text-primary">
                          #{String(run.runId)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5 text-muted-foreground">
                            <Clock className="w-3 h-3" />
                            {dateStr}
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-foreground">
                          {String(run.totalEpochs)}
                        </TableCell>
                        <TableCell>
                          <Badge className="bg-accent/15 text-accent border-accent/30 text-[10px]">
                            {String(run.optimizedEpochs)} epochs
                          </Badge>
                        </TableCell>
                        <TableCell className="font-mono text-chart-3">
                          {run.bestFitness.toFixed(4)}
                        </TableCell>
                        <TableCell>
                          <Badge
                            className={`text-[10px] px-1.5 py-0 ${
                              run.avgAnomaly > 0.5
                                ? "bg-destructive/15 text-destructive border-destructive/30"
                                : "bg-chart-4/15 text-chart-4 border-chart-4/30"
                            }`}
                          >
                            {run.avgAnomaly.toFixed(4)}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </ScrollArea>
          )}
        </div>
      </div>
    </main>
  );
}
