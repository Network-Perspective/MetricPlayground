import { GapStats, EmailEvent } from "../logic/types";

interface GapsTableProps {
  events: EmailEvent[];
  stats: GapStats;
}

function formatTime(date: Date): string {
  const hours = date.getHours().toString().padStart(2, "0");
  const minutes = date.getMinutes().toString().padStart(2, "0");
  const seconds = date.getSeconds().toString().padStart(2, "0");
  return `${hours}:${minutes}:${seconds}`;
}

function formatMinutes(minutes: number): string {
  if (minutes < 1) {
    return `${(minutes * 60).toFixed(0)}s`;
  }
  if (minutes < 60) {
    return `${minutes.toFixed(1)}m`;
  }
  const hours = Math.floor(minutes / 60);
  const mins = Math.floor(minutes % 60);
  return `${hours}h ${mins}m`;
}

export function GapsTable({ events, stats }: GapsTableProps) {
  const { gapsMinutes, meanGap, sdGap, cv } = stats;

  // Sort events by timestamp
  const sortedEvents = [...events].sort(
    (a, b) => a.timestamp.getTime() - b.timestamp.getTime()
  );

  // Limit display to first 100 rows for performance
  const displayLimit = 100;
  const displayEvents = sortedEvents.slice(0, displayLimit);
  const hasMore = sortedEvents.length > displayLimit;

  return (
    <div className="bg-white border border-gray-300 rounded-lg p-6 shadow-sm">
      <h2 className="text-xl font-semibold mb-4">Message Timeline & Gaps</h2>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                #
              </th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                Time
              </th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                Gap from Previous
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {displayEvents.map((event, index) => (
              <tr key={index} className="hover:bg-gray-50">
                <td className="px-4 py-2 whitespace-nowrap text-gray-700">
                  {index + 1}
                </td>
                <td className="px-4 py-2 whitespace-nowrap font-mono text-gray-800">
                  {formatTime(event.timestamp)}
                </td>
                <td className="px-4 py-2 whitespace-nowrap text-gray-600">
                  {index === 0 ? (
                    <span className="text-gray-400 italic">—</span>
                  ) : (
                    <span className="font-medium">
                      {formatMinutes(gapsMinutes[index - 1])}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {hasMore && (
          <div className="mt-2 text-sm text-gray-500 italic text-center">
            Showing first {displayLimit} of {sortedEvents.length} messages
          </div>
        )}
      </div>

      {/* Summary Statistics Footer */}
      {cv !== null && (
        <div className="mt-6 pt-4 border-t border-gray-200">
          <div className="grid grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-gray-600">Mean Gap</p>
              <p className="text-lg font-semibold text-gray-800">
                {meanGap !== null ? formatMinutes(meanGap) : "N/A"}
              </p>
            </div>
            <div>
              <p className="text-gray-600">Std Deviation</p>
              <p className="text-lg font-semibold text-gray-800">
                {sdGap !== null ? formatMinutes(sdGap) : "N/A"}
              </p>
            </div>
            <div>
              <p className="text-gray-600">CV</p>
              <p className="text-lg font-semibold text-gray-800">
                {cv.toFixed(2)}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
