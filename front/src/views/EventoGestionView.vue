<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import { MapViewerComponent } from '@greenborn/vue-greenborn-map-viewer'
import { http, mensajeError } from '../services/api.js'
import EstadoBadge from '../components/EstadoBadge.vue'
import GaleriaFotos from '../components/GaleriaFotos.vue'
import CompartirBotones from '../components/CompartirBotones.vue'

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

const esOrganizador = computed(() => Boolean(evento.value?.es_organizador))
const tieneUbicacion = computed(() => evento.value?.lat != null && evento.value?.lng != null)
const puntosMapa = computed(() =>
  tieneUbicacion.value
    ? [{
        id: evento.value.id,
        lat: Number(evento.value.lat),
        lng: Number(evento.value.lng),
        nombre: evento.value.titulo,
        subtitulo: evento.value.lugar_nombre || '',
        descripcion: evento.value.direccion || '',
        popup: true,
      }]
    : []
)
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

async function cargar() {
  cargando.value = true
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
  error.value = ''
  mensaje.value = ''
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
    await cargar()
  } catch (err) {
    error.value = mensajeError(err, 'No se pudo enviar la invitación')
  }
}

async function responder(estado) {
  try {
    await http.patch(`/eventos/invitaciones/${miInvitacion.value.id}`, { estado })
    miInvitacion.value.estado = estado
  } catch (err) {
    error.value = mensajeError(err, 'No se pudo actualizar tu invitación')
  }
}

onMounted(cargar)
</script>

<template>
  <div class="container py-5">
    <div v-if="cargando" class="text-secondary">Cargando…</div>
    <div v-else-if="error && !evento" class="alert alert-danger">{{ error }}</div>

    <template v-else-if="evento">
      <RouterLink to="/mis-eventos" class="small">← Mis eventos</RouterLink>
      <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mt-2 mb-4">
        <div>
          <h1 class="h3 fw-bold text-azul mb-1">{{ evento.titulo }}</h1>
          <p class="text-secondary mb-0">
            {{ formatearFecha(evento.fecha_inicio) }}
            <span v-if="evento.lugar_nombre"> · {{ evento.lugar_nombre }}</span>
            <span v-if="evento.ciudad"> · {{ evento.ciudad }}</span>
          </p>
        </div>
        <span class="badge bg-azul">{{ esOrganizador ? 'Organizador' : 'Asistente' }}</span>
      </div>

      <div v-if="error" class="alert alert-danger">{{ error }}</div>
      <div v-if="mensaje" class="alert alert-success">{{ mensaje }}</div>

      <p v-if="evento.descripcion" class="mb-4">{{ evento.descripcion }}</p>

      <!-- Ubicación del evento en el mapa -->
      <section v-if="tieneUbicacion" class="card border-0 shadow-sm p-4 mb-4">
        <h2 class="h5 fw-bold text-azul mb-3">Ubicación</h2>
        <MapViewerComponent
          :puntos="puntosMapa"
          :centro="[Number(evento.lat), Number(evento.lng)]"
          :zoom="15"
          altura="300px"
          label-accesibilidad="Ubicación del evento"
        />
      </section>

      <!-- Organizador: invitaciones y estados -->
      <section v-if="esOrganizador" class="card border-0 shadow-sm p-4 mb-4">
        <h2 class="h5 fw-bold text-azul">Invitaciones</h2>
        <p class="small text-secondary mb-3">
          Aceptadas: <strong>{{ contadores.aceptada }}</strong> ·
          Pendientes: <strong>{{ contadores.pendiente }}</strong> ·
          Canceladas: <strong>{{ contadores.cancelada }}</strong>
        </p>
        <form class="row g-2 mb-3" @submit.prevent="invitar">
          <div class="col-md-6">
            <input v-model="nombreNuevo" class="form-control" maxlength="120" placeholder="Nombre del invitado (opcional)" />
          </div>
          <div class="col-md-6">
            <input v-model="emailNuevo" type="email" class="form-control" placeholder="Email (opcional si indicás nombre)" />
          </div>
          <div class="col-12">
            <textarea v-model="mensajeNuevo" class="form-control" rows="2" maxlength="1000" placeholder="Mensaje personal (opcional)"></textarea>
          </div>
          <div class="col-12">
            <button class="btn btn-azul" type="submit" :disabled="!emailNuevo && !nombreNuevo">Crear invitación</button>
          </div>
        </form>
        <ul class="list-group">
          <li v-for="inv in invitaciones" :key="inv.id" class="list-group-item">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <span>
                <strong>{{ inv.nombre || inv.email }}</strong>
                <small v-if="inv.nombre && inv.email" class="text-secondary"> · {{ inv.email }}</small>
              </span>
              <EstadoBadge :estado="inv.estado" />
            </div>
            <CompartirBotones :url="urlInvitacion(inv)" :texto="textoInvitacion(inv)" />
          </li>
          <li v-if="!invitaciones.length" class="list-group-item text-secondary">Todavía no invitaste a nadie.</li>
        </ul>
      </section>

      <!-- Asistente: mi invitación -->
      <section v-else class="card border-0 shadow-sm p-4 mb-4">
        <h2 class="h5 fw-bold text-azul">Tu invitación</h2>
        <template v-if="miInvitacion">
          <div class="d-flex flex-wrap align-items-center gap-2">
            <EstadoBadge :estado="miInvitacion.estado" />
            <button v-if="miInvitacion.estado !== 'aceptada'" class="btn btn-sm btn-azul" type="button" @click="responder('aceptada')">Aceptar</button>
            <button v-if="miInvitacion.estado !== 'cancelada'" class="btn btn-sm btn-outline-danger" type="button" @click="responder('cancelada')">Cancelar</button>
          </div>
        </template>
        <p v-else class="text-secondary mb-0">No tenés una invitación para este evento. Podés ver la galería si fuiste invitado y aceptaste.</p>
      </section>

      <!-- Galería: organizador y asistentes -->
      <GaleriaFotos :evento-id="eventoId" :es-organizador="esOrganizador" />
    </template>
  </div>
</template>
