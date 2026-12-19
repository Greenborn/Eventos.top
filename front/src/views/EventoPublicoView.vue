<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { http, mensajeError } from '../services/api.js'
import { useSesion } from '../services/sso.js'

const route = useRoute()
const estaLogueado = useSesion()

const evento = ref(null)
const error = ref('')
const MOTIVOS = [
  { valor: 'contenido_inapropiado', texto: 'Contenido inapropiado' },
  { valor: 'estafa', texto: 'Posible estafa' },
  { valor: 'informacion_falsa', texto: 'Información falsa' },
  { valor: 'spam', texto: 'Spam' },
  { valor: 'otro', texto: 'Otro' },
]
const mostrarForm = ref(false)
const form = ref({ motivo: 'contenido_inapropiado', descripcion: '', contacto: '' })
const enviando = ref(false)
const enviado = ref(false)
const errorReporte = ref('')

function formatearFecha(f) {
  return f ? new Date(f).toLocaleString('es-AR', { dateStyle: 'full', timeStyle: 'short' }) : ''
}

async function reportar() {
  enviando.value = true
  errorReporte.value = ''
  try {
    await http.post('/reportes', { ...form.value, slug: evento.value.slug })
    enviado.value = true
    mostrarForm.value = false
  } catch (err) {
    errorReporte.value = mensajeError(err, 'No se pudo enviar el reporte')
  } finally {
    enviando.value = false
  }
}

onMounted(async () => {
  try {
    const { data } = await http.get(`/eventos/${route.params.slug}`)
    evento.value = data.data
  } catch (err) {
    error.value = mensajeError(err, 'Evento no encontrado')
  }
})
</script>

<template>
  <div class="container py-5" style="max-width: 800px">
    <div v-if="error" class="alert alert-danger">{{ error }}</div>
    <template v-if="evento">
      <h1 class="h3 fw-bold text-azul">{{ evento.titulo }}</h1>
      <p class="text-secondary">
        {{ formatearFecha(evento.fecha_inicio) }}
        <span v-if="evento.lugar_nombre"> · {{ evento.lugar_nombre }}</span>
        <span v-if="evento.ciudad"> · {{ evento.ciudad }}</span>
      </p>
      <p v-if="evento.descripcion" style="white-space: pre-line">{{ evento.descripcion }}</p>

      <hr class="my-4" />
      <div v-if="enviado" class="alert alert-success">Gracias, recibimos tu reporte y lo revisaremos.</div>
      <template v-else>
        <button v-if="!mostrarForm" class="btn btn-sm btn-outline-danger" type="button" @click="mostrarForm = true">
          Reportar este evento
        </button>
        <form v-else class="card p-3 shadow-sm" @submit.prevent="reportar">
          <h2 class="h6 fw-bold">Reportar evento</h2>
          <div v-if="errorReporte" class="alert alert-danger py-2">{{ errorReporte }}</div>
          <label class="form-label small">Motivo</label>
          <select v-model="form.motivo" class="form-select mb-3">
            <option v-for="m in MOTIVOS" :key="m.valor" :value="m.valor">{{ m.texto }}</option>
          </select>
          <label class="form-label small">Descripción (mín. 10 caracteres)</label>
          <textarea v-model="form.descripcion" class="form-control mb-3" rows="4" maxlength="2000" required></textarea>
          <template v-if="!estaLogueado">
            <label class="form-label small">Tu email de contacto</label>
            <input v-model="form.contacto" type="email" class="form-control mb-3" required />
          </template>
          <div class="d-flex gap-2">
            <button class="btn btn-danger" type="submit" :disabled="enviando">Enviar reporte</button>
            <button class="btn btn-outline-secondary" type="button" @click="mostrarForm = false">Cancelar</button>
          </div>
        </form>
      </template>
    </template>
  </div>
</template>
