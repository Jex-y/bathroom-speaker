import { discoverSpeaker } from "./tools/sonos.js";
import { startSlack } from "./slack.js";
import { startAutoDJ, stopAutoDJ } from "./autodj.js";

const speakerName = process.env.SONOS_SPEAKER_NAME || "Bathroom";
const autoDJEnabled = process.env.AUTO_DJ_ENABLED !== "false";

async function main() {
  console.log("=================================");
  console.log("  DJ Splash - Bathroom DJ Agent  ");
  console.log("=================================\n");

  // 1. Find the Sonos speaker
  console.log(`[sonos] Looking for speaker "${speakerName}"...`);
  try {
    await discoverSpeaker(speakerName);
    console.log(`[sonos] Found speaker "${speakerName}"`);
  } catch (err: any) {
    console.error(
      `[sonos] Could not find speaker "${speakerName}": ${err.message}`,
    );
    console.error(
      "[sonos] Make sure you're on the same network as your Sonos speaker.",
    );
    process.exit(1);
  }

  // 2. Start the Slack bot
  console.log("[slack] Connecting...");
  const { postMessage } = await startSlack();
  await postMessage(
    "DJ Splash is in the booth! Drop your requests here or I'll pick the vibes myself.",
  );

  // 3. Start auto-DJ if enabled
  if (autoDJEnabled) {
    startAutoDJ(postMessage);
  } else {
    console.log("[autodj] Disabled");
  }

  console.log("\n[ready] DJ Splash is live!\n");

  const shutdown = async () => {
    console.log("\n[shutdown] DJ Splash signing off...");
    stopAutoDJ();
    await postMessage("DJ Splash is signing off. Catch you next time!");
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
