export type Timestamp = Date;

export interface EmailEvent {
  timestamp: Timestamp;
}

export interface UserDayData {
  userId: string;
  events: EmailEvent[];
}

export interface GapStats {
  gapsMinutes: number[];
  meanGap: number | null;
  sdGap: number | null;
  cv: number | null;
  normalizedScore: number | null; // 0-1 scale for visualization
}

export type ScenarioType =
  | "three-tight-clusters"
  | "four-tight-clusters"
  | "five-tight-clusters"
  | "constant-checker"
  | "one-morning-burst"
  | "two-emails-only"
  | "random-chaos"
  | "high-volume-clusters";

export type GroupPattern = "all_batched" | "mixed" | "random";

// Clustering-based metrics

export interface Cluster {
  emails: EmailEvent[];
  startTime: Date;
  endTime: Date;
  size: number;
}

export interface ClusterStats {
  clusters: Cluster[];
  clusterCount: number;
  algorithm: "threshold" | "dbscan";

  // Metrics
  score: number; // 0-1, where 1-2 clusters = perfect (1.0)
  noiseEmailCount?: number; // For DBSCAN

  // Analysis
  meanIntraClusterGap: number | null;
  meanInterClusterGap: number | null;
  gapRatio: number | null; // inter / intra
}

export interface AllMetrics {
  cvGaps: GapStats;
  thresholdClustering: ClusterStats;
  dbscanClustering: ClusterStats;
}
