import { App } from "@slack/bolt";
import { handleMessage } from "./agent.js";

const channelId = process.env.DJ_CHANNEL_ID!;
let app: App;
let botUserId: string | undefined;

export async function startSlack(): Promise<{
  app: App;
  postMessage: (text: string) => Promise<void>;
}> {
  app = new App({
    token: process.env.SLACK_BOT_TOKEN,
    socketMode: true,
    appToken: process.env.SLACK_APP_TOKEN,
  });

  // Get our own bot user ID so we can ignore our own messages
  const auth = await app.client.auth.test({
    token: process.env.SLACK_BOT_TOKEN,
  });
  botUserId = auth.user_id as string;

  app.message(async ({ message, say }) => {
    console.log(
      `[slack] event in ${message.channel} (want ${channelId})`,
      message.subtype || "message",
    );

    // Only respond in the DJ channel
    if (message.channel !== channelId) return;

    // Ignore bot messages (including our own)
    if (
      message.subtype === "bot_message" ||
      !("text" in message) ||
      !message.text
    )
      return;
    if (message.user === botUserId) return;

    const userId = message.user;
    const text = message.text;

    console.log(`[slack] <@${userId}>: ${text}`);

    try {
      const response = await handleMessage(text, userId);
      if (response) {
        await say(response);
      }
    } catch (err: any) {
      console.error("[slack] Error handling message:", err);
      await say(
        "Uh, technical difficulties... the DJ booth just had a moment. Try again?",
      );
    }
  });

  await app.start();
  console.log("[slack] Bot connected via Socket Mode");

  const postMessage = async (text: string) => {
    await app.client.chat.postMessage({
      channel: channelId,
      text,
    });
  };

  return { app, postMessage };
}
