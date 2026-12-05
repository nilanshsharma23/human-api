# Human API

Slack Bot + API where the backend is a Hack Clubber!

## How it works

1. **Ask** - `POST /ask` generates a UUID, posts a message with Yes/No buttons to the Slack channel (`#human-api` for Hack Club), saves the question in SQLite, and returns the ID in the same request.
2. **Answer.** - Someone in the channel clicks either of the choices. Slack sends the click to the bot over a Socket Mode websocket. The bot records the answer, edits the message to show who answered, and wakes any requests waiting on that question.
3. **Fetch.** The caller calls `GET /ask/:id?wait=30`. The server holds the request open (long-polling) and responds the moment the click arrives, or after `wait` seconds if nobody has answered.
4. **Expire.** If nobody answers before the question's `timeout`, it is marked `expired` and the Slack message is updated so nobody clicks a dead question.

### First click wins

If two people click at the same time, only one update succeeds. The other gets zero changed rows and is ignored.

### Long-polling

Open requests are kept in an in-memory map (`id -> set of callbacks`). A click or an expiry calls `notify(id)`, which reads the row and responds to every waiting request. Disconnected callers are cleaned up on `close`. Because the API and the bot share one process, this needs no queue or pub/sub.

## Demo

[Check out the demo here](https://human-api.hackclub.app)

## Examples

```bash
# ask
curl -X POST localhost:3000/ask \
  -H "Authorization: Bearer devkey123" \
  -H "Content-Type: application/json" \
  -d '{"question":"Is a hotdog a sandwich?","timeout":60}'

# wait for the answer
curl -H "Authorization: Bearer devkey123" \
  "localhost:3000/ask/a1b2c3d4?wait=30"
```

## Tech stack

| Part | Choice |
|---|---|
| Runtime | [Bun](https://bun.sh)
| HTTP API | Express |
| Slack | `@slack/bolt` in Socket Mode |
| Storage | SQLite (`bun:sqlite`) |
| Hosting | Hack Club Nest | 

## Project structure

```
human-api/
├── index.js        # bot + API + DB
├── package.json
├── .env.example
├── .gitignore
└── human-api.db    # created on first run
```

## Setup

### 1. Create the Slack app

At [api.slack.com/apps](https://api.slack.com/apps):

- **Socket Mode** on.
- **Basic Information -> App-Level Tokens:** generate one with the `connections:write` scope. This is your `xapp-` token.
- **Interactivity & Shortcuts:** on (no Request URL needed).
- **OAuth & Permissions -> Bot Token Scopes:** `chat:write`.
- **Install to Workspace**, then copy the **Bot User OAuth Token** (`xoxb-`).
- Invite the bot to your channel: `/invite @yourbot`.
- Get the channel ID: channel details -> bottom of the About tab (starts with `C`).

### 2. Configure

```bash
cp .env.example .env
```

| Variable | Description |
|---|---|
| `SLACK_BOT_TOKEN` | Bot token, starts with `xoxb-` |
| `SLACK_APP_TOKEN` | App-level token, starts with `xapp-` |
| `SLACK_CHANNEL_ID` | Channel the questions are posted to |
| `API_KEYS` | Comma-separated list of allowed API keys |
| `PORT` | HTTP port (default `3000`) |

### 3. Run

```bash
bun install
bun run dev      # watch mode
bun run start    # normal
```

Bun loads `.env` automatically.
## API

All endpoints except `/health` need an API key:

```
Authorization: Bearer <your-key>
```

### `POST /ask`

Post a question.

**Body**

| Field | Type | Notes |
|---|---|---|
| `question` | string | Required, 1-280 characters |
| `timeout` | number | Seconds until it expires. Default 60, clamped to 5-600 |

**Response `201`**

```json
{ "id": "a1b2c3d4", "status": "pending" }
```

**Errors:** `400` invalid question, `401` bad API key, `502` Slack rejected the post (`detail` has Slack's error code, e.g. `not_in_channel`).

### `GET /ask/:id`

Get the status or answer.

**Query**

| Param | Notes |
|---|---|
| `wait` | Seconds to hold the request open while pending, up to 60. Omit or `0` to return immediately |

**Response `200`**

```json
{
  "id": "a1b2c3d4",
  "question": "Is a hotdog a sandwich?",
  "status": "answered",
  "answer": "yes",
  "answered_by": "U123ABC"
}
```

| `status` | Meaning |
|---|---|
| `pending` | Nobody has answered yet (the wait ran out). Call again |
| `answered` | Read `answer` (`"yes"` or `"no"`) |
| `expired` | The timeout passed with no answer. Stop asking |

**Errors:** `401` bad API key, `404` unknown ID.

### `GET /health`

No auth. Returns `{ "ok": true }`.

## Database

One table, `questions`:

| Column | Description |
|---|---|
| `id` | Short random ID |
| `question` | Question text |
| `status` | `pending`, `answered`, or `expired` |
| `answer` | `yes` or `no` |
| `answered_by` | Slack user ID of the responder |
| `api_key` | Key that asked (for abuse tracking) |
| `channel`, `ts` | Slack message location, used to edit it later |
| `created_at`, `answered_at` | Unix ms, so response time is `answered_at - created_at` |

## AI Usage

AI was used in generating the RegEx.
