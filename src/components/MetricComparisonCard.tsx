import { AllMetrics } from "../logic/types";

interface MetricComparisonCardProps {
  metrics: AllMetrics;
  emailCount: number;
}

export function MetricComparisonCard({
  metrics,
  emailCount,
}: MetricComparisonCardProps) {
  const { cvGaps, thresholdClustering, dbscanClustering } = metrics;

  // Determine which metrics are valid (have data)
  const hasCVData = cvGaps.cv !== null;
  const hasThresholdData = thresholdClustering.clusterCount > 0;
  const hasDBSCANData = dbscanClustering.clusterCount > 0;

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

  // Find best metric
  const scores = [
    { name: "CV", score: cvGaps.normalizedScore },
    { name: "Threshold", score: thresholdClustering.score },
    { name: "DBSCAN", score: dbscanClustering.score },
  ];
  const bestScore = Math.max(...scores.map((s) => s.score ?? 0));

  return (
    <div className="bg-white border border-gray-300 rounded-lg p-6 shadow-sm">
      <h2 className="text-xl font-semibold mb-4">Metric Comparison</h2>

      {/* Not enough data warning */}
      {!hasCVData && (
        <div className="bg-yellow-50 border border-yellow-200 rounded p-4 text-yellow-800 mb-4">
          <p className="font-medium">Not enough data</p>
          <p className="text-sm mt-1">
            Need at least 2 messages to calculate metrics. Currently have {emailCount} message(s).
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* CV of Gaps */}
        <div className="border rounded-lg p-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">
            CV of Gaps
            {bestScore > 0 && cvGaps.normalizedScore === bestScore && (
              <span className="ml-2 text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded">
                Best
              </span>
            )}
          </h3>

          {hasCVData ? (
            <>
              <div className={`border rounded p-3 mb-3 ${getScoreColor(cvGaps.normalizedScore)}`}>
                <div className="text-2xl font-bold">{cvGaps.normalizedScore?.toFixed(0)}</div>
                <div className="text-xs mt-1">{getInterpretation(cvGaps.normalizedScore)}</div>
              </div>

              <div className="space-y-2 text-sm">
                <div>
                  <span className="text-gray-600">Raw CV:</span>
                  <span className="ml-2 font-semibold">
                    {cvGaps.cv?.toFixed(2)}
                  </span>
                </div>
                <div>
                  <span className="text-gray-600">Mean Gap:</span>
                  <span className="ml-2 font-semibold">
                    {cvGaps.meanGap?.toFixed(1)} min
                  </span>
                </div>
                <div>
                  <span className="text-gray-600">Std Dev:</span>
                  <span className="ml-2 font-semibold">
                    {cvGaps.sdGap?.toFixed(1)} min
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
            Threshold Clustering
            {bestScore > 0 && thresholdClustering.score === bestScore && (
              <span className="ml-2 text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded">
                Best
              </span>
            )}
          </h3>

          {hasThresholdData ? (
            <>
              <div
                className={`border rounded p-3 mb-3 ${getScoreColor(
                  thresholdClustering.score
                )}`}
              >
                <div className="text-2xl font-bold">
                  {thresholdClustering.score.toFixed(0)}
                </div>
                <div className="text-xs mt-1">
                  {getInterpretation(thresholdClustering.score)}
                </div>
              </div>

              <div className="space-y-2 text-sm">
                <div>
                  <span className="text-gray-600">Clusters:</span>
                  <span className="ml-2 font-semibold">
                    {thresholdClustering.clusterCount}
                  </span>
                </div>
                {thresholdClustering.gapRatio !== null && (
                  <div>
                    <span className="text-gray-600">Gap Ratio:</span>
                    <span className="ml-2 font-semibold">
                      {thresholdClustering.gapRatio.toFixed(1)}x
                    </span>
                  </div>
                )}
                {thresholdClustering.meanIntraClusterGap !== null && (
                  <div>
                    <span className="text-gray-600">Intra-gap:</span>
                    <span className="ml-2 font-semibold">
                      {thresholdClustering.meanIntraClusterGap.toFixed(1)} min
                    </span>
                  </div>
                )}
              </div>
            </>
          ) : (
            <p className="text-sm text-gray-500">No data</p>
          )}
        </div>

        {/* DBSCAN Clustering */}
        <div className="border rounded-lg p-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">
            DBSCAN Clustering
            {bestScore > 0 && dbscanClustering.score === bestScore && (
              <span className="ml-2 text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded">
                Best
              </span>
            )}
          </h3>

          {hasDBSCANData ? (
            <>
              <div
                className={`border rounded p-3 mb-3 ${getScoreColor(
                  dbscanClustering.score
                )}`}
              >
                <div className="text-2xl font-bold">
                  {dbscanClustering.score.toFixed(0)}
                </div>
                <div className="text-xs mt-1">
                  {getInterpretation(dbscanClustering.score)}
                </div>
              </div>

              <div className="space-y-2 text-sm">
                <div>
                  <span className="text-gray-600">Clusters:</span>
                  <span className="ml-2 font-semibold">
                    {dbscanClustering.clusterCount}
                  </span>
                </div>
                <div>
                  <span className="text-gray-600">Noise:</span>
                  <span className="ml-2 font-semibold">
                    {dbscanClustering.noiseEmailCount ?? 0}
                  </span>
                </div>
                {dbscanClustering.gapRatio !== null && (
                  <div>
                    <span className="text-gray-600">Gap Ratio:</span>
                    <span className="ml-2 font-semibold">
                      {dbscanClustering.gapRatio.toFixed(1)}x
                    </span>
                  </div>
                )}
              </div>
            </>
          ) : (
            <p className="text-sm text-gray-500">No data</p>
          )}
        </div>
      </div>

      {/* Interpretation Guide */}
      <div className="mt-6 pt-4 border-t border-gray-200">
        <p className="text-xs text-gray-600">
          <strong>Clustering Score:</strong> Based on cluster count vs ideal.
          {thresholdClustering.clusterCount > 0 && (
            <>
              {" "}Detected {thresholdClustering.clusterCount} cluster{thresholdClustering.clusterCount !== 1 ? "s" : ""}.
            </>
          )}
          {" "}100% at ideal, 85% at +1, 50% at +2, 20% at +3.
        </p>
        <p className="text-xs text-gray-600 mt-1">
          <strong>CV-of-gaps:</strong> Higher = more batched, lower = more uniform. Has known weaknesses fixed by clustering.
        </p>
      </div>
    </div>
  );
}
