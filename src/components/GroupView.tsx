import { useState } from "react";
import { GroupPattern, UserDayData, AllMetrics } from "../logic/types";
import { generateGroupData } from "../logic/scenarios";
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
  const [threshold, setThreshold] = useState(15); // Minutes threshold for clustering
  const [idealClusters, setIdealClusters] = useState(2); // Ideal number of clusters
  const [groupData, setGroupData] = useState<UserDayData[] | null>(null);

  const handleGenerate = () => {
    const data = generateGroupData(nUsers, pattern);
    setGroupData(data);
  };

  // Compute all metrics for each user
  const userMetrics: Array<{ userId: string; metrics: AllMetrics; emailCount: number }> =
    groupData?.map((userDay) => ({
      userId: userDay.userId,
      metrics: computeAllMetrics(userDay, threshold, idealClusters),
      emailCount: userDay.events.length,
    })) ?? [];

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
              Number of Users: {nUsers}
            </label>
            <input
              id="nUsers"
              type="range"
              min="3"
              max="10"
              value={nUsers}
              onChange={(e) => setNUsers(parseInt(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>3</span>
              <span>10</span>
            </div>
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
            </select>
          </div>
        </div>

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
      {userMetrics.length > 0 && (
        <>
          {/* Group-Level Statistics */}
          <div className="bg-white border border-gray-300 rounded-lg p-6 shadow-sm">
            <h2 className="text-lg font-semibold mb-4">Group Statistics</h2>

            <div className="text-sm text-gray-600 mb-4">
              Showing aggregate stats for {userMetrics.length} users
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
                      # Emails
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
                        {user.metrics.cvGaps.normalizedScore?.toFixed(2) ?? "N/A"}
                      </td>
                      <td className="px-4 py-2 whitespace-nowrap font-semibold text-gray-800">
                        {user.metrics.thresholdClustering.score.toFixed(2)}
                      </td>
                      <td className="px-4 py-2 whitespace-nowrap font-semibold text-gray-800">
                        {user.metrics.dbscanClustering.score.toFixed(2)}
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
                  domain={[0, 1]}
                  label={{ value: "Score (0-1)", angle: -90, position: "insideLeft" }}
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
