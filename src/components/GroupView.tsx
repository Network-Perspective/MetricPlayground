import { useState } from "react";
import { GroupPattern, UserDayData, AllMetrics } from "../logic/types";
import { generateGroupData } from "../logic/scenarios";
import { getAllRealUsersData } from "../logic/realData";
import { computeAllMetrics } from "../logic/metric";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

export function GroupView() {
  const [nUsers, setNUsers] = useState(5);
  const [pattern, setPattern] = useState<GroupPattern>("mixed");
  const [selectedDate, setSelectedDate] = useState("2025-11-18"); // For real-data pattern
  const [threshold, setThreshold] = useState(15); // Minutes threshold for clustering
  const [idealClusters, setIdealClusters] = useState(3); // Ideal number of clusters
  const [groupData, setGroupData] = useState<UserDayData[] | null>(null);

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

  const handleGenerate = async () => {
    let data: UserDayData[];

    if (pattern === "real-data") {
      // Load real data asynchronously
      try {
        const rawData = await getAllRealUsersData();

        // Filter by date for each user
        data = rawData.map(userDay => {
          // Filter events to only include the selected date
          const filteredEvents = userDay.events.filter(event => {
            const eventDate = event.timestamp.toISOString().split('T')[0];
            return eventDate === selectedDate;
          });

          return {
            userId: userDay.userId,
            events: filteredEvents
          };
        });
      } catch (error) {
        console.error("Failed to load real data:", error);
        data = [];
      }
    } else {
      // Generate synthetic data
      data = generateGroupData(nUsers, pattern);
    }

    setGroupData(data);
  };

  // Compute all metrics for each user
  const userMetrics: Array<{ userId: string; metrics: AllMetrics; emailCount: number }> =
    groupData?.map((userDay) => ({
      userId: userDay.userId,
      metrics: computeAllMetrics(userDay, threshold, idealClusters),
      emailCount: userDay.events.length,
    })) ?? [];

  // Calculate average metrics across all users
  const calculateAverageMetrics = () => {
    if (userMetrics.length === 0) return null;

    const validCVScores = userMetrics
      .map((u) => u.metrics.cvGaps.normalizedScore)
      .filter((s): s is number => s !== null);
    const validThresholdScores = userMetrics.map((u) => u.metrics.thresholdClustering.score);
    const validDBSCANScores = userMetrics.map((u) => u.metrics.dbscanClustering.score);

    const avgCV = validCVScores.length > 0
      ? validCVScores.reduce((a, b) => a + b, 0) / validCVScores.length
      : null;
    const avgThreshold = validThresholdScores.reduce((a, b) => a + b, 0) / validThresholdScores.length;
    const avgDBSCAN = validDBSCANScores.reduce((a, b) => a + b, 0) / validDBSCANScores.length;

    // Calculate averages for detailed metrics
    const avgCVRaw = userMetrics
      .map((u) => u.metrics.cvGaps.cv)
      .filter((cv): cv is number => cv !== null)
      .reduce((a, b) => a + b, 0) / userMetrics.filter((u) => u.metrics.cvGaps.cv !== null).length;

    const avgMeanGap = userMetrics
      .map((u) => u.metrics.cvGaps.meanGap)
      .filter((g): g is number => g !== null)
      .reduce((a, b) => a + b, 0) / userMetrics.filter((u) => u.metrics.cvGaps.meanGap !== null).length;

    const avgThresholdClusters = userMetrics
      .map((u) => u.metrics.thresholdClustering.clusterCount)
      .reduce((a, b) => a + b, 0) / userMetrics.length;

    const avgDBSCANClusters = userMetrics
      .map((u) => u.metrics.dbscanClustering.clusterCount)
      .reduce((a, b) => a + b, 0) / userMetrics.length;

    const avgDBSCANNoise = userMetrics
      .map((u) => u.metrics.dbscanClustering.noiseEmailCount ?? 0)
      .reduce((a, b) => a + b, 0) / userMetrics.length;

    return {
      cv: avgCV,
      threshold: avgThreshold,
      dbscan: avgDBSCAN,
      cvRaw: avgCVRaw,
      meanGap: avgMeanGap,
      thresholdClusters: avgThresholdClusters,
      dbscanClusters: avgDBSCANClusters,
      dbscanNoise: avgDBSCANNoise,
    };
  };

  const averageMetrics = calculateAverageMetrics();

  // Helper to get color based on score (0-100 scale)
  const getScoreColor = (score: number | null) => {
    if (score === null) return "text-gray-700 bg-gray-50 border-gray-200";
    if (score >= 85) return "text-green-700 bg-green-50 border-green-200";
    if (score >= 50) return "text-yellow-700 bg-yellow-50 border-yellow-200";
    return "text-red-700 bg-red-50 border-red-200";
  };

  // Helper to get interpretation (0-100 scale)
  const getInterpretation = (score: number | null) => {
    if (score === null) return "No data";
    if (score >= 85) return "Good batching";
    if (score >= 50) return "Moderate batching";
    return "Poor batching";
  };

  // Prepare chart data with all three metrics
  const chartData = userMetrics.map((u) => ({
    userId: u.userId,
    cv: u.metrics.cvGaps.normalizedScore ?? 0,
    threshold: u.metrics.thresholdClustering.score,
    dbscan: u.metrics.dbscanClustering.score,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Group View</h1>
        <p className="text-gray-600 mt-1">
          Simulate anonymized group data (min 3 people) to see aggregate patterns
        </p>
      </div>

      {/* Controls */}
      <div className="bg-white border border-gray-300 rounded-lg p-6 shadow-sm">
        <h2 className="text-lg font-semibold mb-4">Group Generation</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Number of Users */}
          <div>
            <label
              htmlFor="nUsers"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Number of Users: {pattern === "real-data" ? "30 (all)" : nUsers}
            </label>
            <input
              id="nUsers"
              type="range"
              min="3"
              max="10"
              value={nUsers}
              onChange={(e) => setNUsers(parseInt(e.target.value))}
              disabled={pattern === "real-data"}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>3</span>
              <span>10</span>
            </div>
            {pattern === "real-data" && (
              <p className="text-xs text-gray-600 mt-2">
                Real data includes all 30 users from the dataset
              </p>
            )}
          </div>

          {/* Pattern Mix */}
          <div>
            <label
              htmlFor="pattern"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Pattern Mix
            </label>
            <select
              id="pattern"
              value={pattern}
              onChange={(e) => setPattern(e.target.value as GroupPattern)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all_batched">All: 3 Tight Clusters</option>
              <option value="mixed">Half Batched / Half Constant</option>
              <option value="random">Random Mix</option>
              <option value="real-data">Real Data</option>
            </select>
          </div>
        </div>

        {/* Date Selector (only for real-data pattern) */}
        {pattern === "real-data" && (
          <div className="mt-6">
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
        )}

        {/* Clustering Configuration */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Clustering Threshold */}
          <div>
            <label
              htmlFor="groupThreshold"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Threshold: {threshold} minutes
            </label>
            <input
              id="groupThreshold"
              type="range"
              min="5"
              max="60"
              step="5"
              value={threshold}
              onChange={(e) => setThreshold(parseInt(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>5</span>
              <span>60</span>
            </div>
          </div>

          {/* Ideal Clusters */}
          <div>
            <label
              htmlFor="groupIdealClusters"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Ideal Clusters: {idealClusters}
            </label>
            <input
              id="groupIdealClusters"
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
          </div>
        </div>

        {/* Generate Button */}
        <div className="mt-4">
          <button
            onClick={handleGenerate}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            Generate Group
          </button>
        </div>
      </div>

      {/* Group Results */}
      {userMetrics.length > 0 && averageMetrics && (
        <>
          {/* Average Metrics Comparison */}
          <div className="bg-white border border-gray-300 rounded-lg p-6 shadow-sm">
            <h2 className="text-xl font-semibold mb-4">
              Average Group Metrics ({userMetrics.length} users)
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* CV of Gaps */}
              <div className="border rounded-lg p-4">
                <h3 className="text-sm font-semibold text-gray-700 mb-3">
                  CV of Gaps (Avg)
                </h3>

                {averageMetrics.cv !== null ? (
                  <>
                    <div className={`border rounded p-3 mb-3 ${getScoreColor(averageMetrics.cv)}`}>
                      <div className="text-2xl font-bold">{averageMetrics.cv.toFixed(0)}</div>
                      <div className="text-xs mt-1">{getInterpretation(averageMetrics.cv)}</div>
                    </div>

                    <div className="space-y-2 text-sm">
                      <div>
                        <span className="text-gray-600">Avg Raw CV:</span>
                        <span className="ml-2 font-semibold">
                          {averageMetrics.cvRaw.toFixed(2)}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-600">Avg Mean Gap:</span>
                        <span className="ml-2 font-semibold">
                          {averageMetrics.meanGap.toFixed(1)} min
                        </span>
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-gray-500">No data</p>
                )}
              </div>

              {/* Threshold Clustering */}
              <div className="border rounded-lg p-4">
                <h3 className="text-sm font-semibold text-gray-700 mb-3">
                  Threshold Clustering (Avg)
                </h3>

                <div className={`border rounded p-3 mb-3 ${getScoreColor(averageMetrics.threshold)}`}>
                  <div className="text-2xl font-bold">
                    {averageMetrics.threshold.toFixed(0)}
                  </div>
                  <div className="text-xs mt-1">
                    {getInterpretation(averageMetrics.threshold)}
                  </div>
                </div>

                <div className="space-y-2 text-sm">
                  <div>
                    <span className="text-gray-600">Avg Clusters:</span>
                    <span className="ml-2 font-semibold">
                      {averageMetrics.thresholdClusters.toFixed(1)}
                    </span>
                  </div>
                </div>
              </div>

              {/* DBSCAN Clustering */}
              <div className="border rounded-lg p-4">
                <h3 className="text-sm font-semibold text-gray-700 mb-3">
                  DBSCAN Clustering (Avg)
                </h3>

                <div className={`border rounded p-3 mb-3 ${getScoreColor(averageMetrics.dbscan)}`}>
                  <div className="text-2xl font-bold">
                    {averageMetrics.dbscan.toFixed(0)}
                  </div>
                  <div className="text-xs mt-1">
                    {getInterpretation(averageMetrics.dbscan)}
                  </div>
                </div>

                <div className="space-y-2 text-sm">
                  <div>
                    <span className="text-gray-600">Avg Clusters:</span>
                    <span className="ml-2 font-semibold">
                      {averageMetrics.dbscanClusters.toFixed(1)}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">Avg Noise:</span>
                    <span className="ml-2 font-semibold">
                      {averageMetrics.dbscanNoise.toFixed(1)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Interpretation Guide */}
            <div className="mt-6 pt-4 border-t border-gray-200">
              <p className="text-xs text-gray-600">
                <strong>Clustering Score:</strong> Based on cluster count vs ideal. 100% at ideal, 85% at +1, 50% at +2, 20% at +3.
              </p>
              <p className="text-xs text-gray-600 mt-1">
                <strong>CV-of-gaps:</strong> Higher = more batched, lower = more uniform. Has known weaknesses fixed by clustering.
              </p>
            </div>
          </div>

          {/* Individual User Table */}
          <div className="bg-white border border-gray-300 rounded-lg p-6 shadow-sm">
            <h2 className="text-lg font-semibold mb-4">Individual Users</h2>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      User ID
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      # Messages
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      CV Score
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      Threshold
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      DBSCAN
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {userMetrics.map((user) => (
                    <tr key={user.userId} className="hover:bg-gray-50">
                      <td className="px-4 py-2 whitespace-nowrap font-medium text-gray-800">
                        {user.userId}
                      </td>
                      <td className="px-4 py-2 whitespace-nowrap text-gray-600">
                        {user.emailCount}
                      </td>
                      <td className="px-4 py-2 whitespace-nowrap font-semibold text-gray-800">
                        {user.metrics.cvGaps.normalizedScore?.toFixed(0) ?? "N/A"}
                      </td>
                      <td className="px-4 py-2 whitespace-nowrap font-semibold text-gray-800">
                        {user.metrics.thresholdClustering.score.toFixed(0)}
                      </td>
                      <td className="px-4 py-2 whitespace-nowrap font-semibold text-gray-800">
                        {user.metrics.dbscanClustering.score.toFixed(0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Distribution Chart */}
          <div className="bg-white border border-gray-300 rounded-lg p-6 shadow-sm">
            <h2 className="text-lg font-semibold mb-4">Metric Score Distribution</h2>

            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis
                  dataKey="userId"
                  label={{ value: "User", position: "insideBottom", offset: -10 }}
                />
                <YAxis
                  domain={[0, 100]}
                  label={{ value: "Score (0-100)", angle: -90, position: "insideLeft" }}
                />
                <Tooltip />
                <Legend />
                <Bar dataKey="cv" name="CV (Normalized)" fill="#3b82f6" radius={[8, 8, 0, 0]} />
                <Bar dataKey="threshold" name="Threshold" fill="#10b981" radius={[8, 8, 0, 0]} />
                <Bar dataKey="dbscan" name="DBSCAN" fill="#f59e0b" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
}
