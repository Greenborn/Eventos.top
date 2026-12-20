<script setup>
import { ref, nextTick, onMounted, watch } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import { http, mensajeError } from '../services/api.js'
import { esRetroceso } from '../services/navegacion.js'
import ReporteEstadoBadge from '../components/ReporteEstadoBadge.vue'

const reportes = ref([])
const filtro = ref('')
const detalle = ref(null)
const error = ref('')
const ok = ref('')
const abriendo = ref(false)
const guardando = ref(false)
const respondiendo = ref(false)
const eliminando = ref(false)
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

async function abrir(id, recarga = false) {
  if (abriendo.value) return
  abriendo.value = true
  error.value = ''
  if (!recarga) ok.value = ''
  try {
    const { data } = await http.get(`/admin/reportes/${id}`)
    detalle.value = data.data
    atencion.value = {
      estado: data.data.estado === 'desestimado' ? 'desestimado' : 'resuelto',
      accion: 'ninguna',
      nota_admin: data.data.nota_admin || '',
    }
    respuesta.value = { mensaje: '', canal_comunicacion: '' }
    if (!recarga) await mostrarDetalle()
  } catch (err) {
    error.value = mensajeError(err, 'No se pudo abrir el reporte')
  } finally {
    abriendo.value = false
  }
}

async function atender() {
  if (guardando.value) return
  guardando.value = true
  error.value = ''
  ok.value = ''
  try {
    const estado = atencion.value.estado
    const accion = estado === 'desestimado' ? 'ninguna' : atencion.value.accion
    await http.patch(`/admin/reportes/${detalle.value.id}`, { ...atencion.value, accion })
    await Promise.all([abrir(detalle.value.id, true), cargar()])
    ok.value = 'Reporte actualizado'
  } catch (err) {
    error.value = mensajeError(err, 'No se pudo atender el reporte')
  } finally {
    guardando.value = false
  }
}

async function responder() {
  if (respondiendo.value) return
  respondiendo.value = true
  error.value = ''
  ok.value = ''
  try {
    await http.post(`/admin/reportes/${detalle.value.id}/mensajes`, respuesta.value)
    await abrir(detalle.value.id, true)
    ok.value = 'Respuesta enviada'
  } catch (err) {
    error.value = mensajeError(err, 'No se pudo enviar la respuesta')
  } finally {
    respondiendo.value = false
  }
}

async function eliminar() {
  if (eliminando.value || !window.confirm('¿Eliminar este reporte definitivamente?')) return
  eliminando.value = true
  error.value = ''
  try {
    await http.delete(`/admin/reportes/${detalle.value.id}`)
    await cargar()
    await volverAlListado()
    ok.value = 'Reporte eliminado'
  } catch (err) {
    error.value = mensajeError(err, 'No se pudo eliminar el reporte')
  } finally {
    eliminando.value = false
  }
}

watch(filtro, cargar)
onMounted(cargar)
</script>

<template>
  <div class="container py-4 py-md-5">
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
      <h1 class="h3 fw-bold text-azul mb-0">Administración · Reportes</h1>
      <label class="visually-hidden" for="filtro">Filtrar por estado</label>
      <select id="filtro" v-model="filtro" class="form-select w-auto">
        <option value="">Todos</option>
        <option value="pendiente">Pendientes</option>
        <option value="apelado">Apelados</option>
        <option value="resuelto">Resueltos</option>
        <option value="desestimado">Desestimados</option>
      </select>
    </div>
    <div v-if="!detalle">
      <div v-if="error" class="alert alert-danger" role="alert">{{ error }}</div>
      <div v-if="ok" class="alert alert-success" role="status">{{ ok }}</div>
    </div>

    <div class="row g-4">
      <div class="col-lg-5" :class="{ 'd-none d-lg-block': detalle }">
        <div v-if="detalle" class="d-none d-lg-block">
          <div v-if="error" class="alert alert-danger" role="alert">{{ error }}</div>
          <div v-if="ok" class="alert alert-success" role="status">{{ ok }}</div>
        </div>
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
            <span class="min-w-0 me-2">
              <strong>{{ r.evento_titulo }}</strong>
              <small class="d-block">{{ motivoTexto(r.motivo) }} · {{ fecha(r.created_at) }}</small>
            </span>
            <ReporteEstadoBadge class="flex-shrink-0" :estado="r.estado" />
          </button>
        </div>
      </div>

      <div v-if="detalle" class="col-lg-7">
        <div class="card p-3 shadow-sm">
          <button type="button" class="btn btn-outline-secondary d-lg-none mb-3 align-self-start" @click="volverAlListado">← Volver al listado</button>
          <div v-if="error" class="alert alert-danger d-lg-none" role="alert">{{ error }}</div>
          <div v-if="ok" class="alert alert-success d-lg-none" role="status">{{ ok }}</div>
          <div class="d-flex justify-content-between align-items-start gap-2">
            <h2 ref="tituloDetalle" tabindex="-1" class="h5 fw-bold min-w-0">{{ detalle.evento_titulo }}</h2>
            <ReporteEstadoBadge :estado="detalle.estado" />
          </div>
          <p class="small text-secondary mb-2">
            Evento: {{ detalle.evento_estado }} · Organizador: {{ detalle.organizador_email }} ·
            Reportante: {{ detalle.reportante_email || detalle.reportante_contacto || 'anónimo' }}
          </p>
          <p class="mb-1"><strong>Motivo:</strong> {{ motivoTexto(detalle.motivo) }}</p>
          <p style="white-space: pre-line">{{ detalle.descripcion }}</p>

          <h3 class="h6 fw-bold">Atender</h3>
          <form class="mb-3" @submit.prevent="atender">
            <div class="row g-2 mb-2">
              <div class="col-sm-6">
                <label class="visually-hidden" for="at-estado">Resultado</label>
                <select id="at-estado" v-model="atencion.estado" class="form-select">
                  <option value="resuelto">Resuelto</option>
                  <option value="desestimado">Desestimado</option>
                </select>
              </div>
              <div class="col-sm-6">
                <label class="visually-hidden" for="at-accion">Acción sobre el evento</label>
                <select id="at-accion" v-model="atencion.accion" class="form-select" :disabled="atencion.estado === 'desestimado'">
                  <option v-for="a in ACCIONES" :key="a.valor" :value="a.valor">{{ a.texto }}</option>
                </select>
              </div>
            </div>
            <label class="visually-hidden" for="at-nota">Nota para el organizador</label>
            <textarea id="at-nota" v-model="atencion.nota_admin" class="form-control mb-2" rows="2" maxlength="2000" autocomplete="off" placeholder="Nota (visible para el organizador)"></textarea>
            <button class="btn btn-azul" type="submit" :disabled="guardando">{{ guardando ? 'Guardando…' : 'Guardar' }}</button>
          </form>

          <h3 class="h6 fw-bold">Conversación</h3>
          <p v-if="!detalle.mensajes.length" class="small text-secondary">Sin mensajes.</p>
          <div v-for="m in detalle.mensajes" :key="m.id" class="border rounded p-2 mb-2" :class="m.autor_tipo === 'admin' ? 'bg-light' : ''">
            <small class="text-secondary">{{ m.autor_tipo === 'admin' ? 'Administrador' : 'Organizador' }} · {{ fecha(m.created_at) }}</small>
            <div style="white-space: pre-line">{{ m.mensaje }}</div>
            <small v-if="m.canal_comunicacion" class="d-block text-azul fw-semibold">Canal: {{ m.canal_comunicacion }}</small>
          </div>
          <form class="mt-2" @submit.prevent="responder">
            <label class="visually-hidden" for="resp-mensaje">Respuesta al organizador</label>
            <textarea id="resp-mensaje" v-model="respuesta.mensaje" class="form-control mb-2" rows="3" maxlength="2000" required autocomplete="off" placeholder="Responder al organizador"></textarea>
            <label class="visually-hidden" for="resp-canal">Canal de comunicación</label>
            <input id="resp-canal" v-model="respuesta.canal_comunicacion" class="form-control mb-2" maxlength="255" autocomplete="off" enterkeyhint="send" placeholder="Canal de comunicación (opcional, ej. email o WhatsApp)" />
            <button class="btn btn-azul" type="submit" :disabled="respondiendo">{{ respondiendo ? 'Enviando…' : 'Enviar respuesta' }}</button>
          </form>

          <button class="btn btn-outline-danger align-self-start mt-3" type="button" :disabled="eliminando" @click="eliminar">Eliminar reporte</button>
        </div>
      </div>
    </div>
  </div>
</template>
