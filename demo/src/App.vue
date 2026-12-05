<script setup>
import { ref } from 'vue'

const message = ref('')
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
        Ask a
        <div class="text-hc-red font-bold">Hack Clubber</div>
        any question!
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
          class="bg-hc-red hover:bg-hc-red-light cursor-pointer w-32 py-2 font-bold text-lg rounded-lg"
        >
          Ask!
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped></style>
