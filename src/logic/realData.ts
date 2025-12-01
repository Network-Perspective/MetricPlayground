import { UserDayData, EmailEvent } from "./types";

interface RealInteraction {
  source_id: string;
  timestamp: string;
  interaction_type: string;
  event_id: string;
}

interface RealDataJson {
  metadata: {
    extracted_at: string;
    num_users: number;
    num_interactions: number;
    statistics: any;
  };
  users: string[];
  interactions: RealInteraction[];
}

let cachedData: RealDataJson | null = null;

/**
 * Load and cache the real interaction data from JSON file
 */
export async function loadRealData(): Promise<RealDataJson> {
  if (cachedData) {
    return cachedData;
  }

  try {
    const response = await fetch('/demo_interactions.json');
    if (!response.ok) {
      throw new Error(`Failed to load real data: ${response.statusText}`);
    }
    cachedData = await response.json();
    return cachedData!;
  } catch (error) {
    console.error('Error loading real data:', error);
    throw error;
  }
}

/**
 * Get data for a specific person from the real dataset
 */
export async function getRealUserData(personId: number): Promise<UserDayData> {
  const data = await loadRealData();
  const userId = `person${personId}`;

  // Filter interactions for this specific user
  const userInteractions = data.interactions.filter(
    (interaction) => interaction.source_id === userId
  );

  // Convert to EmailEvent format
  const events: EmailEvent[] = userInteractions.map((interaction) => ({
    timestamp: new Date(interaction.timestamp),
    event_id: interaction.event_id,
  }));

  // Sort by timestamp
  events.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

  return {
    userId,
    events,
  };
}

/**
 * Get all available person IDs from the real dataset
 */
export async function getAvailablePersonIds(): Promise<number[]> {
  const data = await loadRealData();
  return data.users
    .map((userId) => parseInt(userId.replace('person', '')))
    .sort((a, b) => a - b);
}

/**
 * Get all real users data for group view
 */
export async function getAllRealUsersData(): Promise<UserDayData[]> {
  const data = await loadRealData();
  const userDataMap = new Map<string, EmailEvent[]>();

  // Group interactions by user
  for (const interaction of data.interactions) {
    if (!userDataMap.has(interaction.source_id)) {
      userDataMap.set(interaction.source_id, []);
    }
    userDataMap.get(interaction.source_id)!.push({
      timestamp: new Date(interaction.timestamp),
      event_id: interaction.event_id,
    });
  }

  // Convert to UserDayData array
  const usersData: UserDayData[] = [];
  for (const [userId, events] of userDataMap.entries()) {
    // Sort events by timestamp
    events.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
    usersData.push({ userId, events });
  }

  // Sort by user ID
  usersData.sort((a, b) => {
    const aNum = parseInt(a.userId.replace('person', ''));
    const bNum = parseInt(b.userId.replace('person', ''));
    return aNum - bNum;
  });

  return usersData;
}
