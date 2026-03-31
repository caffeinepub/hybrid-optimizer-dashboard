// Ported from Python HybridOptimizer simulation logic

export interface SimulationParams {
  nServers: number;
  costPerServer: number;
  timeHrs: number;
  usageFactor: number;
}

export interface EpochResult {
  epoch: number;
  anomalyTotal: number;
  optimized: boolean;
  params?: SimulationParams;
  cost?: number;
  usageScore?: number;
  fitness?: number;
  improvementPct?: number;
}

function predictProbaMl(X: number[]): number {
  const x0 = X[0];
  const score = Math.min(1, Math.max(0, 0.3 + 0.4 * (x0 * x0 - 0.5)));
  return score;
}

function predictQml(X: number[]): number {
  const zScores = X.map((x) => (x - 0.5) * 4);
  const sumSq = zScores.reduce((acc, z) => acc + z * z, 0);
  const logits = Math.sin(sumSq) * 2.0;
  return 1 / (1 + Math.exp(-logits));
}

function alphaSchedule(epoch: number, totalEpochs: number): number {
  return 0.5 + 0.4 * Math.exp(-epoch / (totalEpochs / 4));
}

function combinedAnomalyScore(
  metrics: number[],
  epoch: number,
  totalEpochs: number,
): number {
  const anomalyMl = predictProbaMl(metrics);
  const anomalyQml = predictQml(metrics);
  const alpha = alphaSchedule(epoch, totalEpochs);
  return alpha * anomalyMl + (1 - alpha) * anomalyQml;
}

const BOUNDS = {
  nServers: [1, 10] as [number, number],
  costPerServer: [0.01, 0.1] as [number, number],
  timeHrs: [1, 24] as [number, number],
  usageFactor: [0.5, 2.0] as [number, number],
};

const LB = [
  BOUNDS.nServers[0],
  BOUNDS.costPerServer[0],
  BOUNDS.timeHrs[0],
  BOUNDS.usageFactor[0],
];
const UB = [
  BOUNDS.nServers[1],
  BOUNDS.costPerServer[1],
  BOUNDS.timeHrs[1],
  BOUNDS.usageFactor[1],
];

function clip(val: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, val));
}

function clipParams(p: number[]): number[] {
  return p.map((v, i) => clip(v, LB[i], UB[i]));
}

function computeFitness(params: number[], anomalyTotal: number): number {
  const [nServers, costPerServer, timeHrs, usageFactor] = params;
  const cost = nServers * costPerServer * timeHrs;
  const currentUsage = 50 * usageFactor;
  const usageScore = currentUsage / 100;
  return 0.6 * (cost / 1.0) + 0.3 * usageScore + 0.1 * anomalyTotal;
}

function randUniform(lo: number, hi: number): number {
  return lo + Math.random() * (hi - lo);
}

function randParticles(n: number): number[][] {
  return Array.from({ length: n }, () =>
    LB.map((lo, i) => randUniform(lo, UB[i])),
  );
}

function gwoUpdate(
  alphaPos: number[],
  betaPos: number[],
  deltaPos: number[],
  positions: number[][],
): number[][] {
  const a = 2 - 10 * (1 / 20);
  return positions.map((pos) => {
    const total = new Array(4).fill(0);
    for (const leader of [alphaPos, betaPos, deltaPos]) {
      const r1 = Math.random();
      const r2 = Math.random();
      const A = 2 * a * r1 - a;
      const C = 2 * r2;
      for (let d = 0; d < 4; d++) {
        const D = Math.abs(C * leader[d] - pos[d]);
        total[d] += leader[d] - A * D;
      }
    }
    return clipParams(total.map((v) => v / 3));
  });
}

function darwinianPso(
  eliteSolutions: number[][],
  anomalyTotal: number,
): { params: number[]; fitness: number } {
  let swarm = eliteSolutions.map((s) => [...s]);
  const w = 0.729;
  const c1 = 1.494;
  const c2 = 1.494;
  let pbest = swarm.map((s) => [...s]);
  let pbestFit = pbest.map((p) => computeFitness(p, anomalyTotal));
  let gbest = pbest[pbestFit.indexOf(Math.min(...pbestFit))];
  let velocities = swarm.map(() =>
    Array.from({ length: 4 }, () => randUniform(-0.1, 0.1)),
  );

  for (let gen = 0; gen < 15; gen++) {
    velocities = velocities.map((vel, i) =>
      vel.map((v, d) => {
        const r1 = Math.random();
        const r2 = Math.random();
        return (
          w * v +
          c1 * r1 * (pbest[i][d] - swarm[i][d]) +
          c2 * r2 * (gbest[d] - swarm[i][d])
        );
      }),
    );
    swarm = swarm.map((pos, i) =>
      clipParams(pos.map((v, d) => v + velocities[i][d])),
    );

    const fits = swarm.map((s) => computeFitness(s, anomalyTotal));
    const sorted = fits.map((f, i) => ({ f, i })).sort((a, b) => a.f - b.f);
    const eliteIdx = sorted
      .slice(0, Math.floor(swarm.length / 2))
      .map((x) => x.i);

    for (const idx of eliteIdx) {
      swarm[idx] = clipParams(
        swarm[idx].map((v) => v + (Math.random() - 0.5) * 0.04),
      );
    }

    fits.forEach((f, i) => {
      if (f < pbestFit[i]) {
        pbest[i] = [...swarm[i]];
        pbestFit[i] = f;
      }
    });
    gbest = pbest[pbestFit.indexOf(Math.min(...pbestFit))];
  }

  const bestIdx = pbestFit.indexOf(Math.min(...pbestFit));
  return { params: pbest[bestIdx], fitness: pbestFit[bestIdx] };
}

function optimizeOnce(anomalyTotal: number): {
  bestParams: number[];
  bestFitness: number;
  improvementPct: number;
} {
  let positions = randParticles(50);

  for (let iter = 0; iter < 20; iter++) {
    const fitnesses = positions.map((p) => computeFitness(p, anomalyTotal));
    const sortedIdx = fitnesses
      .map((f, i) => ({ f, i }))
      .sort((a, b) => a.f - b.f)
      .map((x) => x.i);
    const [alphaPos, betaPos, deltaPos] = sortedIdx
      .slice(0, 3)
      .map((i) => positions[i]);
    positions = gwoUpdate(
      alphaPos,
      betaPos,
      deltaPos,
      positions.map((p) => [...p]),
    );
  }

  const finalFits = positions.map((p) => computeFitness(p, anomalyTotal));
  const top5Idx = finalFits
    .map((f, i) => ({ f, i }))
    .sort((a, b) => a.f - b.f)
    .slice(0, 5)
    .map((x) => x.i);
  const top5 = top5Idx.map((i) => positions[i]);
  const top5Fitnesses = top5Idx.map((i) => finalFits[i]);

  const { params: bestParams, fitness: bestFitness } = darwinianPso(
    top5,
    anomalyTotal,
  );
  const minGwoFit = Math.min(...top5Fitnesses);
  const improvementPct = ((minGwoFit - bestFitness) / minGwoFit) * 100;

  return { bestParams, bestFitness, improvementPct };
}

function getLiveMetrics(): number[] {
  return [
    randUniform(0.3, 0.7),
    randUniform(20.0, 80.0),
    randUniform(40.0, 80.0),
    randUniform(0.5, 2.0),
  ];
}

export function runSimulationEpoch(
  epoch: number,
  totalEpochs: number,
): EpochResult {
  const metrics = getLiveMetrics();
  const anomalyTotal = combinedAnomalyScore(metrics, epoch, totalEpochs);

  if (anomalyTotal > 0.3) {
    const { bestParams, bestFitness, improvementPct } =
      optimizeOnce(anomalyTotal);
    const [nServers, costPerServer, timeHrs, usageFactor] = bestParams;
    const cost = nServers * costPerServer * timeHrs;
    const usageScore = (50 * usageFactor) / 100;

    return {
      epoch,
      anomalyTotal,
      optimized: true,
      params: { nServers, costPerServer, timeHrs, usageFactor },
      cost,
      usageScore,
      fitness: bestFitness,
      improvementPct,
    };
  }

  return { epoch, anomalyTotal, optimized: false };
}
