import {
  UserDayData,
  GapStats,
  ClusterStats,
  Cluster,
  EmailEvent,
  AllMetrics,
} from "./types";

/**
 * Compute the CV of time gaps metric for a user's email sending pattern.
 *
 * This implements the client's proposed metric:
 * - Calculate time gaps between consecutive emails
 * - Compute CV (Coefficient of Variation) = SD / Mean
 * - Higher CV = more batched (good), Lower CV = more uniform (bad)
 */
export function computeGapStats(userDay: UserDayData): GapStats {
  // Sort events by timestamp
  const events = [...userDay.events].sort(
    (a, b) => a.timestamp.getTime() - b.timestamp.getTime()
  );

  // Handle edge cases: need at least 2 emails to compute gaps
  if (events.length < 2) {
    return {
      gapsMinutes: [],
      meanGap: null,
      sdGap: null,
      cv: null,
      normalizedScore: null,
    };
  }

  // Calculate gaps in minutes between consecutive emails
  const gapsMinutes: number[] = [];
  for (let i = 1; i < events.length; i++) {
    const diffMs =
      events[i].timestamp.getTime() - events[i - 1].timestamp.getTime();
    const diffMin = diffMs / (1000 * 60);
    gapsMinutes.push(diffMin);
  }

  // Calculate mean gap
  const meanGap =
    gapsMinutes.reduce((sum, g) => sum + g, 0) / gapsMinutes.length;

  // Calculate population standard deviation
  const variance =
    gapsMinutes.reduce((sum, g) => sum + Math.pow(g - meanGap, 2), 0) /
    gapsMinutes.length;
  const sdGap = Math.sqrt(variance);

  // Calculate CV (coefficient of variation)
  const cv = meanGap === 0 ? 0 : sdGap / meanGap;

  // Normalize score to 0-1 scale for visualization
  // Treat CV >= 3 as "max batched"
  const normalizedScore = Math.min(cv / 3, 1);

  return {
    gapsMinutes,
    meanGap,
    sdGap,
    cv,
    normalizedScore,
  };
}

/**
 * Calculate aggregate statistics for a group of users
 */
export function computeGroupStats(userDays: UserDayData[]): {
  userStats: Array<{ userId: string; stats: GapStats; emailCount: number }>;
  meanCV: number | null;
  medianCV: number | null;
  minCV: number | null;
  maxCV: number | null;
} {
  const userStats = userDays.map((userDay) => ({
    userId: userDay.userId,
    stats: computeGapStats(userDay),
    emailCount: userDay.events.length,
  }));

  // Extract valid CV values (exclude nulls)
  const cvValues = userStats
    .map((u) => u.stats.cv)
    .filter((cv): cv is number => cv !== null);

  if (cvValues.length === 0) {
    return {
      userStats,
      meanCV: null,
      medianCV: null,
      minCV: null,
      maxCV: null,
    };
  }

  // Calculate group-level statistics
  const meanCV = cvValues.reduce((sum, cv) => sum + cv, 0) / cvValues.length;

  const sortedCVs = [...cvValues].sort((a, b) => a - b);
  const medianCV =
    cvValues.length % 2 === 0
      ? (sortedCVs[cvValues.length / 2 - 1] + sortedCVs[cvValues.length / 2]) / 2
      : sortedCVs[Math.floor(cvValues.length / 2)];

  const minCV = Math.min(...cvValues);
  const maxCV = Math.max(...cvValues);

  return {
    userStats,
    meanCV,
    medianCV,
    minCV,
    maxCV,
  };
}

/**
 * Calculate cluster score based on ideal number of clusters
 * - At or below ideal: 100%
 * - 1 above ideal: 85%
 * - 2 above ideal: 50%
 * - 3 above ideal: 20%
 */
function calculateClusterScore(clusterCount: number, idealClusters: number): number {
  if (clusterCount <= idealClusters) {
    return 1.0;
  }

  const excess = clusterCount - idealClusters;

  // Specific scoring based on requirements
  if (excess === 1) return 0.85;
  if (excess === 2) return 0.50;
  if (excess === 3) return 0.20;

  // For more than 3 excess clusters, continue declining
  if (excess >= 4) {
    return Math.max(0.05, 0.20 * Math.pow(0.5, excess - 3));
  }

  return 0.0;
}

/**
 * Threshold-based clustering: emails separated by more than threshold are in separate clusters
 */
export function clusterByThreshold(
  events: EmailEvent[],
  thresholdMinutes: number = 15,
  idealClusters: number = 3
): ClusterStats {
  // Sort events by timestamp
  const sortedEvents = [...events].sort(
    (a, b) => a.timestamp.getTime() - b.timestamp.getTime()
  );

  if (sortedEvents.length === 0) {
    return {
      clusters: [],
      clusterCount: 0,
      algorithm: "threshold",
      score: 0,
      meanIntraClusterGap: null,
      meanInterClusterGap: null,
      gapRatio: null,
    };
  }

  // Build clusters
  const clusters: Cluster[] = [];
  let currentCluster: EmailEvent[] = [sortedEvents[0]];

  for (let i = 1; i < sortedEvents.length; i++) {
    const gapMinutes =
      (sortedEvents[i].timestamp.getTime() -
        sortedEvents[i - 1].timestamp.getTime()) /
      (1000 * 60);

    if (gapMinutes > thresholdMinutes) {
      // Start new cluster
      clusters.push({
        emails: currentCluster,
        startTime: currentCluster[0].timestamp,
        endTime: currentCluster[currentCluster.length - 1].timestamp,
        size: currentCluster.length,
      });
      currentCluster = [sortedEvents[i]];
    } else {
      // Add to current cluster
      currentCluster.push(sortedEvents[i]);
    }
  }

  // Don't forget the last cluster
  clusters.push({
    emails: currentCluster,
    startTime: currentCluster[0].timestamp,
    endTime: currentCluster[currentCluster.length - 1].timestamp,
    size: currentCluster.length,
  });

  // Calculate intra-cluster gaps (gaps within clusters)
  const intraClusterGaps: number[] = [];
  for (const cluster of clusters) {
    for (let i = 1; i < cluster.emails.length; i++) {
      const gap =
        (cluster.emails[i].timestamp.getTime() -
          cluster.emails[i - 1].timestamp.getTime()) /
        (1000 * 60);
      intraClusterGaps.push(gap);
    }
  }

  // Calculate inter-cluster gaps (gaps between clusters)
  const interClusterGaps: number[] = [];
  for (let i = 1; i < clusters.length; i++) {
    const gap =
      (clusters[i].startTime.getTime() - clusters[i - 1].endTime.getTime()) /
      (1000 * 60);
    interClusterGaps.push(gap);
  }

  const meanIntraClusterGap =
    intraClusterGaps.length > 0
      ? intraClusterGaps.reduce((sum, g) => sum + g, 0) / intraClusterGaps.length
      : null;

  const meanInterClusterGap =
    interClusterGaps.length > 0
      ? interClusterGaps.reduce((sum, g) => sum + g, 0) / interClusterGaps.length
      : null;

  const gapRatio =
    meanIntraClusterGap !== null &&
    meanInterClusterGap !== null &&
    meanIntraClusterGap > 0
      ? meanInterClusterGap / meanIntraClusterGap
      : null;

  // Calculate score using ideal cluster count
  const clusterCount = clusters.length;
  const score = calculateClusterScore(clusterCount, idealClusters);

  return {
    clusters,
    clusterCount,
    algorithm: "threshold",
    score,
    meanIntraClusterGap,
    meanInterClusterGap,
    gapRatio,
  };
}

/**
 * DBSCAN clustering for email timestamps
 */
export function clusterByDBSCAN(
  events: EmailEvent[],
  epsilon: number = 15, // minutes
  minPoints: number = 2,
  idealClusters: number = 3
): ClusterStats {
  // Sort events by timestamp
  const sortedEvents = [...events].sort(
    (a, b) => a.timestamp.getTime() - b.timestamp.getTime()
  );

  if (sortedEvents.length === 0) {
    return {
      clusters: [],
      clusterCount: 0,
      algorithm: "dbscan",
      score: 0,
      noiseEmailCount: 0,
      meanIntraClusterGap: null,
      meanInterClusterGap: null,
      gapRatio: null,
    };
  }

  // Convert to minutes from start for easier distance calculation
  const baseTime = sortedEvents[0].timestamp.getTime();
  const timePoints = sortedEvents.map(
    (e) => (e.timestamp.getTime() - baseTime) / (1000 * 60)
  );

  // DBSCAN implementation
  // Use undefined for unvisited, -1 for noise, >= 0 for cluster ID
  const labels: (number | undefined)[] = new Array(sortedEvents.length).fill(undefined);
  let clusterId = 0;

  const rangeQuery = (pointIndex: number): number[] => {
    const neighbors: number[] = [];
    for (let i = 0; i < timePoints.length; i++) {
      if (Math.abs(timePoints[i] - timePoints[pointIndex]) <= epsilon) {
        neighbors.push(i);
      }
    }
    return neighbors;
  };

  const expandCluster = (pointIndex: number, neighbors: number[], id: number) => {
    labels[pointIndex] = id;

    let i = 0;
    while (i < neighbors.length) {
      const neighborIndex = neighbors[i];

      if (labels[neighborIndex] === -1) {
        // Was noise, now border point of this cluster
        labels[neighborIndex] = id;
      }

      if (labels[neighborIndex] !== undefined) {
        // Already visited (either noise converted to border, or already in a cluster)
        i++;
        continue;
      }

      // Unvisited point - assign to cluster and potentially expand
      labels[neighborIndex] = id;
      const newNeighbors = rangeQuery(neighborIndex);

      if (newNeighbors.length >= minPoints) {
        // This is a core point, add its neighbors to expand
        neighbors.push(...newNeighbors.filter((n) => !neighbors.includes(n)));
      }

      i++;
    }
  };

  // Main DBSCAN loop
  for (let i = 0; i < sortedEvents.length; i++) {
    if (labels[i] !== undefined) continue; // Already visited

    const neighbors = rangeQuery(i);

    if (neighbors.length < minPoints) {
      labels[i] = -1; // Mark as noise
    } else {
      expandCluster(i, neighbors, clusterId);
      clusterId++;
    }
  }

  // Build clusters from labels
  const clusterMap: Map<number, EmailEvent[]> = new Map();
  let noiseCount = 0;

  for (let i = 0; i < sortedEvents.length; i++) {
    const label = labels[i];
    if (label === -1 || label === undefined) {
      noiseCount++;
    } else {
      if (!clusterMap.has(label)) {
        clusterMap.set(label, []);
      }
      clusterMap.get(label)!.push(sortedEvents[i]);
    }
  }

  // Convert map to Cluster array
  const clusters: Cluster[] = [];
  for (const clusterEmails of clusterMap.values()) {
    if (clusterEmails.length > 0) {
      clusters.push({
        emails: clusterEmails,
        startTime: clusterEmails[0].timestamp,
        endTime: clusterEmails[clusterEmails.length - 1].timestamp,
        size: clusterEmails.length,
      });
    }
  }

  // Calculate metrics (same as threshold-based)
  const intraClusterGaps: number[] = [];
  for (const cluster of clusters) {
    for (let i = 1; i < cluster.emails.length; i++) {
      const gap =
        (cluster.emails[i].timestamp.getTime() -
          cluster.emails[i - 1].timestamp.getTime()) /
        (1000 * 60);
      intraClusterGaps.push(gap);
    }
  }

  const interClusterGaps: number[] = [];
  const sortedClusters = clusters.sort(
    (a, b) => a.startTime.getTime() - b.startTime.getTime()
  );
  for (let i = 1; i < sortedClusters.length; i++) {
    const gap =
      (sortedClusters[i].startTime.getTime() -
        sortedClusters[i - 1].endTime.getTime()) /
      (1000 * 60);
    interClusterGaps.push(gap);
  }

  const meanIntraClusterGap =
    intraClusterGaps.length > 0
      ? intraClusterGaps.reduce((sum, g) => sum + g, 0) / intraClusterGaps.length
      : null;

  const meanInterClusterGap =
    interClusterGaps.length > 0
      ? interClusterGaps.reduce((sum, g) => sum + g, 0) / interClusterGaps.length
      : null;

  const gapRatio =
    meanIntraClusterGap !== null &&
    meanInterClusterGap !== null &&
    meanIntraClusterGap > 0
      ? meanInterClusterGap / meanIntraClusterGap
      : null;

  // Calculate score using ideal cluster count
  const clusterCount = clusters.length;
  let score = calculateClusterScore(clusterCount, idealClusters);

  // Slight penalty for noise emails
  if (noiseCount > 0 && sortedEvents.length > 0) {
    score *= 1 - 0.05 * (noiseCount / sortedEvents.length);
  }

  return {
    clusters: sortedClusters,
    clusterCount,
    algorithm: "dbscan",
    score,
    noiseEmailCount: noiseCount,
    meanIntraClusterGap,
    meanInterClusterGap,
    gapRatio,
  };
}

/**
 * Compute all metrics (CV-of-gaps, threshold clustering, DBSCAN) for a user
 */
export function computeAllMetrics(
  userDay: UserDayData,
  thresholdMinutes: number = 15,
  idealClusters: number = 3
): AllMetrics {
  return {
    cvGaps: computeGapStats(userDay),
    thresholdClustering: clusterByThreshold(userDay.events, thresholdMinutes, idealClusters),
    dbscanClustering: clusterByDBSCAN(userDay.events, thresholdMinutes, 2, idealClusters),
  };
}
