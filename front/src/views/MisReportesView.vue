<script setup>
import { ref, nextTick, onMounted, watch } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import { http, mensajeError } from '../services/api.js'
import { esRetroceso } from '../services/navegacion.js'
import ReporteEstadoBadge from '../components/ReporteEstadoBadge.vue'

const reportes = ref([])
const detalle = ref(null)
const apelacion = ref('')
const error = ref('')
const ok = ref('')
const cargando = ref(true)
const abriendo = ref(false)
const enviando = ref(false)
const MOTIVOS = {
  contenido_inapropiado: 'Contenido inapropiado',
  estafa: 'Posible estafa',
  informacion_falsa: 'Información falsa',
  spam: 'Spam',
  otro: 'Otro',
}
const motivoTexto = (m) => MOTIVOS[m] || m

// Detalle en celulares: se oculta la lista; al volver se recupera la posición.
const tituloDetalle = ref(null)
let scrollLista = 0
async function mostrarDetalle() {
  if (!window.matchMedia('(min-width: 992px)').matches) {
    scrollLista = window.scrollY
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  await nextTick()
  tituloDetalle.value?.focus({ preventScroll: true })
}
async function volverAlListado() {
  detalle.value = null
  await nextTick()
  window.scrollTo({ top: scrollLista, behavior: 'instant' })
}

// «Atrás» en el celular vuelve del detalle al listado.
onBeforeRouteLeave((to, from) => {
  if (!detalle.value || window.matchMedia('(min-width: 992px)').matches || !esRetroceso(to, from)) return
  volverAlListado()
  return false
})

// El aviso está arriba del detalle: se trae a la vista al terminar una acción.
watch([ok, error], async ([o, e]) => {
  if (!detalle.value || !(o || e)) return
  await nextTick()
  const avisos = [...document.querySelectorAll('main [role=alert], main [role=status]')]
  avisos.find((a) => a.offsetParent)?.scrollIntoView({ block: 'center' })
})

const ACCIONES = {
  ninguna: 'Sin acción',
  advertencia: 'Advertencia',
  ocultar_evento: 'Evento ocultado',
  cancelar_evento: 'Evento cancelado',
  revertida: 'Acción revertida',
}

function fecha(f) {
  return new Date(f).toLocaleString('es-AR', { dateStyle: 'medium', timeStyle: 'short' })
}

async function cargar() {
  try {
    const { data } = await http.get('/reportes/de-mis-eventos')
    reportes.value = data.data
  } catch (err) {
    error.value = mensajeError(err, 'No se pudieron cargar los reportes')
  } finally {
    cargando.value = false
  }
}

async function abrir(r, recarga = false) {
  if (abriendo.value) return
  abriendo.value = true
  error.value = ''
  if (!recarga) {
    apelacion.value = ''
    ok.value = ''
  }
  try {
    const { data } = await http.get(`/reportes/${r.id}`)
    detalle.value = data.data
    if (!recarga) await mostrarDetalle()
  } catch (err) {
    error.value = mensajeError(err, 'No se pudo abrir el reporte')
  } finally {
    abriendo.value = false
  }
}

function puedeApelar(r) {
  return r.estado === 'resuelto' && !['ninguna', 'revertida'].includes(r.accion)
}

async function apelar() {
  if (enviando.value) return
  enviando.value = true
  error.value = ''
  ok.value = ''
  try {
    await http.post(`/reportes/${detalle.value.id}/apelar`, { mensaje: apelacion.value })
    apelacion.value = ''
    await abrir(detalle.value, true)
    await cargar()
    ok.value = 'Apelación enviada'
  } catch (err) {
    error.value = mensajeError(err, 'No se pudo enviar la apelación')
  } finally {
    enviando.value = false
  }
}

onMounted(cargar)
</script>

<template>
  <div class="container py-4 py-md-5">
    <h1 class="h3 fw-bold text-azul mb-4">Reportes sobre mis eventos</h1>
    <div v-if="error && !detalle" class="alert alert-danger" role="alert">{{ error }}</div>
    <p v-if="cargando" class="text-secondary">Cargando…</p>
    <p v-else-if="!reportes.length" class="text-secondary">No hay reportes sobre tus eventos.</p>

    <div class="row g-4">
      <div class="col-lg-5" :class="{ 'd-none d-lg-block': detalle }">
        <div class="list-group shadow-sm">
          <button
            v-for="r in reportes"
            :key="r.id"
            type="button"
            class="list-group-item list-group-item-action d-flex justify-content-between align-items-center"
            :class="{ active: detalle?.id === r.id }"
            @click="abrir(r)"
          >
            <span class="min-w-0 me-2">
              <strong>{{ r.evento_titulo }}</strong>
              <small class="d-block">{{ fecha(r.created_at) }}</small>
            </span>
            <ReporteEstadoBadge class="flex-shrink-0" :estado="r.estado" />
          </button>
        </div>
      </div>

      <div v-if="detalle" class="col-lg-7">
        <div class="card p-3 shadow-sm">
          <button type="button" class="btn btn-outline-secondary d-lg-none mb-3 align-self-start" @click="volverAlListado">← Volver al listado</button>
          <div v-if="error" class="alert alert-danger" role="alert">{{ error }}</div>
          <div v-if="ok" class="alert alert-success" role="status">{{ ok }}</div>
          <h2 ref="tituloDetalle" tabindex="-1" class="h5 fw-bold">{{ detalle.evento_titulo }}</h2>
          <p class="mb-1"><strong>Motivo:</strong> {{ motivoTexto(detalle.motivo) }}</p>
          <p class="mb-1" style="white-space: pre-line">{{ detalle.descripcion }}</p>
          <p class="mb-1"><strong>Acción aplicada:</strong> {{ ACCIONES[detalle.accion] }}</p>
          <p v-if="detalle.nota_admin" class="mb-3"><strong>Nota del administrador:</strong> {{ detalle.nota_admin }}</p>

          <h3 class="h6 fw-bold mt-2">Conversación</h3>
          <p v-if="!detalle.mensajes.length" class="small text-secondary">Sin mensajes.</p>
          <div v-for="m in detalle.mensajes" :key="m.id" class="border rounded p-2 mb-2" :class="m.autor_tipo === 'admin' ? 'bg-light' : ''">
            <small class="text-secondary">{{ m.autor_tipo === 'admin' ? 'Administrador' : 'Vos' }} · {{ fecha(m.created_at) }}</small>
            <div style="white-space: pre-line">{{ m.mensaje }}</div>
            <small v-if="m.canal_comunicacion" class="d-block text-azul fw-semibold">Canal de contacto: {{ m.canal_comunicacion }}</small>
          </div>

          <form v-if="puedeApelar(detalle)" class="mt-3" @submit.prevent="apelar">
            <label class="form-label small fw-semibold" for="apelacion">Apelar la acción aplicada</label>
            <textarea id="apelacion" v-model="apelacion" class="form-control mb-2" rows="3" minlength="10" maxlength="2000" required autocomplete="off" placeholder="Explicá por qué debería revertirse (mín. 10 caracteres)"></textarea>
            <button class="btn btn-azul" type="submit" :disabled="enviando">{{ enviando ? 'Enviando…' : 'Enviar apelación' }}</button>
          </form>
          <p v-else-if="detalle.estado === 'apelado'" class="small text-secondary mt-2 mb-0">Tu apelación está en revisión.</p>
        </div>
      </div>
    </div>
  </div>
</template>
