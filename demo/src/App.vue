<script setup>
import { ref } from 'vue'
import WaveSpinner from './WaveSpinner.vue'
import { RegExpMatcher, englishDataset, englishRecommendedTransformers } from 'obscenity'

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
  <a href="https://hackclub.com/"
    ><img
      style="top: 0; border: 0; width: 128px; z-index: 999"
      src="https://assets.hackclub.com/flag-orpheus-left.svg"
      alt="Hack Club"
  /></a>
  <div class="flex flex-col gap-8 p-4 w-screen items-center justify-center">
    <div class="flex flex-col items-center justify-center">
      <div class="text-5xl font-title">Human API</div>
      <div class="text-2xl flex flex-row gap-2">
        An API where a
        <div class="text-hc-red font-bold">Hack Clubber</div>
        is the backend!
      </div>
    </div>
    <div
      class="flex flex-col gap-2 items-start w-full xl:px-64 md:px-16 sm:px-8 px-4 justify-center"
    >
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
  </div>
</template>

<style scoped></style>
