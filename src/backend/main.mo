import Time "mo:core/Time";
import Array "mo:core/Array";
import Map "mo:core/Map";
import Runtime "mo:core/Runtime";
import Nat "mo:core/Nat";
import Order "mo:core/Order";
import Iter "mo:core/Iter";

actor {
  type EpochLog = {
    epochNumber : Nat;
    anomalyTotal : Nat;
    cost : Nat;
    usageScore : Float;
    anomalyScore : Float;
    fitness : Float;
    nServers : Nat;
    costPerServer : Nat;
    timeHrs : Float;
    usageFactor : Float;
    improvementPct : Float;
  };

  type SimulationRun = {
    runId : Nat;
    timestamp : Time.Time;
    totalEpochs : Nat;
    optimizedEpochs : Nat;
    bestFitness : Float;
    avgAnomaly : Float;
    epochLogs : [EpochLog];
  };

  let history = Map.empty<Nat, SimulationRun>();
  var nextRunId = 1;

  module SimulationRun {
    public func compare(run1 : SimulationRun, run2 : SimulationRun) : Order.Order {
      Nat.compare(run1.runId, run2.runId);
    };
  };

  func getNextId() : Nat {
    let id = nextRunId;
    nextRunId += 1;
    id;
  };

  func getRunInternal(runId : Nat) : SimulationRun {
    switch (history.get(runId)) {
      case (null) { Runtime.trap("Simulation run not found") };
      case (?run) { run };
    };
  };

  public shared ({ caller }) func saveRun(run : SimulationRun) : async Nat {
    let id = getNextId();
    let newRun : SimulationRun = {
      run with
      runId = id;
      timestamp = Time.now();
    };
    history.add(id, newRun);
    id;
  };

  public query ({ caller }) func listRuns() : async [SimulationRun] {
    history.values().toArray().sort().reverse();
  };

  public query ({ caller }) func getRun(runId : Nat) : async SimulationRun {
    getRunInternal(runId);
  };

  public shared ({ caller }) func clearHistory() : async () {
    history.clear();
    nextRunId := 1;
  };
};
