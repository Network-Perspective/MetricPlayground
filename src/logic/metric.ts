import { UserDayData, GapStats } from "./types";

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
