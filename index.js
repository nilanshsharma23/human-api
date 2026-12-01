import { App } from "@slack/bolt";

const app = new App({
  token: process.env.SLACK_BOT_TOKEN,
  appToken: process.env.SLACK_APP_TOKEN,
  socketMode: true,
});

app.use(async ({ body, next }) => {
  console.log("incoming:", body?.type);
  await next();
});

const QUESTION = "What is the meaning of life?";

app.action(/^answer_(yes|no)$/, async ({ ack, body, action, client }) => {
  await ack();

  const answer = action.action_id === "answer_yes" ? "Yes" : "No";

  console.log(`Got "${answer}" from ${body.user.id}`);

  await client.chat.update({
    channel: body.channel?.id,
    ts: body.message.ts,
    text: QUESTION,
    blocks: [
      { type: "section", text: { type: "plain_text", text: QUESTION } },
      {
        type: "context",
        elements: [
          {
            type: "mrkdwn",
            text: `*${answer}*, answered by <@${body.user.id}>`,
          },
        ],
      },
    ],
  });
});

await app.start();
console.log("Connected to Slack");

await app.client.chat.postMessage({
  channel: process.env.SLACK_CHANNEL_ID,
  text: QUESTION,
  blocks: [
    { type: "section", text: { type: "plain_text", text: QUESTION } },
    {
      type: "actions",
      elements: [
        {
          type: "button",
          text: { type: "plain_text", emoji: true, text: "Yes" },
          action_id: "answer_yes",
          style: "primary",
          value: "q1",
        },
        {
          type: "button",
          text: { type: "plain_text", emoji: true, text: "No" },
          action_id: "answer_no",
          style: "danger",
          value: "q1",
        },
      ],
    },
  ],
});

console.log("Question Sent.");
