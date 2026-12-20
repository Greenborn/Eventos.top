<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import { http, mensajeError } from '../services/api.js'
import EstadoBadge from '../components/EstadoBadge.vue'
import GaleriaFotos from '../components/GaleriaFotos.vue'
import CompartirBotones from '../components/CompartirBotones.vue'
import MapaEvento from '../components/MapaEvento.vue'

const route = useRoute()
const eventoId = Number(route.params.id)

const evento = ref(null)
const miInvitacion = ref(null)
const emailNuevo = ref('')
const nombreNuevo = ref('')
const mensajeNuevo = ref('')
const error = ref('')
const mensaje = ref('')
const cargando = ref(true)
const invitando = ref(false)
const errorInvitar = ref('')
const respondiendo = ref(false)

const esOrganizador = computed(() => Boolean(evento.value?.es_organizador))
const tieneUbicacion = computed(() => evento.value?.lat != null && evento.value?.lng != null)
const invitaciones = computed(() => evento.value?.invitaciones || [])
const contadores = computed(() => ({
  aceptada: invitaciones.value.filter((i) => i.estado === 'aceptada').length,
  cancelada: invitaciones.value.filter((i) => i.estado === 'cancelada').length,
  pendiente: invitaciones.value.filter((i) => i.estado === 'pendiente').length,
}))

// Enlace único de la invitación (rutas con hash).
function urlInvitacion(inv) {
  return `${window.location.origin}${window.location.pathname}#/invitacion/${inv.token}`
}

function textoInvitacion(inv) {
  const saludo = inv.nombre ? `Hola ${inv.nombre}! ` : ''
  return `${saludo}${inv.mensaje || 'Te invito a'} — ${evento.value.titulo}`
}

function formatearFecha(f) {
  return f ? new Date(f).toLocaleString('es-AR', { dateStyle: 'full', timeStyle: 'short' }) : ''
}

async function cargar(silencioso = false) {
  if (!silencioso) cargando.value = true
  error.value = ''
  try {
    const { data } = await http.get(`/eventos/gestion/${eventoId}`)
    evento.value = data.data
    if (!esOrganizador.value) {
      const { data: mias } = await http.get('/eventos/invitaciones/mias')
      miInvitacion.value = mias.data.find((i) => i.event_id === eventoId) || null
    }
  } catch (err) {
    error.value = mensajeError(err, 'No se pudo cargar el evento')
  } finally {
    cargando.value = false
  }
}

async function invitar() {
  if (invitando.value) return
  errorInvitar.value = ''
  mensaje.value = ''
  invitando.value = true
  try {
    await http.post(`/eventos/${eventoId}/invitaciones`, {
      email: emailNuevo.value,
      nombre: nombreNuevo.value,
      mensaje: mensajeNuevo.value,
    })
    mensaje.value = 'Invitación creada. Compartila con los botones de la lista.'
    emailNuevo.value = ''
    nombreNuevo.value = ''
    mensajeNuevo.value = ''
    await cargar(true) // sin desmontar la vista
  } catch (err) {
    errorInvitar.value = mensajeError(err, 'No se pudo enviar la invitación')
  } finally {
    invitando.value = false
  }
}

async function responder(estado) {
  if (respondiendo.value) return
  respondiendo.value = true
  error.value = ''
  try {
    await http.patch(`/eventos/invitaciones/${miInvitacion.value.id}`, { estado })
    miInvitacion.value.estado = estado
  } catch (err) {
    error.value = mensajeError(err, 'No se pudo actualizar tu invitación')
  } finally {
    respondiendo.value = false
  }
}

onMounted(() => cargar())
</script>

<template>
  <div class="container px-3 px-md-4 py-4 py-md-5">
    <div v-if="cargando" class="text-secondary">Cargando…</div>
    <div v-else-if="error && !evento" class="alert alert-danger">{{ error }}</div>

    <template v-else-if="evento">
      <RouterLink to="/mis-eventos" class="small enlace-tactil">← Mis eventos</RouterLink>
      <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mt-2 mb-4">
        <div class="min-w-0">
          <h1 class="h3 fw-bold text-azul mb-1">{{ evento.titulo }}</h1>
          <p class="text-secondary mb-0">
            {{ formatearFecha(evento.fecha_inicio) }}
            <span v-if="evento.lugar_nombre"> · {{ evento.lugar_nombre }}</span>
            <span v-if="evento.ciudad"> · {{ evento.ciudad }}</span>
          </p>
        </div>
        <span class="badge bg-azul">{{ esOrganizador ? 'Organizador' : 'Asistente' }}</span>
      </div>

      <div v-if="error" class="alert alert-danger" role="alert">{{ error }}</div>

      <p v-if="evento.descripcion" class="mb-4" style="white-space: pre-line">{{ evento.descripcion }}</p>

      <!-- Ubicación del evento en el mapa -->
      <section v-if="tieneUbicacion" class="card border-0 shadow-sm p-3 p-md-4 mb-4">
        <h2 class="h5 fw-bold text-azul mb-3">Ubicación</h2>
        <MapaEvento :evento="evento" />
      </section>

      <!-- Organizador: invitaciones y estados -->
      <section v-if="esOrganizador" class="card border-0 shadow-sm p-3 p-md-4 mb-4">
        <h2 class="h5 fw-bold text-azul">Invitaciones</h2>
        <p class="small text-secondary mb-3">
          Aceptadas: <strong>{{ contadores.aceptada }}</strong> ·
          Pendientes: <strong>{{ contadores.pendiente }}</strong> ·
          Canceladas: <strong>{{ contadores.cancelada }}</strong>
        </p>
        <form class="row g-2 mb-3" @submit.prevent="invitar">
          <div class="col-md-6">
            <label for="inv-nombre" class="form-label small mb-1">Nombre del invitado (opcional)</label>
            <input id="inv-nombre" v-model="nombreNuevo" class="form-control" maxlength="120" autocomplete="off" enterkeyhint="next" />
          </div>
          <div class="col-md-6">
            <label for="inv-email" class="form-label small mb-1">Email (opcional si indicás nombre)</label>
            <input id="inv-email" v-model="emailNuevo" type="email" inputmode="email" class="form-control" autocomplete="off" autocapitalize="none" enterkeyhint="next" />
          </div>
          <div class="col-12">
            <label for="inv-mensaje" class="form-label small mb-1">Mensaje personal (opcional)</label>
            <textarea id="inv-mensaje" v-model="mensajeNuevo" class="form-control" rows="2" maxlength="1000" autocomplete="off" enterkeyhint="send"></textarea>
          </div>
          <div class="col-12">
            <button class="btn btn-azul" type="submit" :disabled="invitando || (!emailNuevo && !nombreNuevo)">{{ invitando ? 'Creando…' : 'Crear invitación' }}</button>
          </div>
          <div v-if="errorInvitar" class="col-12"><div class="alert alert-danger py-2 mb-0" role="alert">{{ errorInvitar }}</div></div>
          <div v-if="mensaje" class="col-12"><div class="alert alert-success py-2 mb-0" role="status">{{ mensaje }}</div></div>
        </form>
        <ul class="list-group">
          <li v-for="inv in invitaciones" :key="inv.id" class="list-group-item">
            <div class="d-flex justify-content-between align-items-center gap-2 mb-2">
              <span class="min-w-0">
                <strong>{{ inv.nombre || inv.email }}</strong>
                <small v-if="inv.nombre && inv.email" class="text-secondary"> · {{ inv.email }}</small>
              </span>
              <EstadoBadge class="flex-shrink-0" :estado="inv.estado" />
            </div>
            <CompartirBotones :url="urlInvitacion(inv)" :texto="textoInvitacion(inv)" />
          </li>
          <li v-if="!invitaciones.length" class="list-group-item text-secondary">Todavía no invitaste a nadie.</li>
        </ul>
      </section>

      <!-- Asistente: mi invitación -->
      <section v-else class="card border-0 shadow-sm p-3 p-md-4 mb-4">
        <h2 class="h5 fw-bold text-azul">Tu invitación</h2>
        <template v-if="miInvitacion">
          <div class="d-flex flex-wrap align-items-center gap-2">
            <EstadoBadge :estado="miInvitacion.estado" />
            <button v-if="miInvitacion.estado !== 'aceptada'" class="btn btn-azul" type="button" :disabled="respondiendo" @click="responder('aceptada')">Aceptar</button>
            <button v-if="miInvitacion.estado !== 'cancelada'" class="btn btn-outline-danger" type="button" :disabled="respondiendo" @click="responder('cancelada')">Cancelar</button>
          </div>
        </template>
        <p v-else class="text-secondary mb-0">No tenés una invitación para este evento. Podés ver la galería si fuiste invitado y aceptaste.</p>
      </section>

      <!-- Galería: organizador y asistentes -->
      <GaleriaFotos :evento-id="eventoId" :es-organizador="esOrganizador" />
    </template>
  </div>
</template>
