import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SimulationRun } from "../backend.d";
import { useActor } from "./useActor";

export function useListRuns() {
  const { actor, isFetching } = useActor();
  return useQuery<SimulationRun[]>({
    queryKey: ["runs"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listRuns();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useSaveRun() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (run: SimulationRun) => {
      if (!actor) throw new Error("No actor");
      return actor.saveRun(run);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["runs"] });
    },
  });
}

export function useClearHistory() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("No actor");
      return actor.clearHistory();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["runs"] });
    },
  });
}
