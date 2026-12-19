<script setup>
import { ref, onMounted } from 'vue'
import { http, mensajeError } from '../services/api.js'
import ReporteEstadoBadge from '../components/ReporteEstadoBadge.vue'

const reportes = ref([])
const detalle = ref(null)
const apelacion = ref('')
const error = ref('')
const cargando = ref(true)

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

async function abrir(r) {
  error.value = ''
  apelacion.value = ''
  try {
    const { data } = await http.get(`/reportes/${r.id}`)
    detalle.value = data.data
  } catch (err) {
    error.value = mensajeError(err, 'No se pudo abrir el reporte')
  }
}

function puedeApelar(r) {
  return r.estado === 'resuelto' && !['ninguna', 'revertida'].includes(r.accion)
}

async function apelar() {
  error.value = ''
  try {
    await http.post(`/reportes/${detalle.value.id}/apelar`, { mensaje: apelacion.value })
    await abrir(detalle.value)
    await cargar()
  } catch (err) {
    error.value = mensajeError(err, 'No se pudo enviar la apelación')
  }
}

onMounted(cargar)
</script>

<template>
  <div class="container py-5">
    <h1 class="h3 fw-bold text-azul mb-4">Reportes sobre mis eventos</h1>
    <div v-if="error" class="alert alert-danger">{{ error }}</div>
    <p v-if="cargando" class="text-secondary">Cargando…</p>
    <p v-else-if="!reportes.length" class="text-secondary">No hay reportes sobre tus eventos.</p>

    <div class="row g-4">
      <div class="col-lg-5">
        <div class="list-group shadow-sm">
          <button
            v-for="r in reportes"
            :key="r.id"
            type="button"
            class="list-group-item list-group-item-action d-flex justify-content-between align-items-center"
            :class="{ active: detalle?.id === r.id }"
            @click="abrir(r)"
          >
            <span>
              <strong>{{ r.evento_titulo }}</strong>
              <small class="d-block">{{ fecha(r.created_at) }}</small>
            </span>
            <ReporteEstadoBadge :estado="r.estado" />
          </button>
        </div>
      </div>

      <div v-if="detalle" class="col-lg-7">
        <div class="card p-3 shadow-sm">
          <h2 class="h5 fw-bold">{{ detalle.evento_titulo }}</h2>
          <p class="mb-1"><strong>Motivo:</strong> {{ detalle.motivo }}</p>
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
            <label class="form-label small fw-semibold">Apelar la acción aplicada</label>
            <textarea v-model="apelacion" class="form-control mb-2" rows="3" maxlength="2000" required placeholder="Explicá por qué debería revertirse (mín. 10 caracteres)"></textarea>
            <button class="btn btn-azul" type="submit">Enviar apelación</button>
          </form>
          <p v-else-if="detalle.estado === 'apelado'" class="small text-secondary mt-2 mb-0">Tu apelación está en revisión.</p>
        </div>
      </div>
    </div>
  </div>
</template>
