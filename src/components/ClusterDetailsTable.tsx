import { ClusterStats } from "../logic/types";

interface ClusterDetailsTableProps {
  clusterStats: ClusterStats;
}

function formatTime(date: Date): string {
  const hours = date.getHours().toString().padStart(2, "0");
  const minutes = date.getMinutes().toString().padStart(2, "0");
  return `${hours}:${minutes}`;
}

function formatDuration(durationMs: number): string {
  const minutes = Math.floor(durationMs / (1000 * 60));
  if (minutes < 60) {
    return `${minutes}m`;
  }
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours}h ${mins}m`;
}

export function ClusterDetailsTable({ clusterStats }: ClusterDetailsTableProps) {
  const { clusters, algorithm, clusterCount, noiseEmailCount } = clusterStats;

  if (clusterCount === 0) {
    return (
      <div className="bg-white border border-gray-300 rounded-lg p-6 shadow-sm">
        <h2 className="text-xl font-semibold mb-4">
          Cluster Details ({algorithm.toUpperCase()})
        </h2>
        <p className="text-sm text-gray-500">No clusters detected</p>
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-300 rounded-lg p-6 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold">
          Cluster Details ({algorithm.toUpperCase()})
        </h2>
        <div className="text-sm text-gray-600">
          {clusterCount} cluster{clusterCount !== 1 ? "s" : ""}
          {algorithm === "dbscan" && noiseEmailCount !== undefined && noiseEmailCount > 0 && (
            <span className="ml-2 text-orange-600">
              ({noiseEmailCount} noise message{noiseEmailCount !== 1 ? "s" : ""})
            </span>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                Cluster
              </th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                Start Time
              </th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                End Time
              </th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                # Messages
              </th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                Duration
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {clusters.map((cluster, index) => {
              const duration =
                cluster.endTime.getTime() - cluster.startTime.getTime();

              return (
                <tr key={index} className="hover:bg-gray-50">
                  <td className="px-4 py-2 whitespace-nowrap font-medium text-gray-800">
                    #{index + 1}
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap font-mono text-gray-700">
                    {formatTime(cluster.startTime)}
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap font-mono text-gray-700">
                    {formatTime(cluster.endTime)}
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-gray-600">
                    {cluster.size}
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-gray-600">
                    {formatDuration(duration)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Summary */}
      <div className="mt-4 pt-4 border-t border-gray-200 grid grid-cols-3 gap-4 text-sm">
        <div>
          <p className="text-gray-600">Total Clusters</p>
          <p className="text-lg font-semibold text-gray-800">{clusterCount}</p>
        </div>
        {clusterStats.meanIntraClusterGap !== null && (
          <div>
            <p className="text-gray-600">Avg Intra-Cluster Gap</p>
            <p className="text-lg font-semibold text-gray-800">
              {clusterStats.meanIntraClusterGap.toFixed(1)} min
            </p>
          </div>
        )}
        {clusterStats.meanInterClusterGap !== null && (
          <div>
            <p className="text-gray-600">Avg Inter-Cluster Gap</p>
            <p className="text-lg font-semibold text-gray-800">
              {clusterStats.meanInterClusterGap.toFixed(1)} min
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
