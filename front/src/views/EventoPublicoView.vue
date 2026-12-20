<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { http, mensajeError } from '../services/api.js'
import { useSesion } from '../services/sso.js'
import CompartirBotones from '../components/CompartirBotones.vue'
import MapaEvento from '../components/MapaEvento.vue'

const route = useRoute()
const estaLogueado = useSesion()

const evento = ref(null)
const error = ref('')
const cargando = ref(true)
const tieneUbicacion = computed(() => evento.value?.lat != null && evento.value?.lng != null)
const urlEvento = computed(() => `${window.location.origin}${window.location.pathname}#/evento/${evento.value.slug}`)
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
  if (enviando.value) return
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
  } finally {
    cargando.value = false
  }
})
</script>

<template>
  <div class="container px-3 px-md-4 py-4 py-md-5" style="max-width: 800px">
    <p v-if="cargando" class="text-secondary">Cargando…</p>
    <div v-if="error" class="alert alert-danger" role="alert">{{ error }}</div>
    <template v-if="evento">
      <h1 class="h3 fw-bold text-azul min-w-0">{{ evento.titulo }}</h1>
      <p class="text-secondary">
        {{ formatearFecha(evento.fecha_inicio) }}
        <span v-if="evento.lugar_nombre"> · {{ evento.lugar_nombre }}</span>
        <span v-if="evento.ciudad"> · {{ evento.ciudad }}</span>
      </p>
      <p v-if="evento.descripcion" style="white-space: pre-line">{{ evento.descripcion }}</p>

      <section v-if="tieneUbicacion" class="mb-4">
        <h2 class="h5 fw-bold text-azul mb-2">Ubicación</h2>
        <MapaEvento :evento="evento" />
      </section>

      <section class="mb-2">
        <h2 class="h6 fw-bold mb-2">Compartir este evento</h2>
        <CompartirBotones :url="urlEvento" :texto="`Te invito a ${evento.titulo}`" />
      </section>

      <hr class="my-4" />
      <div v-if="enviado" class="alert alert-success" role="status">Gracias, recibimos tu reporte y lo revisaremos.</div>
      <template v-else>
        <button v-if="!mostrarForm" class="btn btn-outline-danger" type="button" @click="mostrarForm = true">
          Reportar este evento
        </button>
        <form v-else class="card p-3 shadow-sm" @submit.prevent="reportar">
          <h2 class="h6 fw-bold">Reportar evento</h2>
          <div v-if="errorReporte" class="alert alert-danger py-2" role="alert">{{ errorReporte }}</div>
          <label for="rep-motivo" class="form-label small">Motivo</label>
          <select id="rep-motivo" v-model="form.motivo" class="form-select mb-3">
            <option v-for="m in MOTIVOS" :key="m.valor" :value="m.valor">{{ m.texto }}</option>
          </select>
          <label for="rep-desc" class="form-label small">Descripción (mín. 10 caracteres)</label>
          <textarea id="rep-desc" v-model="form.descripcion" class="form-control mb-3" rows="4" minlength="10" maxlength="2000" autocomplete="off" required></textarea>
          <template v-if="!estaLogueado">
            <label for="rep-contacto" class="form-label small">Tu email de contacto</label>
            <input id="rep-contacto" v-model="form.contacto" type="email" inputmode="email" autocomplete="email" autocapitalize="none" enterkeyhint="send" class="form-control mb-3" required />
          </template>
          <div class="d-flex flex-wrap gap-2">
            <button class="btn btn-danger" type="submit" :disabled="enviando">{{ enviando ? 'Enviando…' : 'Enviar reporte' }}</button>
            <button class="btn btn-outline-secondary" type="button" :disabled="enviando" @click="mostrarForm = false">Cancelar</button>
          </div>
        </form>
      </template>
    </template>
  </div>
</template>
