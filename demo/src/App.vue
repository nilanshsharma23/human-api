<script setup>
import { ref } from 'vue'
import WaveSpinner from './WaveSpinner.vue'
import { RegExpMatcher, englishDataset, englishRecommendedTransformers } from 'obscenity'
import image from './images/demo.png'

const message = ref('')
const loading = ref(false)
const answer = ref('')
const status = ref('')

const capitalize = (t) => {
  return t[0].toUpperCase() + t.slice(1)
}

const matcher = new RegExpMatcher({ ...englishDataset.build(), ...englishRecommendedTransformers })

const askQuestion = async () => {
  if (matcher.hasMatch(message.value)) {
    status.value = 'profane'
    return
  }

  if (message.value.length > 280) {
    status.value = 'error'
    return
  }

  const url = 'https://api.human-api.hackclub.app/ask'
  const headers = {
    Authorization: `Bearer ${import.meta.env.VITE_API_KEY}`,
    'Content-Type': 'application/json',
  }

  answer.value = ''
  status.value = ''

  try {
    loading.value = true

    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        question: message.value,
        timeout: 60,
      }),
    })

    if (!response.ok) {
      throw new Error(`Response status: ${response.status}`)
    }

    const data = await response.json()

    const answerResponse = await fetch(`${url}/${data['id']}?wait=30`, { headers })
    const answerData = await answerResponse.json()

    answer.value = answerData['answer']
    status.value = answerData['status']
  } catch (e) {
    console.error(e.message)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <nav class="w-full flex flex-row items-center justify-between">
    <a href="https://hackclub.com/"
      ><img
        style="border: 0; width: 128px; z-index: 999"
        src="https://assets.hackclub.com/flag-orpheus-left.svg"
        target="_blank"
        rel="noopener noreferrer"
        alt="Hack Club"
    /></a>
    <a
      href="https://github.com/nilanshsharma23/human-api"
      target="_blank"
      rel="noopener noreferrer"
      class="text-xl mr-4 hover:underline"
      >GitHub</a
    >
  </nav>

  <div class="flex flex-col gap-8 p-4 w-screen items-center justify-center">
    <div class="flex flex-col items-center justify-center">
      <a
        href="https://github.com/nilanshsharma23/human-api"
        target="_blank"
        rel="noopener noreferrer"
        class="text-5xl hover:underline font-title"
        >Human API</a
      >
      <div class="text-2xl flex flex-row gap-2">
        An API where a
        <div class="text-hc-red font-bold">Hack Clubber</div>
        is the backend!
      </div>
    </div>
    <div
      class="flex flex-col gap-2 items-start w-full xl:px-64 md:px-16 sm:px-8 px-4 justify-center"
    >
      <div class="text-lg text-center">
        Ask a yes/no question, and a Hack Clubber will provide you with the answer!
      </div>
      <textarea
        class="bg-hc-surface p-4 text-lg rounded-xl border-2 w-full border-hc-border"
        v-model="message"
        placeholder="Is a hotdog a sandwich?"
      />
      <div class="flex flex-row items-center justify-between w-full">
        <div class="text-lg text-hc-muted">{{ message.length }} / 280</div>
        <button
          @click="askQuestion"
          class="bg-hc-red hover:bg-hc-red-light cursor-pointer w-32 py-2 font-bold text-lg rounded-lg"
        >
          Ask!
        </button>
      </div>
    </div>
    <div v-if="loading" class="text-xl flex flex-row gap-2 items-center justify-center">
      <WaveSpinner /> Waiting for a response...
    </div>
    <div
      v-if="answer && answer.length !== 0 && status == 'answered'"
      class="text-xl flex flex-row gap-2"
    >
      The answer to your question was
      <div class="font-bold">{{ capitalize(answer) }},</div>
      answered by a real Hack Clubber!
    </div>
    <div v-if="status == 'expired'" class="text-xl">No one answered your question, sorry!</div>
    <div v-if="status == 'profane'" class="text-xl">
      Your text contains profanity, which isn't allowed in Hack Club.
    </div>
    <div v-if="status == 'error'" class="text-xl">Your question has more than 280 characters.</div>
  </div>
  <br />
  <div class="w-screen xl:px-64 md:px-16 sm:px-8 px-4">
    <div
      class="flex flex-col items-start gap-6 bg-hc-surface border-2 border-hc-border rounded-xl justify-start py-6 px-4"
    >
      <div class="font-title text-3xl">How does it work?</div>
      <div class="flex flex-col w-full gap-2">
        <div class="inline text-lg gap-2">
          <div class="font-bold font-title">Step 1:</div>
          An api request is sent to
          <code class="a?wait=6bg-hc-surface-hover">https://api.human-api.hackclub.com</code>
        </div>
        <code class="bg-hc-surface-hover text-md px-3 py-4 rounded-md">
          curl -X POST https://api.human-api.hackclub.app/ask \ <br />
          -H "Authorization: Bearer YOUR_API_KEY" \ <br />
          -H "Content-Type: application/json" \ <br />
          -d '{"question":"Your Question Here"}'
        </code>
        <div class="text-lg">This returns an ID and a status, in the following format -</div>
        <code class="bg-hc-surface-hover text-md px-3 py-4 rounded-md">
          { id: "a1b2c3d4", status: "pending" }
        </code>
      </div>
      <div class="flex flex-col w-full gap-2">
        <div class="inline text-lg gap-2">
          <div class="font-bold font-title">Step 2:</div>
          An question is sent to
          <code class="bg-hc-surface-hover">#human-api</code> on the Hack Club slack.
        </div>
        <img :src="image" class="rounded-md" alt="" />
      </div>
      <div class="flex flex-col w-full gap-2">
        <div class="text-lg gap-2 inline">
          <div class="font-title font-bold">Step 3:</div>
          A Hack Clubber responds to the question by clicking either of the buttons, which is
          captured by another api request.
        </div>
        <code class="bg-hc-surface-hover text-md px-3 py-4 rounded-md">
          curl -H "Authorization: Bearer YOUR_API_KEY"
          "https://api.human-api.hackclub.app/ask/a1b2c3d4?wait=60"
        </code>
        <div class="text-lg">This returns the response, answered by a human!!</div>
        <code class="bg-hc-surface-hover text-md px-3 py-4 rounded-md">
          200 -> { id, question, status: "pending" | "answered" | "expired", answer: "yes" | "no" |
          null, answered_by } <br />
          404 -> { error: "not found" } <br />
          401 -> { error: "invalid api key" }
        </code>
      </div>
    </div>
  </div>
  <footer class="flex items-center w-full justify-center p-4 flex-wrap gap-1">
    Made with ❤️ by
    <a href="https://nilanshsharma.org" class="font-bold text-hc-red hover:underline">nilu</a>
  </footer>
</template>
