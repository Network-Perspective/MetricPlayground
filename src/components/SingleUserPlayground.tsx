import { useState, useEffect } from "react";
import { ScenarioType, UserDayData, AllMetrics } from "../logic/types";
import {
  getScenario,
  getScenarioName,
  getScenarioDescription,
  addRandomBackgroundMessages,
} from "../logic/scenarios";
import { getRealUserData } from "../logic/realData";
import { computeAllMetrics } from "../logic/metric";
import { MetricComparisonCard } from "./MetricComparisonCard";
import { TimelineChart } from "./TimelineChart";
import { GapsTable } from "./GapsTable";
import { ClusterDetailsTable } from "./ClusterDetailsTable";

export function SingleUserPlayground() {
  const [selectedScenario, setSelectedScenario] =
    useState<ScenarioType>("three-tight-clusters");
  const [totalEmails, setTotalEmails] = useState(30);
  const [backgroundMessages, setBackgroundMessages] = useState(0); // Random background noise
  const [personId, setPersonId] = useState(1); // For real-data scenario
  const [selectedDate, setSelectedDate] = useState("2025-11-18"); // For real-data scenario
  const [threshold, setThreshold] = useState(15); // Minutes threshold for clustering
  const [idealClusters, setIdealClusters] = useState(3); // Ideal number of clusters
  const [userData, setUserData] = useState<UserDayData | null>(null);
  const [metrics, setMetrics] = useState<AllMetrics | null>(null);

  // Available dates for real data
  const availableDates = [
    "2025-11-14",
    "2025-11-17",
    "2025-11-18",
    "2025-11-19",
    "2025-11-20",
    "2025-11-21",
    "2025-11-22",
  ];

  // Available scenarios
  const scenarios: ScenarioType[] = [
    "three-tight-clusters",
    "four-tight-clusters",
    "five-tight-clusters",
    "constant-checker",
    "one-morning-burst",
    "two-emails-only",
    "random-chaos",
    "high-volume-clusters",
    "real-data",
  ];

  // Regenerate data when scenario, email count, background messages, person ID, date, threshold, or ideal clusters change
  useEffect(() => {
    const loadData = async () => {
      let newUserData: UserDayData;

      if (selectedScenario === "real-data") {
        // Load real data asynchronously
        try {
          const fullUserData = await getRealUserData(personId);

          // Filter events to only include the selected date
          const filteredEvents = fullUserData.events.filter(event => {
            const eventDate = event.timestamp.toISOString().split('T')[0];
            return eventDate === selectedDate;
          });

          newUserData = {
            userId: fullUserData.userId,
            events: filteredEvents
          };
        } catch (error) {
          console.error("Failed to load real data:", error);
          // Fallback to empty data
          newUserData = { userId: `person${personId}`, events: [] };
        }
      } else {
        // Generate synthetic scenario data
        newUserData = getScenario(selectedScenario, "User A", totalEmails);
      }

      // Add random background messages if requested (for synthetic data only)
      if (selectedScenario !== "real-data" && backgroundMessages > 0) {
        newUserData = addRandomBackgroundMessages(newUserData, backgroundMessages);
      }

      setUserData(newUserData);
      setMetrics(computeAllMetrics(newUserData, threshold, idealClusters));
    };

    loadData();
  }, [selectedScenario, totalEmails, backgroundMessages, personId, selectedDate, threshold, idealClusters]);

  const handleRecalculate = () => {
    if (userData) {
      setMetrics(computeAllMetrics(userData, threshold, idealClusters));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Single User Playground
        </h1>
        <p className="text-gray-600 mt-1">
          Explore how different message patterns affect the CV-of-gaps batching metric
        </p>
      </div>*/}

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

          {/* Total Messages Slider (for synthetic scenarios) or Person ID + Date Sliders (for real data) */}
          {selectedScenario === "real-data" ? (
            <>
              <div>
                <label
                  htmlFor="personId"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Person ID: person{personId}
                  {userData && ` (${userData.events.length} sent message${userData.events.length !== 1 ? 's' : ''})`}
                </label>
                <input
                  id="personId"
                  type="range"
                  min="1"
                  max="30"
                  value={personId}
                  onChange={(e) => setPersonId(parseInt(e.target.value))}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                />
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>person1</span>
                  <span>person30</span>
                </div>
              </div>

              <div>
                <label
                  htmlFor="selectedDate"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Date: {selectedDate}
                </label>
                <input
                  id="selectedDate"
                  type="range"
                  min="0"
                  max={availableDates.length - 1}
                  value={availableDates.indexOf(selectedDate)}
                  onChange={(e) => setSelectedDate(availableDates[parseInt(e.target.value)])}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                />
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>{availableDates[0]}</span>
                  <span>{availableDates[availableDates.length - 1]}</span>
                </div>
              </div>
            </>
          ) : (
            <div>
              <label
                htmlFor="totalEmails"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Total Messages: {totalEmails}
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
          )}
        </div>

        {/* Background Messages Slider (only for synthetic scenarios) */}
        {selectedScenario !== "real-data" && (
          <div className="mt-6">
            <label
              htmlFor="backgroundMessages"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Random Background Messages: {backgroundMessages}
            </label>
            <input
              id="backgroundMessages"
              type="range"
              min="0"
              max="50"
              value={backgroundMessages}
              onChange={(e) => setBackgroundMessages(parseInt(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>0</span>
              <span>50</span>
            </div>
            <p className="text-xs text-gray-600 mt-2">
              Add random messages throughout the day to simulate realistic noise and test metric robustness.
            </p>
          </div>
        )}

        {/* Clustering Configuration */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Clustering Threshold Slider */}
          <div>
            <label
              htmlFor="threshold"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Clustering Threshold: {threshold} minutes
            </label>
            <input
              id="threshold"
              type="range"
              min="5"
              max="60"
              step="5"
              value={threshold}
              onChange={(e) => setThreshold(parseInt(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>5 min</span>
              <span>60 min</span>
            </div>
            <p className="text-xs text-gray-600 mt-2">
              Messages separated by more than {threshold} minutes will be in separate clusters.
            </p>
          </div>

          {/* Ideal Clusters Slider */}
          <div>
            <label
              htmlFor="idealClusters"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Ideal Number of Clusters: {idealClusters}
            </label>
            <input
              id="idealClusters"
              type="range"
              min="1"
              max="5"
              step="1"
              value={idealClusters}
              onChange={(e) => setIdealClusters(parseInt(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>1</span>
              <span>2</span>
              <span>3</span>
              <span>4</span>
              <span>5</span>
            </div>
            <p className="text-xs text-gray-600 mt-2">
              Target number of message batches per day. Score: 100% at ideal, 85% at +1, 50% at +2, 20% at +3. Default: 3.
            </p>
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
      {userData && metrics && (
        <>
          {/* Timeline Chart */}
          {userData.events.length > 0 && (
            <TimelineChart events={userData.events} />
          )}

          {/* Metric Comparison */}
          <MetricComparisonCard metrics={metrics} emailCount={userData.events.length} />

          {/* Cluster Details Tables */}
          {metrics.thresholdClustering.clusterCount > 0 && (
            <ClusterDetailsTable clusterStats={metrics.thresholdClustering} />
          )}

          {metrics.dbscanClustering.clusterCount > 0 && (
            <ClusterDetailsTable clusterStats={metrics.dbscanClustering} />
          )}

          {/* Gaps Table */}
          {userData.events.length > 0 && (
            <GapsTable events={userData.events} stats={metrics.cvGaps} />
          )}
        </>
      )}
    </div>
  );
}
