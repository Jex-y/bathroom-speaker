import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import type { DJMemory, ToolResult } from "../types.js";

const MEMORY_PATH = path.join(process.cwd(), "data", "memory.json");

function defaultMemory(): DJMemory {
  return {
    play_history: [],
    user_preferences: {},
    dj_notes: [],
    current_theme: null,
    stats: {
      total_tracks_played: 0,
      most_requested_artist: null,
    },
  };
}

async function load(): Promise<DJMemory> {
  try {
    if (!existsSync(MEMORY_PATH)) return defaultMemory();
    const raw = await readFile(MEMORY_PATH, "utf-8");
    return JSON.parse(raw) as DJMemory;
  } catch {
    return defaultMemory();
  }
}

async function save(memory: DJMemory): Promise<void> {
  await mkdir(path.dirname(MEMORY_PATH), { recursive: true });
  await writeFile(MEMORY_PATH, JSON.stringify(memory, null, 2));
}

export async function readMemory(): Promise<ToolResult> {
  try {
    const mem = await load();
    // Return a summary to keep token usage reasonable
    const recentHistory = mem.play_history.slice(-20);
    return {
      success: true,
      data: {
        recent_history: recentHistory,
        user_preferences: mem.user_preferences,
        dj_notes: mem.dj_notes.slice(-10),
        current_theme: mem.current_theme,
        stats: mem.stats,
      },
    };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function writeMemory(update: {
  add_to_history?: {
    track: string;
    artist: string;
    uri: string;
    requested_by: string | null;
  };
  set_user_preference?: {
    user_id: string;
    name: string;
    likes?: string[];
    dislikes?: string[];
  };
  add_dj_note?: string;
  set_theme?: string | null;
}): Promise<ToolResult> {
  try {
    const mem = await load();

    if (update.add_to_history) {
      const entry = {
        ...update.add_to_history,
        timestamp: new Date().toISOString(),
      };
      mem.play_history.push(entry);
      // Keep last 200 entries
      if (mem.play_history.length > 200) {
        mem.play_history = mem.play_history.slice(-200);
      }
      mem.stats.total_tracks_played++;

      // Update most requested artist
      const artistCounts: Record<string, number> = {};
      for (const h of mem.play_history) {
        artistCounts[h.artist] = (artistCounts[h.artist] || 0) + 1;
      }
      const top = Object.entries(artistCounts).sort((a, b) => b[1] - a[1])[0];
      if (top) mem.stats.most_requested_artist = top[0];
    }

    if (update.set_user_preference) {
      const { user_id, name, likes, dislikes } = update.set_user_preference;
      const existing = mem.user_preferences[user_id] || {
        name,
        likes: [],
        dislikes: [],
        requests: 0,
        last_seen: new Date().toISOString(),
      };
      existing.name = name;
      if (likes) existing.likes = [...new Set([...existing.likes, ...likes])];
      if (dislikes)
        existing.dislikes = [...new Set([...existing.dislikes, ...dislikes])];
      existing.requests++;
      existing.last_seen = new Date().toISOString();
      mem.user_preferences[user_id] = existing;
    }

    if (update.add_dj_note) {
      mem.dj_notes.push(update.add_dj_note);
      if (mem.dj_notes.length > 50) {
        mem.dj_notes = mem.dj_notes.slice(-50);
      }
    }

    if (update.set_theme !== undefined) {
      mem.current_theme = update.set_theme;
    }

    await save(mem);
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}
