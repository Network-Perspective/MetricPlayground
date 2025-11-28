import { useState } from "react";
import { GroupPattern, UserDayData } from "../logic/types";
import { generateGroupData } from "../logic/scenarios";
import { computeGroupStats } from "../logic/metric";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

export function GroupView() {
  const [nUsers, setNUsers] = useState(5);
  const [pattern, setPattern] = useState<GroupPattern>("mixed");
  const [groupData, setGroupData] = useState<UserDayData[] | null>(null);

  const handleGenerate = () => {
    const data = generateGroupData(nUsers, pattern);
    setGroupData(data);
  };

  const groupStats = groupData ? computeGroupStats(groupData) : null;

  // Prepare chart data
  const chartData = groupStats?.userStats.map((u) => ({
    userId: u.userId,
    cv: u.stats.cv ?? 0,
  })) ?? [];

  // Color bars based on CV value
  const getBarColor = (cv: number | null) => {
    if (cv === null) return "#9ca3af";
    if (cv >= 1.5) return "#10b981"; // green
    if (cv >= 0.8) return "#f59e0b"; // yellow
    return "#ef4444"; // red
  };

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
      {groupStats && (
        <>
          {/* Group-Level Statistics */}
          <div className="bg-white border border-gray-300 rounded-lg p-6 shadow-sm">
            <h2 className="text-lg font-semibold mb-4">Group Statistics</h2>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <p className="text-sm text-gray-600">Mean CV</p>
                <p className="text-2xl font-bold text-gray-800">
                  {groupStats.meanCV?.toFixed(2) ?? "N/A"}
                </p>
              </div>
              <div className="text-center">
                <p className="text-sm text-gray-600">Median CV</p>
                <p className="text-2xl font-bold text-gray-800">
                  {groupStats.medianCV?.toFixed(2) ?? "N/A"}
                </p>
              </div>
              <div className="text-center">
                <p className="text-sm text-gray-600">Min CV</p>
                <p className="text-2xl font-bold text-gray-800">
                  {groupStats.minCV?.toFixed(2) ?? "N/A"}
                </p>
              </div>
              <div className="text-center">
                <p className="text-sm text-gray-600">Max CV</p>
                <p className="text-2xl font-bold text-gray-800">
                  {groupStats.maxCV?.toFixed(2) ?? "N/A"}
                </p>
              </div>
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
                      Normalized (0-1)
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {groupStats.userStats.map((user) => (
                    <tr key={user.userId} className="hover:bg-gray-50">
                      <td className="px-4 py-2 whitespace-nowrap font-medium text-gray-800">
                        {user.userId}
                      </td>
                      <td className="px-4 py-2 whitespace-nowrap text-gray-600">
                        {user.emailCount}
                      </td>
                      <td className="px-4 py-2 whitespace-nowrap font-semibold text-gray-800">
                        {user.stats.cv?.toFixed(2) ?? "N/A"}
                      </td>
                      <td className="px-4 py-2 whitespace-nowrap text-gray-600">
                        {user.stats.normalizedScore?.toFixed(2) ?? "N/A"}
                      </td>
                      <td className="px-4 py-2 whitespace-nowrap">
                        {user.stats.cv !== null ? (
                          user.stats.cv >= 1.5 ? (
                            <span className="px-2 py-1 text-xs font-medium rounded bg-green-100 text-green-800">
                              Good
                            </span>
                          ) : user.stats.cv >= 0.8 ? (
                            <span className="px-2 py-1 text-xs font-medium rounded bg-yellow-100 text-yellow-800">
                              Moderate
                            </span>
                          ) : (
                            <span className="px-2 py-1 text-xs font-medium rounded bg-red-100 text-red-800">
                              Poor
                            </span>
                          )
                        ) : (
                          <span className="px-2 py-1 text-xs font-medium rounded bg-gray-100 text-gray-800">
                            N/A
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Distribution Chart */}
          <div className="bg-white border border-gray-300 rounded-lg p-6 shadow-sm">
            <h2 className="text-lg font-semibold mb-4">CV Score Distribution</h2>

            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis
                  dataKey="userId"
                  label={{ value: "User", position: "insideBottom", offset: -10 }}
                />
                <YAxis
                  label={{ value: "CV Score", angle: -90, position: "insideLeft" }}
                />
                <Tooltip
                  formatter={(value: number) => [value.toFixed(2), "CV"]}
                />
                <Bar dataKey="cv" radius={[8, 8, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={getBarColor(entry.cv)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
}
