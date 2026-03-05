import { Sonos, DeviceDiscovery } from "sonos";
import type { ToolResult } from "../types.js";

let speaker: InstanceType<typeof Sonos> | null = null;

export async function discoverSpeaker(name: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error(`Timed out looking for speaker "${name}"`));
    }, 10000);

    const discovery = DeviceDiscovery((device: InstanceType<typeof Sonos>) => {
      device.getName().then((foundName: string) => {
        if (foundName.toLowerCase() === name.toLowerCase()) {
          speaker = device;
          clearTimeout(timeout);
          discovery.destroy();
          resolve();
        }
      });
    });
  });
}

function getSpeaker(): InstanceType<typeof Sonos> {
  if (!speaker)
    throw new Error("Speaker not initialized. Run discoverSpeaker first.");
  return speaker;
}

export async function searchLibrary(
  query: string,
  type: string = "tracks",
): Promise<ToolResult> {
  try {
    const s = getSpeaker();
    const result = await (s as any).searchMusicLibrary(type, query, {
      start: 0,
      total: 10,
    });
    if (!result || !result.items || result.items.length === 0) {
      return { success: true, data: { tracks: [], total: 0 } };
    }
    const tracks = result.items.map((item: any) => ({
      title: item.title,
      artist: item.artist || item.creator || "Unknown",
      album: item.album || "",
      uri: item.uri,
    }));
    return { success: true, data: { tracks, total: result.total } };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function getFavorites(): Promise<ToolResult> {
  try {
    const s = getSpeaker();
    const result = await s.getFavorites();
    if (!result || !result.items || result.items.length === 0) {
      return { success: true, data: { favorites: [] } };
    }
    const favorites = result.items.map((item: any) => ({
      title: item.title,
      uri: item.uri,
      albumArtUri: item.albumArtUri || null,
    }));
    return { success: true, data: { favorites } };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function getPlaylists(): Promise<ToolResult> {
  try {
    const s = getSpeaker();
    const result = await (s as any).getMusicLibrary("sonos_playlists");
    if (!result || !result.items || result.items.length === 0) {
      return { success: true, data: { playlists: [] } };
    }
    const playlists = result.items.map((item: any) => ({
      title: item.title,
      uri: item.uri,
      id: item.id,
    }));
    return { success: true, data: { playlists } };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function getRadioStations(): Promise<ToolResult> {
  try {
    const s = getSpeaker();
    const result = await (s as any).getFavoritesRadioStations();
    if (!result || !result.items || result.items.length === 0) {
      return { success: true, data: { stations: [] } };
    }
    const stations = result.items.map((item: any) => ({
      title: item.title,
      uri: item.uri,
      id: item.id,
    }));
    return { success: true, data: { stations } };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function playUri(uri: string): Promise<ToolResult> {
  try {
    const s = getSpeaker();
    await s.play(uri);
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function playFavorite(name: string): Promise<ToolResult> {
  try {
    const s = getSpeaker();
    const result = await s.getFavorites();
    if (!result || !result.items) {
      return { success: false, error: "No favorites found" };
    }
    const match = result.items.find((item: any) =>
      item.title.toLowerCase().includes(name.toLowerCase()),
    );
    if (!match) {
      const available = result.items.map((i: any) => i.title).join(", ");
      return {
        success: false,
        error: `No favorite matching "${name}". Available: ${available}`,
      };
    }
    await s.play(match.uri);
    return { success: true, data: { title: match.title, uri: match.uri } };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function addToQueue(uri: string): Promise<ToolResult> {
  try {
    const s = getSpeaker();
    const result = await s.queue(uri);
    return {
      success: true,
      data: { position: result.FirstTrackNumberEnqueued },
    };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function skipTrack(): Promise<ToolResult> {
  try {
    const s = getSpeaker();
    await s.next();
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function pause(): Promise<ToolResult> {
  try {
    const s = getSpeaker();
    await s.pause();
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function resume(): Promise<ToolResult> {
  try {
    const s = getSpeaker();
    await (s as any).play();
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function getNowPlaying(): Promise<ToolResult> {
  try {
    const s = getSpeaker();
    const track = await s.currentTrack();
    if (!track || !track.title) {
      return { success: true, data: { playing: false } };
    }
    return {
      success: true,
      data: {
        playing: true,
        title: track.title,
        artist: track.artist,
        album: track.album,
        uri: track.uri,
        duration: track.duration,
        position: track.position,
      },
    };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function getQueue(): Promise<ToolResult> {
  try {
    const s = getSpeaker();
    const queue = await s.getQueue();
    if (!queue || !queue.items) {
      return { success: true, data: { tracks: [] } };
    }
    const tracks = queue.items.map((item: any) => ({
      title: item.title,
      artist: item.artist,
      album: item.album,
      uri: item.uri,
    }));
    return { success: true, data: { tracks } };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function setVolume(level: number): Promise<ToolResult> {
  try {
    const s = getSpeaker();
    const clamped = Math.max(0, Math.min(100, Math.round(level)));
    await s.setVolume(clamped);
    return { success: true, data: { volume: clamped } };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function getVolume(): Promise<ToolResult> {
  try {
    const s = getSpeaker();
    const vol = await s.getVolume();
    return { success: true, data: { volume: vol } };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function getPlaybackState(): Promise<
  "playing" | "paused" | "stopped" | "unknown"
> {
  try {
    const s = getSpeaker();
    const state = await s.getCurrentState();
    if (state === "playing") return "playing";
    if (state === "paused") return "paused";
    if (state === "stopped") return "stopped";
    return "unknown";
  } catch {
    return "unknown";
  }
}

export async function playRadio(
  stationId: string,
  stationTitle?: string,
): Promise<ToolResult> {
  try {
    const s = getSpeaker();
    await (s as any).playTuneinRadio(stationId, stationTitle);
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}
