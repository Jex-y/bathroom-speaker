import type { Tool } from "@anthropic-ai/sdk/resources/messages.js";
import type { ToolResult } from "../types.js";
import * as sonos from "./sonos.js";
import * as memory from "./memory.js";

export const toolDefinitions: Tool[] = [
  {
    name: "search_library",
    description:
      "Search the Sonos music library for tracks, artists, albums, or playlists. Returns matches with title, artist, and URI.",
    input_schema: {
      type: "object" as const,
      properties: {
        query: {
          type: "string",
          description: "Search term",
        },
        type: {
          type: "string",
          enum: [
            "tracks",
            "artists",
            "albums",
            "playlists",
            "albumArtists",
            "genres",
          ],
          description: "What to search for (default: tracks)",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "get_favorites",
    description:
      "Get the list of Sonos favorites (saved stations, playlists, tracks, etc).",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: [],
    },
  },
  {
    name: "get_playlists",
    description: "Get all Sonos playlists.",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: [],
    },
  },
  {
    name: "get_radio_stations",
    description: "Get saved TuneIn radio stations.",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: [],
    },
  },
  {
    name: "play_uri",
    description:
      "Play a URI on the speaker. Use URIs from search_library, get_favorites, or get_playlists results.",
    input_schema: {
      type: "object" as const,
      properties: {
        uri: {
          type: "string",
          description: "The Sonos URI to play",
        },
      },
      required: ["uri"],
    },
  },
  {
    name: "play_favorite",
    description:
      "Play a Sonos favorite by name (fuzzy match). If no match, returns available favorites.",
    input_schema: {
      type: "object" as const,
      properties: {
        name: {
          type: "string",
          description: "Name of the favorite to play (partial match OK)",
        },
      },
      required: ["name"],
    },
  },
  {
    name: "play_radio",
    description: "Play a TuneIn radio station by station ID.",
    input_schema: {
      type: "object" as const,
      properties: {
        station_id: {
          type: "string",
          description: "TuneIn station ID (e.g. s12345)",
        },
        station_title: {
          type: "string",
          description: "Station name for display",
        },
      },
      required: ["station_id"],
    },
  },
  {
    name: "add_to_queue",
    description: "Add a track to the end of the Sonos play queue.",
    input_schema: {
      type: "object" as const,
      properties: {
        uri: {
          type: "string",
          description: "URI of the track to queue",
        },
      },
      required: ["uri"],
    },
  },
  {
    name: "skip_track",
    description: "Skip to the next track in the queue.",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: [],
    },
  },
  {
    name: "pause",
    description: "Pause playback.",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: [],
    },
  },
  {
    name: "resume",
    description: "Resume playback.",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: [],
    },
  },
  {
    name: "get_now_playing",
    description:
      "Get info about the currently playing track — title, artist, album, duration, position.",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: [],
    },
  },
  {
    name: "get_queue",
    description: "Get the list of tracks in the Sonos queue.",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: [],
    },
  },
  {
    name: "set_volume",
    description: "Set speaker volume (0-100).",
    input_schema: {
      type: "object" as const,
      properties: {
        level: {
          type: "number",
          description: "Volume level from 0 to 100",
        },
      },
      required: ["level"],
    },
  },
  {
    name: "get_volume",
    description: "Get current speaker volume.",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: [],
    },
  },
  {
    name: "read_memory",
    description:
      "Read the DJ's persistent memory — recent play history, user preferences, DJ notes, current theme, and stats.",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: [],
    },
  },
  {
    name: "write_memory",
    description:
      "Write to the DJ's persistent memory. Can add play history, set user preferences, add DJ notes, or set a theme.",
    input_schema: {
      type: "object" as const,
      properties: {
        add_to_history: {
          type: "object",
          description: "Track to add to play history",
          properties: {
            track: { type: "string" },
            artist: { type: "string" },
            uri: { type: "string" },
            requested_by: {
              type: ["string", "null"],
              description: "User ID of requester, or null for auto-DJ picks",
            },
          },
          required: ["track", "artist", "uri", "requested_by"],
        },
        set_user_preference: {
          type: "object",
          description: "Update a user's music preferences",
          properties: {
            user_id: { type: "string" },
            name: { type: "string" },
            likes: {
              type: "array",
              items: { type: "string" },
              description: "Genres or artists they like",
            },
            dislikes: {
              type: "array",
              items: { type: "string" },
              description: "Genres or artists they dislike",
            },
          },
          required: ["user_id", "name"],
        },
        add_dj_note: {
          type: "string",
          description:
            "A note for the DJ to remember (observations, patterns, etc.)",
        },
        set_theme: {
          type: ["string", "null"],
          description:
            "Set a theme for a mini-set, or null to clear the current theme",
        },
      },
      required: [],
    },
  },
  {
    name: "get_time_of_day",
    description: "Get the current time and day of week for mood-based picks.",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: [],
    },
  },
];

export async function executeTool(
  name: string,
  input: Record<string, any>,
): Promise<string> {
  let result: ToolResult;

  switch (name) {
    case "search_library":
      result = await sonos.searchLibrary(input.query, input.type);
      break;
    case "get_favorites":
      result = await sonos.getFavorites();
      break;
    case "get_playlists":
      result = await sonos.getPlaylists();
      break;
    case "get_radio_stations":
      result = await sonos.getRadioStations();
      break;
    case "play_uri":
      result = await sonos.playUri(input.uri);
      break;
    case "play_favorite":
      result = await sonos.playFavorite(input.name);
      break;
    case "play_radio":
      result = await sonos.playRadio(input.station_id, input.station_title);
      break;
    case "add_to_queue":
      result = await sonos.addToQueue(input.uri);
      break;
    case "skip_track":
      result = await sonos.skipTrack();
      break;
    case "pause":
      result = await sonos.pause();
      break;
    case "resume":
      result = await sonos.resume();
      break;
    case "get_now_playing":
      result = await sonos.getNowPlaying();
      break;
    case "get_queue":
      result = await sonos.getQueue();
      break;
    case "set_volume":
      result = await sonos.setVolume(input.level);
      break;
    case "get_volume":
      result = await sonos.getVolume();
      break;
    case "read_memory":
      result = await memory.readMemory();
      break;
    case "write_memory":
      result = await memory.writeMemory(input);
      break;
    case "get_time_of_day": {
      const now = new Date();
      result = {
        success: true,
        data: {
          time: now.toLocaleTimeString("en-GB", {
            hour: "2-digit",
            minute: "2-digit",
          }),
          hour: now.getHours(),
          day: now.toLocaleDateString("en-GB", { weekday: "long" }),
          date: now.toLocaleDateString("en-GB"),
        },
      };
      break;
    }
    default:
      result = { success: false, error: `Unknown tool: ${name}` };
  }

  return JSON.stringify(result);
}
