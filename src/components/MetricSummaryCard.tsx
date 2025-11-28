import { GapStats } from "../logic/types";

interface MetricSummaryCardProps {
  stats: GapStats;
  emailCount: number;
}

export function MetricSummaryCard({ stats, emailCount }: MetricSummaryCardProps) {
  const { cv, normalizedScore, meanGap, sdGap } = stats;

  // Handle edge cases
  if (cv === null) {
    return (
      <div className="bg-gray-100 border border-gray-300 rounded-lg p-6">
        <h2 className="text-xl font-semibold mb-4">Gap CV Batching Score</h2>
        <div className="bg-yellow-50 border border-yellow-200 rounded p-4 text-yellow-800">
          <p className="font-medium">Not enough data</p>
          <p className="text-sm mt-1">
            Need at least 2 emails to calculate the metric. Currently have {emailCount} email(s).
          </p>
        </div>
      </div>
    );
  }

  // Determine color and interpretation based on CV value
  const getScoreColor = (score: number) => {
    if (score >= 1.5) return "text-green-700 bg-green-50 border-green-200";
    if (score >= 0.8) return "text-yellow-700 bg-yellow-50 border-yellow-200";
    return "text-red-700 bg-red-50 border-red-200";
  };

  const getInterpretation = (score: number) => {
    if (score >= 1.5) return "Good batching";
    if (score >= 0.8) return "Moderate batching";
    return "Poor batching (constant checking)";
  };

  return (
    <div className="bg-white border border-gray-300 rounded-lg p-6 shadow-sm">
      <h2 className="text-xl font-semibold mb-4">Gap CV Batching Score</h2>

      <div className="space-y-4">
        {/* Main CV Score */}
        <div className={`border rounded p-4 ${getScoreColor(cv)}`}>
          <div className="flex items-baseline justify-between">
            <span className="text-sm font-medium">Coefficient of Variation (CV)</span>
            <span className="text-3xl font-bold">{cv.toFixed(2)}</span>
          </div>
          <div className="mt-2">
            <span className="text-sm">{getInterpretation(cv)}</span>
          </div>
        </div>

        {/* Normalized Score (0-1 scale) */}
        <div>
          <div className="flex items-baseline justify-between mb-2">
            <span className="text-sm font-medium text-gray-600">Normalized Score (0-1)</span>
            <span className="text-lg font-semibold text-gray-800">
              {normalizedScore?.toFixed(2) ?? "N/A"}
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3">
            <div
              className="bg-blue-600 h-3 rounded-full transition-all"
              style={{ width: `${(normalizedScore ?? 0) * 100}%` }}
            />
          </div>
        </div>

        {/* Additional Stats */}
        <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-200">
          <div>
            <p className="text-sm text-gray-600">Mean Gap</p>
            <p className="text-lg font-semibold text-gray-800">
              {meanGap?.toFixed(1) ?? "N/A"} min
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Gap Std Dev</p>
            <p className="text-lg font-semibold text-gray-800">
              {sdGap?.toFixed(1) ?? "N/A"} min
            </p>
          </div>
        </div>

        {/* Interpretation Guide */}
        <div className="pt-4 border-t border-gray-200">
          <p className="text-xs text-gray-600">
            <strong>Interpretation:</strong> Higher CV = more batched (better). Lower CV = more uniform (worse).
            CV measures how variable the gaps between emails are.
          </p>
        </div>
      </div>
    </div>
  );
}
