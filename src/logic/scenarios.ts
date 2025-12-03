import { UserDayData, GroupPattern, ScenarioType } from "./types";

/**
 * Helper function to create a date with specific time offset from base
 */
function minutesToDate(base: Date, minutesFromBase: number): Date {
  return new Date(base.getTime() + minutesFromBase * 60 * 1000);
}

/**
 * Get a base date for today at 6:00 AM
 */
function getBaseDate(): Date {
  const base = new Date();
  base.setHours(6, 0, 0, 0);
  return base;
}

/**
 * Add random background messages to existing user data
 * Spreads messages randomly across the work day (6 AM to 8 PM = 840 minutes)
 */
export function addRandomBackgroundMessages(
  userData: UserDayData,
  numBackgroundMessages: number
): UserDayData {
  if (numBackgroundMessages === 0) {
    return userData;
  }

  const base = getBaseDate();
  const backgroundEvents = [];

  // Generate random messages between 0 and 840 minutes (6 AM to 8 PM)
  for (let i = 0; i < numBackgroundMessages; i++) {
    const randomOffset = Math.random() * 840; // 14 hours = 840 minutes
    backgroundEvents.push({ timestamp: minutesToDate(base, randomOffset) });
  }

  // Combine and sort all events by timestamp
  const allEvents = [...userData.events, ...backgroundEvents].sort(
    (a, b) => a.timestamp.getTime() - b.timestamp.getTime()
  );

  return {
    userId: userData.userId,
    events: allEvents,
  };
}

/**
 * Three tight clusters - the "ideal" batching pattern
 * Demonstrates what the client considers good behavior
 * Cluster times: 7:00, 11:00, 15:00
 */
export function scenarioThreeTightClusters(
  userId: string,
  totalMessages = 30
): UserDayData {
  const perCluster = Math.max(1, Math.floor(totalMessages / 3));
  const base = getBaseDate();

  // Cluster centers in minutes from 6:00 AM
  // 7:00 = 60min, 11:00 = 300min, 15:00 = 540min
  const centers = [60, 300, 540];

  const events = [];
  for (let c = 0; c < centers.length; c++) {
    for (let i = 0; i < perCluster; i++) {
      // Tight spacing: 1-2 minutes between messages within cluster
      const offset = centers[c] + i * 1.5;
      events.push({ timestamp: minutesToDate(base, offset) });
    }
  }

  return { userId, events };
}

/**
 * Four tight clusters - moderate batching pattern
 * Cluster times: 7:00, 10:00, 13:00, 16:00
 */
export function scenarioFourTightClusters(
  userId: string,
  totalMessages = 40
): UserDayData {
  const perCluster = Math.max(1, Math.floor(totalMessages / 4));
  const base = getBaseDate();

  // Cluster centers in minutes from 6:00 AM
  // 7:00 = 60min, 10:00 = 240min, 13:00 = 420min, 16:00 = 600min
  const centers = [60, 240, 420, 600];

  const events = [];
  for (let c = 0; c < centers.length; c++) {
    for (let i = 0; i < perCluster; i++) {
      // Tight spacing: 1-2 minutes between messages within cluster
      const offset = centers[c] + i * 1.5;
      events.push({ timestamp: minutesToDate(base, offset) });
    }
  }

  return { userId, events };
}

/**
 * Five tight clusters - more frequent batching
 * Cluster times: 7:00, 9:30, 12:00, 14:30, 17:00
 */
export function scenarioFiveTightClusters(
  userId: string,
  totalMessages = 50
): UserDayData {
  const perCluster = Math.max(1, Math.floor(totalMessages / 5));
  const base = getBaseDate();

  // Cluster centers in minutes from 6:00 AM
  // 7:00 = 60min, 9:30 = 210min, 12:00 = 360min, 14:30 = 510min, 17:00 = 660min
  const centers = [60, 210, 360, 510, 660];

  const events = [];
  for (let c = 0; c < centers.length; c++) {
    for (let i = 0; i < perCluster; i++) {
      // Tight spacing: 1-2 minutes between messages within cluster
      const offset = centers[c] + i * 1.5;
      events.push({ timestamp: minutesToDate(base, offset) });
    }
  }

  return { userId, events };
}

/**
 * Constant checker - messages spread evenly throughout the day
 * Should produce low CV (bad score)
 * This represents the behavior we want to discourage
 */
export function scenarioConstantChecker(
  userId: string,
  totalMessages = 30
): UserDayData {
  const base = getBaseDate();
  const events = [];

  // Spread messages from 9:00 AM (180 min) to 5:00 PM (660 min)
  const startMin = 180;
  const endMin = 660;
  const interval = (endMin - startMin) / (totalMessages - 1);

  for (let i = 0; i < totalMessages; i++) {
    const offset = startMin + i * interval;
    events.push({ timestamp: minutesToDate(base, offset) });
  }

  return { userId, events };
}

/**
 * One morning burst - all messages in one tight cluster, then silence
 * DEMONSTRATES METRIC WEAKNESS: Will score as CV=0 (looks bad) even though
 * this is excellent batching behavior
 */
export function scenarioOneMorningBurst(
  userId: string,
  totalMessages = 20
): UserDayData {
  const base = getBaseDate();
  const events = [];

  // All messages from 9:00-9:45 AM with even spacing
  const startMin = 180; // 9:00 AM
  const durationMin = 45;
  const interval = durationMin / (totalMessages - 1);

  for (let i = 0; i < totalMessages; i++) {
    const offset = startMin + i * interval;
    events.push({ timestamp: minutesToDate(base, offset) });
  }

  return { userId, events };
}

/**
 * Only two messages sent, hours apart
 * DEMONSTRATES METRIC WEAKNESS: Single gap means SD=0, so CV=0
 * This is actually great batching but scores as worst possible
 */
export function scenarioTwoEmailsOnly(userId: string): UserDayData {
  const base = getBaseDate();
  const events = [];

  // One message at 9:00 AM, another at 4:00 PM
  events.push({ timestamp: minutesToDate(base, 180) }); // 9:00 AM
  events.push({ timestamp: minutesToDate(base, 600) }); // 4:00 PM

  return { userId, events };
}

/**
 * Random chaos - messages at random times throughout the day
 * Some clusters might form by chance
 */
export function scenarioRandomChaos(
  userId: string,
  totalMessages = 30
): UserDayData {
  const base = getBaseDate();
  const events = [];

  // Random times between 8:00 AM and 6:00 PM
  const startMin = 120; // 8:00 AM
  const endMin = 720; // 6:00 PM

  const times: number[] = [];
  for (let i = 0; i < totalMessages; i++) {
    const randomMin = startMin + Math.random() * (endMin - startMin);
    times.push(randomMin);
  }

  // Sort to ensure chronological order
  times.sort((a, b) => a - b);

  for (const time of times) {
    events.push({ timestamp: minutesToDate(base, time) });
  }

  return { userId, events };
}

/**
 * High volume in clusters - same 3 clusters as "ideal" but 10x more messages
 * DEMONSTRATES METRIC WEAKNESS: More messages in same pattern produces
 * different CV score, violating volume independence requirement
 */
export function scenarioHighVolumeClusters(
  userId: string,
  totalMessages = 90
): UserDayData {
  const perCluster = Math.max(1, Math.floor(totalMessages / 3));
  const base = getBaseDate();

  const centers = [60, 300, 540];

  const events = [];
  for (let c = 0; c < centers.length; c++) {
    for (let i = 0; i < perCluster; i++) {
      // Very tight spacing: 1 minute between messages
      const offset = centers[c] + i;
      events.push({ timestamp: minutesToDate(base, offset) });
    }
  }

  return { userId, events };
}

/**
 * Get scenario by type
 * Note: For 'real-data' scenario, use getRealUserData() directly from realData.ts
 */
export function getScenario(
  scenarioType: ScenarioType,
  userId: string,
  totalMessages?: number
): UserDayData {
  switch (scenarioType) {
    case "three-tight-clusters":
      return scenarioThreeTightClusters(userId, totalMessages);
    case "four-tight-clusters":
      return scenarioFourTightClusters(userId, totalMessages);
    case "five-tight-clusters":
      return scenarioFiveTightClusters(userId, totalMessages);
    case "constant-checker":
      return scenarioConstantChecker(userId, totalMessages);
    case "one-morning-burst":
      return scenarioOneMorningBurst(userId, totalMessages);
    case "two-emails-only":
      return scenarioTwoEmailsOnly(userId);
    case "random-chaos":
      return scenarioRandomChaos(userId, totalMessages);
    case "high-volume-clusters":
      return scenarioHighVolumeClusters(userId, totalMessages);
    case "real-data":
      // Real data should be loaded directly using getRealUserData()
      // Return empty data as placeholder
      return { userId: "real-data", events: [] };
    default:
      return scenarioThreeTightClusters(userId, totalMessages);
  }
}

/**
 * Generate group data with multiple users following different patterns
 * Note: For 'real-data' pattern, use getAllRealUsersData() directly from realData.ts
 */
export function generateGroupData(
  nUsers: number,
  pattern: GroupPattern
): UserDayData[] {
  const users: UserDayData[] = [];

  switch (pattern) {
    case "all_batched":
      // All users use three tight clusters
      for (let i = 0; i < nUsers; i++) {
        users.push(
          scenarioThreeTightClusters(`User ${String.fromCharCode(65 + i)}`, 30)
        );
      }
      break;

    case "mixed":
      // Half batched, half constant checkers
      for (let i = 0; i < nUsers; i++) {
        if (i < Math.floor(nUsers / 2)) {
          users.push(
            scenarioThreeTightClusters(`User ${String.fromCharCode(65 + i)}`, 30)
          );
        } else {
          users.push(
            scenarioConstantChecker(`User ${String.fromCharCode(65 + i)}`, 30)
          );
        }
      }
      break;

    case "random":
      // Mix of all scenarios
      const scenarios: ScenarioType[] = [
        "three-tight-clusters",
        "constant-checker",
        "one-morning-burst",
        "random-chaos",
        "high-volume-clusters",
      ];

      for (let i = 0; i < nUsers; i++) {
        const scenarioType = scenarios[i % scenarios.length];
        users.push(getScenario(scenarioType, `User ${String.fromCharCode(65 + i)}`, 30));
      }
      break;

    case "real-data":
      // Real data should be loaded using getAllRealUsersData()
      // Return empty array as placeholder
      return [];

    default:
      // Default to all batched
      for (let i = 0; i < nUsers; i++) {
        users.push(
          scenarioThreeTightClusters(`User ${String.fromCharCode(65 + i)}`, 30)
        );
      }
  }

  return users;
}

/**
 * Get human-readable scenario name
 */
export function getScenarioName(scenarioType: ScenarioType): string {
  switch (scenarioType) {
    case "three-tight-clusters":
      return "Three Tight Clusters";
    case "four-tight-clusters":
      return "Four Tight Clusters";
    case "five-tight-clusters":
      return "Five Tight Clusters";
    case "constant-checker":
      return "Constant Checker (Bad)";
    case "one-morning-burst":
      return "One Morning Burst";
    case "two-emails-only":
      return "Two Emails Only";
    case "random-chaos":
      return "Random Chaos";
    case "high-volume-clusters":
      return "High Volume Clusters";
    case "real-data":
      return "Real Data";
    default:
      return scenarioType;
  }
}

/**
 * Get scenario description explaining what it demonstrates
 */
export function getScenarioDescription(scenarioType: ScenarioType): string {
  switch (scenarioType) {
    case "three-tight-clusters":
      return "Three tight clusters of messages with large gaps between them. Ideal with default setting (ideal=3).";
    case "four-tight-clusters":
      return "Four tight clusters throughout the day. Score: 85% with ideal=3, perfect with ideal=4.";
    case "five-tight-clusters":
      return "Five tight clusters throughout the day. Score: 50% with ideal=3, perfect with ideal=5.";
    case "constant-checker":
      return "Messages spread evenly throughout the day. Should produce low score (bad batching).";
    case "one-morning-burst":
      return "⚠️ METRIC WEAKNESS: One perfect batch produces CV=0 (looks bad) even though this is excellent batching.";
    case "two-emails-only":
      return "⚠️ METRIC WEAKNESS: Only one gap means SD=0, so CV=0 despite being well-batched.";
    case "random-chaos":
      return "Random message times throughout the day with no intentional batching.";
    case "high-volume-clusters":
      return "⚠️ METRIC WEAKNESS: Same 3-cluster pattern as 'ideal' but with more messages produces different CV.";
    case "real-data":
      return "Real user interaction data from actual email and chat communications. Use the slider to explore different users.";
    default:
      return "";
  }
}
