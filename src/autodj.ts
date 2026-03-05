import { getPlaybackState } from "./tools/sonos.js";
import { handleMessage } from "./agent.js";

let timer: ReturnType<typeof setInterval> | null = null;
let idleSeconds = 0;
let postToSlack: ((text: string) => Promise<void>) | null = null;

const IDLE_THRESHOLD = parseInt(process.env.AUTO_DJ_IDLE_SECONDS || "30", 10);

export function startAutoDJ(post: (text: string) => Promise<void>): void {
  postToSlack = post;

  // Check every 10 seconds
  timer = setInterval(async () => {
    try {
      const state = await getPlaybackState();

      if (state === "playing") {
        idleSeconds = 0;
        return;
      }

      idleSeconds += 10;

      if (idleSeconds >= IDLE_THRESHOLD) {
        idleSeconds = 0;
        console.log("[autodj] Speaker idle, picking a track...");

        const response = await handleMessage(
          "[AUTO-DJ] The speaker is idle and the queue is empty. Time to pick something to play! Check your memory for recent history, check the time of day, and choose a great track. Announce your pick.",
        );

        if (response && postToSlack) {
          await postToSlack(response);
        }
      }
    } catch (err) {
      console.error("[autodj] Error:", err);
    }
  }, 10_000);

  console.log(`[autodj] Started (idle threshold: ${IDLE_THRESHOLD}s)`);
}

export function stopAutoDJ(): void {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}
