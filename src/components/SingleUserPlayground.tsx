import { useState, useEffect } from "react";
import { ScenarioType, UserDayData, GapStats } from "../logic/types";
import {
  getScenario,
  getScenarioName,
  getScenarioDescription,
} from "../logic/scenarios";
import { computeGapStats } from "../logic/metric";
import { MetricSummaryCard } from "./MetricSummaryCard";
import { TimelineChart } from "./TimelineChart";
import { GapsTable } from "./GapsTable";

export function SingleUserPlayground() {
  const [selectedScenario, setSelectedScenario] =
    useState<ScenarioType>("three-tight-clusters");
  const [totalEmails, setTotalEmails] = useState(30);
  const [userData, setUserData] = useState<UserDayData | null>(null);
  const [stats, setStats] = useState<GapStats | null>(null);

  // Available scenarios
  const scenarios: ScenarioType[] = [
    "three-tight-clusters",
    "constant-checker",
    "one-morning-burst",
    "two-emails-only",
    "random-chaos",
    "high-volume-clusters",
  ];

  // Regenerate data when scenario or email count changes
  useEffect(() => {
    const newUserData = getScenario(selectedScenario, "User A", totalEmails);
    setUserData(newUserData);
    setStats(computeGapStats(newUserData));
  }, [selectedScenario, totalEmails]);

  const handleRecalculate = () => {
    if (userData) {
      setStats(computeGapStats(userData));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Single User Playground
        </h1>
        <p className="text-gray-600 mt-1">
          Explore how different email patterns affect the CV-of-gaps batching metric
        </p>
      </div>

      {/* Controls Panel */}
      <div className="bg-white border border-gray-300 rounded-lg p-6 shadow-sm">
        <h2 className="text-lg font-semibold mb-4">Controls</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Scenario Selector */}
          <div>
            <label
              htmlFor="scenario"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Select Scenario
            </label>
            <select
              id="scenario"
              value={selectedScenario}
              onChange={(e) => setSelectedScenario(e.target.value as ScenarioType)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {scenarios.map((scenario) => (
                <option key={scenario} value={scenario}>
                  {getScenarioName(scenario)}
                </option>
              ))}
            </select>
          </div>

          {/* Total Emails Slider */}
          <div>
            <label
              htmlFor="totalEmails"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Total Emails: {totalEmails}
            </label>
            <input
              id="totalEmails"
              type="range"
              min="2"
              max="150"
              value={totalEmails}
              onChange={(e) => setTotalEmails(parseInt(e.target.value))}
              disabled={selectedScenario === "two-emails-only"}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>2</span>
              <span>150</span>
            </div>
          </div>
        </div>

        {/* Scenario Description */}
        <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded">
          <p className="text-sm text-blue-900">
            {getScenarioDescription(selectedScenario)}
          </p>
        </div>

        {/* Recalculate Button */}
        <div className="mt-4">
          <button
            onClick={handleRecalculate}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            Recalculate
          </button>
        </div>
      </div>

      {/* Display Panels */}
      {userData && stats && (
        <>
          {/* Metric Summary */}
          <MetricSummaryCard stats={stats} emailCount={userData.events.length} />

          {/* Timeline Chart */}
          {userData.events.length > 0 && (
            <TimelineChart events={userData.events} />
          )}

          {/* Gaps Table */}
          {userData.events.length > 0 && (
            <GapsTable events={userData.events} stats={stats} />
          )}
        </>
      )}
    </div>
  );
}
