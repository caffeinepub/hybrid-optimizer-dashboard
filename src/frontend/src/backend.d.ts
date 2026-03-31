import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface EpochLog {
    anomalyScore: number;
    costPerServer: bigint;
    cost: bigint;
    epochNumber: bigint;
    nServers: bigint;
    usageScore: number;
    improvementPct: number;
    fitness: number;
    usageFactor: number;
    anomalyTotal: bigint;
    timeHrs: number;
}
export type Time = bigint;
export interface SimulationRun {
    bestFitness: number;
    timestamp: Time;
    optimizedEpochs: bigint;
    avgAnomaly: number;
    totalEpochs: bigint;
    epochLogs: Array<EpochLog>;
    runId: bigint;
}
export interface backendInterface {
    clearHistory(): Promise<void>;
    getRun(runId: bigint): Promise<SimulationRun>;
    listRuns(): Promise<Array<SimulationRun>>;
    saveRun(run: SimulationRun): Promise<bigint>;
}
