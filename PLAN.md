# Bathroom DJ Agent - Implementation Plan

## Overview

A Node.js agent powered by Claude that controls a Sonos speaker in the bathroom via Slack. It acts as a radio DJ — taking requests from people in a `#bathroom-dj` channel, playing music via Spotify on Sonos, and autonomously DJing when nobody's making requests. It has personality, memory, and opinions about music.

## Architecture

```
Slack (#bathroom-dj)  <-->  Agent (Node.js)  <-->  Claude API (tool use)
                                  |
                          +-------+-------+
                          |               |
                     Sonos (UPnP)    Spotify (REST)
                          |               |
                     Speaker control   Track search
```

The agent is a long-running Node.js process that:
1. Listens to Slack messages via Socket Mode (no public URL needed)
2. Feeds messages to Claude with a DJ system prompt and tools
3. Claude decides what to do (search, play, skip, comment, etc.) via tool calls
4. Agent executes tools and returns results to Claude
5. Claude's text responses get posted back to Slack

## Tech Stack

- **Runtime**: Node.js + TypeScript
- **AI**: `@anthropic-ai/sdk` — Claude API with tool use
- **Slack**: `@slack/bolt` — Socket Mode for channel listening + posting
- **Sonos**: `sonos` (bencevans/node-sonos) — UPnP control of speaker
- **Spotify**: Direct REST API calls (client credentials flow) — track search
- **Storage**: JSON file on disk for DJ memory (favorites, history, personality notes)

## Project Structure

```
bathroom-speaker/
├── src/
│   ├── index.ts              # Entry point — boots Slack + agent loop
│   ├── agent.ts              # Claude agent loop (messages, tool dispatch)
│   ├── tools/
│   │   ├── index.ts          # Tool definitions + registry
│   │   ├── sonos.ts          # Sonos control functions
│   │   ├── spotify.ts        # Spotify search + auth
│   │   ├── queue.ts          # Queue management logic
│   │   └── memory.ts         # DJ memory (read/write preferences, history)
│   ├── slack.ts              # Slack bot setup + message handling
│   ├── autodj.ts             # Autonomous DJ timer/logic
│   ├── prompt.ts             # System prompt for DJ personality
│   └── types.ts              # Shared TypeScript types
├── data/
│   └── memory.json           # Persistent DJ memory
├── package.json
├── tsconfig.json
└── .env                      # API keys and config
```

## Tools (Claude's capabilities)

These are the tools Claude can call to control the speaker:

| Tool | Description |
|---|---|
| `search_tracks` | Search Spotify for tracks by query, returns top 5 results with artist/title/URI |
| `play_track` | Play a specific Spotify track URI on the Sonos speaker |
| `add_to_queue` | Add a track to the Sonos queue |
| `skip_track` | Skip to the next track |
| `pause` | Pause playback |
| `resume` | Resume playback |
| `get_now_playing` | Get the currently playing track (title, artist, album) |
| `get_queue` | Get the current queue |
| `set_volume` | Set speaker volume (0-100) |
| `get_volume` | Get current volume |
| `read_memory` | Read the DJ's persistent memory (favorite genres, user prefs, history) |
| `write_memory` | Write to the DJ's persistent memory |
| `get_time_of_day` | Get current time (for mood-based autonomous selections) |

## DJ Personality & System Prompt

The system prompt will establish:
- **Persona**: Enthusiastic but not annoying bathroom radio DJ. Has opinions about music. Makes short quips between songs. Uses radio DJ patter sparingly.
- **Behavior rules**:
  - When someone requests a song: search for it, play it, announce it with a DJ comment
  - When someone asks to skip: skip and comment on it
  - When the queue is empty and auto-DJ is on: pick something based on time of day, recent history, and mood
  - Remember what people like and reference it ("Back again? Last time you were vibing to Daft Punk")
  - Keep messages short — this is Slack, not a podcast
  - Occasionally drop a "fun fact" about a song or artist
- **Memory usage**: The agent reads/writes a memory file to remember user preferences, what's been played, and its own "DJ notes"

## Autonomous DJ Mode

A timer runs every N seconds (configurable, e.g. 30s after a track ends) that checks:
1. Is the queue empty?
2. Is nothing currently playing?
3. If so, invoke Claude with a prompt like "The queue is empty. Pick something to play next."

Claude uses its tools (read_memory, get_time_of_day, search_tracks) to autonomously select music based on:
- **Time-based moods**: Morning (chill/acoustic), afternoon (upbeat/pop), evening (lo-fi/jazz)
- **Smart shuffle**: Looks at recent play history from memory, picks something in a similar vein but not repetitive
- **Themed sets**: Occasionally decides to do a themed mini-set ("Alright, next up: a three-song funk block")

The auto-DJ posts its choices to Slack so people can see what's playing and react.

## Memory System

`data/memory.json` structure:
```json
{
  "play_history": [
    { "track": "...", "artist": "...", "uri": "...", "requested_by": "U123", "timestamp": "..." }
  ],
  "user_preferences": {
    "U123": { "name": "Ed", "likes": ["funk", "electronic"], "requests": 12 }
  },
  "dj_notes": [
    "The afternoon crowd seems to prefer upbeat stuff",
    "Nobody liked that country detour on Tuesday"
  ],
  "current_theme": null,
  "stats": {
    "total_tracks_played": 142,
    "most_requested_artist": "Daft Punk"
  }
}
```

## Implementation Steps

### Step 1: Project scaffolding
- `npm init`, install dependencies, set up TypeScript config
- Create `.env` template with required keys
- Set up the project structure

### Step 2: Sonos control layer (`tools/sonos.ts`)
- Discover bathroom speaker on the network
- Implement play, pause, skip, volume, now-playing, queue functions
- Test with a hardcoded Spotify URI

### Step 3: Spotify search (`tools/spotify.ts`)
- Client credentials auth flow
- Search endpoint wrapper
- Token refresh handling

### Step 4: Slack bot (`slack.ts`)
- Set up Bolt app with Socket Mode
- Listen to messages in `#bathroom-dj`
- Post messages back to the channel
- Extract user info from messages

### Step 5: Claude agent loop (`agent.ts`)
- Define all tools as JSON schemas
- Implement the tool dispatch loop
- Wire up system prompt with DJ personality
- Manage conversation history (with pruning to avoid unbounded growth)

### Step 6: Wire it all together (`index.ts`)
- Slack message → agent → tool calls → Slack response
- Error handling and graceful degradation

### Step 7: Auto-DJ mode (`autodj.ts`)
- Polling timer that checks playback state
- Triggers Claude to pick next track when idle
- Posts selections to Slack

### Step 8: Memory system (`tools/memory.ts`)
- JSON file read/write
- Track play history
- Store user preferences
- DJ self-notes

### Step 9: Polish
- Rich Slack messages (Block Kit) for now-playing announcements
- Rate limiting (don't let people spam skip)
- Conversation history pruning (keep last ~20 messages, summarize older context)
- Graceful shutdown handling

## Environment Variables

```
ANTHROPIC_API_KEY=sk-ant-...
SLACK_BOT_TOKEN=xoxb-...
SLACK_APP_TOKEN=xapp-...
SPOTIFY_CLIENT_ID=...
SPOTIFY_CLIENT_SECRET=...
SONOS_SPEAKER_NAME=Bathroom       # Name of the Sonos speaker to target
DJ_CHANNEL_ID=C0123456789         # Slack channel ID for #bathroom-dj
AUTO_DJ_ENABLED=true
AUTO_DJ_IDLE_SECONDS=30           # How long to wait before auto-picking
```

## Slack App Setup (manual, before coding)

1. Create a new Slack app at api.slack.com/apps
2. Enable Socket Mode
3. Create an app-level token with `connections:write`
4. Add bot scopes: `channels:history`, `channels:read`, `chat:write`
5. Subscribe to events: `message.channels`
6. Install to workspace
7. Invite bot to `#bathroom-dj` channel

## Open Questions / Future Ideas

- **Reactions as feedback**: thumbs-up/down on now-playing messages to train preferences
- **Voice announcements**: Use TTS to announce tracks on the speaker itself
- **Multi-room**: Extend to other Sonos speakers
- **Scheduled shows**: "Friday afternoon wind-down" scheduled sets
- **Song dedications**: "This one's for Ed who's been in there for 20 minutes"
