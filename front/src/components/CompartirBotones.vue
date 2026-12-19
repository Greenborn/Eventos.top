<script setup>
import { ref, computed } from 'vue'

const props = defineProps({
  url: { type: String, required: true },
  texto: { type: String, required: true },
})

const copiado = ref(false)
const urlEnc = computed(() => encodeURIComponent(props.url))
const mensajeCompleto = computed(() => `${props.texto}\n${props.url}`)
const enc = computed(() => encodeURIComponent(mensajeCompleto.value))
const puedeCompartirNativo = typeof navigator !== 'undefined' && typeof navigator.share === 'function'

const whatsapp = computed(() => `https://wa.me/?text=${enc.value}`)
const telegram = computed(() => `https://t.me/share/url?url=${urlEnc.value}&text=${encodeURIComponent(props.texto)}`)
const email = computed(() => `mailto:?subject=${encodeURIComponent('Invitación')}&body=${enc.value}`)

async function copiar() {
  try {
    await navigator.clipboard.writeText(props.url)
    copiado.value = true
    setTimeout(() => { copiado.value = false }, 2000)
  } catch {
    window.prompt('Copiá el enlace:', props.url)
  }
}

async function compartirNativo() {
  try {
    await navigator.share({ title: 'Invitación', text: props.texto, url: props.url })
  } catch { /* el usuario canceló */ }
}
</script>

<template>
  <div class="d-flex flex-wrap gap-2">
    <button v-if="puedeCompartirNativo" class="btn btn-sm btn-azul" type="button" @click="compartirNativo">Compartir…</button>
    <a class="btn btn-sm btn-success" :href="whatsapp" target="_blank" rel="noopener">WhatsApp</a>
    <a class="btn btn-sm btn-info text-white" :href="telegram" target="_blank" rel="noopener">Telegram</a>
    <a class="btn btn-sm btn-outline-secondary" :href="email">Email</a>
    <button class="btn btn-sm btn-outline-dark" type="button" @click="copiar">{{ copiado ? '¡Copiado!' : 'Copiar enlace' }}</button>
  </div>
</template>
