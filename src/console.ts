import { createInterface } from "node:readline";
import { handleMessage } from "./agent.js";
import { discoverSpeaker } from "./tools/sonos.js";

const rl = createInterface({
  input: process.stdin,
  output: process.stdout,
});

function prompt() {
  rl.question("\nyou> ", async (input) => {
    const text = input.trim();
    if (!text) return prompt();
    if (text === "/quit") {
      console.log("\nDJ Splash has left the building.");
      process.exit(0);
    }

    try {
      const response = await handleMessage(text, "console-user");
      console.log(`\nDJ Splash: ${response}`);
    } catch (err: any) {
      console.error(`\n[error] ${err.message}`);
    }

    prompt();
  });
}

async function main() {
  console.log("=================================");
  console.log("  DJ Splash - Console Mode       ");
  console.log("=================================");
  console.log('Type a message to chat. "/quit" to exit.\n');

  const speakerName = process.env.SONOS_SPEAKER_NAME || "Bathroom";
  console.log(`[sonos] Looking for "${speakerName}"...`);
  try {
    await discoverSpeaker(speakerName);
    console.log(`[sonos] Found "${speakerName}"`);
  } catch (err: any) {
    console.error(
      `[sonos] Could not find speaker "${speakerName}": ${err.message}`,
    );
    console.error(
      "[sonos] Make sure you're on the same network as your Sonos speaker.",
    );
    process.exit(1);
  }

  console.log("\n[ready] DJ Splash is live!\n");
  prompt();
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
