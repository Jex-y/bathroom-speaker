export interface Track {
  title: string;
  artist: string;
  album: string;
  uri: string;
  duration?: number;
}

export interface PlayHistoryEntry {
  track: string;
  artist: string;
  uri: string;
  requested_by: string | null;
  timestamp: string;
}

export interface UserPreference {
  name: string;
  likes: string[];
  dislikes: string[];
  requests: number;
  last_seen: string;
}

export interface DJMemory {
  play_history: PlayHistoryEntry[];
  user_preferences: Record<string, UserPreference>;
  dj_notes: string[];
  current_theme: string | null;
  stats: {
    total_tracks_played: number;
    most_requested_artist: string | null;
  };
}

export interface ToolResult {
  success: boolean;
  data?: unknown;
  error?: string;
}
