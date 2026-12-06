import { App } from "@slack/bolt";
import { Database } from "bun:sqlite";
import express from "express";
import cors from "cors";

const db = new Database("human-api.db");

const createTableQuery = await Bun.file("create_table.sql").text();
db.run(createTableQuery);

const getQuestion = db.prepare("SELECT * FROM questions WHERE id=?");
const insertQuestion = db.prepare(
  "INSERT INTO QUESTIONS (id, question, api_key, channel, ts, created_at) VALUES (?,?,?,?,?,?)",
);
const answerQuestion = db.prepare(
  `UPDATE questions SET status='answered', answer=?, answered_by=?, answered_at=? WHERE id=? AND status='pending'`,
);
const expireQuestion = db.prepare(
  `UPDATE questions SET status='expired' WHERE id=? AND status='pending'`,
);

const waiters = new Map();

function notify(id) {
  const q = getQuestion.get(id);
  for (const fn of waiters.get(id) ?? []) fn(q);
  waiters.delete(id);
}

const app = new App({
  token: process.env.SLACK_BOT_TOKEN,
  appToken: process.env.SLACK_APP_TOKEN,
  socketMode: true,
});

function toSlackText(s) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/&lt;@([UW][A-Z0-9]+)&gt;/g, "<@$1>")
    .replace(/&lt;!subteam\^(S[A-Z0-9]+)&gt;/g, (match, id) =>
      ALLOWED_GROUPS.has(id) ? `<!subteam^${id}>` : match,
    );
}

const questionBlocks = (id, text) => [
  {
    type: "section",
    text: { type: "mrkdwn", text: toSlackText(text) },
  },
  {
    type: "actions",
    elements: [
      {
        type: "button",
        text: { type: "plain_text", text: "✅ Yes" },
        style: "primary",
        action_id: "answer_yes",
        value: id,
      },
      {
        type: "button",
        text: { type: "plain_text", text: "❌ No" },
        style: "danger",
        action_id: "answer_no",
        value: id,
      },
    ],
  },
];

const resolvedBlocks = (text, label) => [
  { type: "section", text: { type: "mrkdwn", text: toSlackText(text) } },
  { type: "context", elements: [{ type: "mrkdwn", text: toSlackText(label) }] },
];

app.action(/^answer_(yes|no)$/, async ({ ack, body, action, client }) => {
  await ack();
  const id = action.value;
  const answer = action.action_id === "answer_yes" ? "yes" : "no";
  const user = body.user.id;

  const res = answerQuestion.run(answer, user, Date.now(), id);
  if (res.changes === 0) return;

  const q = getQuestion.get(id);
  await client.chat.update({
    channel: q.channel,
    ts: q.ts,
    text: q.question,
    blocks: resolvedBlocks(
      q.question,
      `${answer === "yes" ? "✅ *Yes*" : "❌ *No*"}, answered by <@${user}>`,
    ),
  });
  notify(id);
});

const expireLater = async (id, ms) => {
  setTimeout(async () => {
    if (expireQuestion.run(id).changes === 0) return;

    const q = getQuestion.get(id);

    try {
      await app.client.chat.update({
        channel: q.channel,
        ts: q.ts,
        text: q.question,
        blocks: resolvedBlocks(
          q.question,
          "⌛ Expired, nobody answered in time.",
        ),
      });
    } catch (e) {
      console.error("expire update failed", e.data?.error ?? e);
    }
    notify(id);
  }, ms);
};

const api = express();
api.use(cors());
api.use(express.json());
api.use(express.static("demo/dist"));

const KEYS = new Set(
  (process.env.API_KEYS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
);

api.use((req, res, next) => {
  if (req.path === "/" || req.path === "/health") {
    return next();
  }

  const key = (req.get("authorization") ?? "").replace(/^Bearer\s+/i, "");

  if (!KEYS.has(key)) return res.status(401).json({ error: "invalid api key" });

  req.apiKey = key;
  next();
});

const publicQuestion = (q) => ({
  id: q.id,
  question: q.question,
  status: q.status,
  answer: q.answer,
  answered_by: q.answered_by,
});

api.get("/health", (_, res) => res.json({ ok: true }));

api.post("/ask", async (req, res) => {
  let { question, timeout = 60 } = req.body ?? {};

  if (
    typeof question !== "string" ||
    !question.trim() ||
    question.length > 280
  ) {
    return res
      .status(400)
      .json({ error: "question must be a string, 1-280 chars" });
  }

  question = `<!subteam^${process.env.PING_GROUP_ID}|ask-a-human> ${question}`;

  const ttl = Math.min(Math.max(Number(timeout) || 60, 5), 600);
  const id = crypto.randomUUID().slice(0, 8);

  try {
    console.log(process.env.PING_GROUP_ID);

    const msg = await app.client.chat.postMessage({
      channel: process.env.SLACK_CHANNEL_ID,
      text: question,
      blocks: questionBlocks(id, question.trim()),
    });

    insertQuestion.run(
      id,
      question.trim(),
      req.apiKey,
      msg.channel,
      msg.ts,
      Date.now(),
    );

    expireLater(id, ttl * 1000);
    res.status(201).json({ id, status: "pending" });
  } catch (e) {
    console.error(e.data?.error ?? e);
    res
      .status(502)
      .json({ error: "failed to post to slack", detail: e.data?.error });
  }
});

api.get("/ask/:id", (req, res) => {
  const q = getQuestion.get(req.params.id);
  if (!q) return res.status(404).json({ error: "question not found" });

  const wait = Math.min(Number(req.query.wait) || 0, 60);
  if (q.status !== "pending" || wait === 0) return res.json(publicQuestion(q));

  const done = (fresh) => {
    clearTimeout(timer);
    res.json(publicQuestion(fresh));
  };

  const set = waiters.get(q.id) ?? new Set();
  set.add(done);
  waiters.set(q.id, set);

  const timer = setTimeout(() => {
    set.delete(done);
    res.json(publicQuestion(getQuestion.get(q.id)));
  }, wait * 1000);

  req.on("close", () => {
    clearTimeout(timer);
    set.delete(done);
  });
});

await app.start();
const port = process.env.PORT ?? 3000;
api.listen(port, () =>
  console.log(`Human API listening on :${port}, Slack connected`),
);
