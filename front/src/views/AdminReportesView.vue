<script setup>
import { ref, onMounted, watch } from 'vue'
import { http, mensajeError } from '../services/api.js'
import ReporteEstadoBadge from '../components/ReporteEstadoBadge.vue'

const reportes = ref([])
const filtro = ref('')
const detalle = ref(null)
const error = ref('')
const ok = ref('')

const atencion = ref({ estado: 'resuelto', accion: 'ninguna', nota_admin: '' })
const respuesta = ref({ mensaje: '', canal_comunicacion: '' })

const ACCIONES = [
  { valor: 'ninguna', texto: 'Ninguna' },
  { valor: 'advertencia', texto: 'Advertencia al organizador' },
  { valor: 'ocultar_evento', texto: 'Ocultar evento (borrador)' },
  { valor: 'cancelar_evento', texto: 'Cancelar evento' },
  { valor: 'revertida', texto: 'Revertir acción previa' },
]

function fecha(f) {
  return new Date(f).toLocaleString('es-AR', { dateStyle: 'medium', timeStyle: 'short' })
}

async function cargar() {
  error.value = ''
  try {
    const { data } = await http.get('/admin/reportes', { params: filtro.value ? { estado: filtro.value } : {} })
    reportes.value = data.data
  } catch (err) {
    error.value = mensajeError(err, 'No se pudieron cargar los reportes')
  }
}

async function abrir(id) {
  error.value = ''
  ok.value = ''
  try {
    const { data } = await http.get(`/admin/reportes/${id}`)
    detalle.value = data.data
    atencion.value = {
      estado: data.data.estado === 'desestimado' ? 'desestimado' : 'resuelto',
      accion: 'ninguna',
      nota_admin: data.data.nota_admin || '',
    }
    respuesta.value = { mensaje: '', canal_comunicacion: '' }
  } catch (err) {
    error.value = mensajeError(err, 'No se pudo abrir el reporte')
  }
}

async function atender() {
  error.value = ''
  try {
    const estado = atencion.value.estado
    const accion = estado === 'desestimado' ? 'ninguna' : atencion.value.accion
    await http.patch(`/admin/reportes/${detalle.value.id}`, { ...atencion.value, accion })
    ok.value = 'Reporte actualizado'
    await Promise.all([abrir(detalle.value.id), cargar()])
  } catch (err) {
    error.value = mensajeError(err, 'No se pudo atender el reporte')
  }
}

async function responder() {
  error.value = ''
  try {
    await http.post(`/admin/reportes/${detalle.value.id}/mensajes`, respuesta.value)
    ok.value = 'Respuesta enviada'
    await abrir(detalle.value.id)
  } catch (err) {
    error.value = mensajeError(err, 'No se pudo enviar la respuesta')
  }
}

async function eliminar() {
  if (!window.confirm('¿Eliminar este reporte definitivamente?')) return
  try {
    await http.delete(`/admin/reportes/${detalle.value.id}`)
    detalle.value = null
    await cargar()
  } catch (err) {
    error.value = mensajeError(err, 'No se pudo eliminar el reporte')
  }
}

watch(filtro, cargar)
onMounted(cargar)
</script>

<template>
  <div class="container py-5">
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
      <h1 class="h3 fw-bold text-azul mb-0">Administración · Reportes</h1>
      <select v-model="filtro" class="form-select w-auto">
        <option value="">Todos</option>
        <option value="pendiente">Pendientes</option>
        <option value="apelado">Apelados</option>
        <option value="resuelto">Resueltos</option>
        <option value="desestimado">Desestimados</option>
      </select>
    </div>
    <div v-if="error" class="alert alert-danger">{{ error }}</div>
    <div v-if="ok" class="alert alert-success">{{ ok }}</div>

    <div class="row g-4">
      <div class="col-lg-5">
        <p v-if="!reportes.length" class="text-secondary">No hay reportes.</p>
        <div class="list-group shadow-sm">
          <button
            v-for="r in reportes"
            :key="r.id"
            type="button"
            class="list-group-item list-group-item-action d-flex justify-content-between align-items-center"
            :class="{ active: detalle?.id === r.id }"
            @click="abrir(r.id)"
          >
            <span>
              <strong>{{ r.evento_titulo }}</strong>
              <small class="d-block">{{ r.motivo }} · {{ fecha(r.created_at) }}</small>
            </span>
            <ReporteEstadoBadge :estado="r.estado" />
          </button>
        </div>
      </div>

      <div v-if="detalle" class="col-lg-7">
        <div class="card p-3 shadow-sm">
          <div class="d-flex justify-content-between align-items-start">
            <h2 class="h5 fw-bold">{{ detalle.evento_titulo }}</h2>
            <ReporteEstadoBadge :estado="detalle.estado" />
          </div>
          <p class="small text-secondary mb-2">
            Evento: {{ detalle.evento_estado }} · Organizador: {{ detalle.organizador_email }} ·
            Reportante: {{ detalle.reportante_email || detalle.reportante_contacto || 'anónimo' }}
          </p>
          <p class="mb-1"><strong>Motivo:</strong> {{ detalle.motivo }}</p>
          <p style="white-space: pre-line">{{ detalle.descripcion }}</p>

          <h3 class="h6 fw-bold">Atender</h3>
          <form class="mb-3" @submit.prevent="atender">
            <div class="row g-2 mb-2">
              <div class="col-sm-6">
                <select v-model="atencion.estado" class="form-select">
                  <option value="resuelto">Resuelto</option>
                  <option value="desestimado">Desestimado</option>
                </select>
              </div>
              <div class="col-sm-6">
                <select v-model="atencion.accion" class="form-select" :disabled="atencion.estado === 'desestimado'">
                  <option v-for="a in ACCIONES" :key="a.valor" :value="a.valor">{{ a.texto }}</option>
                </select>
              </div>
            </div>
            <textarea v-model="atencion.nota_admin" class="form-control mb-2" rows="2" maxlength="2000" placeholder="Nota (visible para el organizador)"></textarea>
            <button class="btn btn-azul" type="submit">Guardar</button>
          </form>

          <h3 class="h6 fw-bold">Conversación</h3>
          <p v-if="!detalle.mensajes.length" class="small text-secondary">Sin mensajes.</p>
          <div v-for="m in detalle.mensajes" :key="m.id" class="border rounded p-2 mb-2" :class="m.autor_tipo === 'admin' ? 'bg-light' : ''">
            <small class="text-secondary">{{ m.autor_tipo === 'admin' ? 'Administrador' : 'Organizador' }} · {{ fecha(m.created_at) }}</small>
            <div style="white-space: pre-line">{{ m.mensaje }}</div>
            <small v-if="m.canal_comunicacion" class="d-block text-azul fw-semibold">Canal: {{ m.canal_comunicacion }}</small>
          </div>
          <form class="mt-2" @submit.prevent="responder">
            <textarea v-model="respuesta.mensaje" class="form-control mb-2" rows="3" maxlength="2000" required placeholder="Responder al organizador"></textarea>
            <input v-model="respuesta.canal_comunicacion" class="form-control mb-2" maxlength="255" placeholder="Canal de comunicación (opcional, ej. email o WhatsApp)" />
            <button class="btn btn-azul" type="submit">Enviar respuesta</button>
          </form>

          <button class="btn btn-sm btn-outline-danger align-self-start mt-3" type="button" @click="eliminar">Eliminar reporte</button>
        </div>
      </div>
    </div>
  </div>
</template>
