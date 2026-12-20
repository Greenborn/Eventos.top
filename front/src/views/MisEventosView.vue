<script setup>
import { ref, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import { http, mensajeError } from '../services/api.js'
import EstadoBadge from '../components/EstadoBadge.vue'

const misEventos = ref([])
const invitaciones = ref([])
const cargando = ref(true)
const error = ref('')
const respondiendo = ref([]) // ids de invitaciones en curso

function formatearFecha(f) {
  return new Date(f).toLocaleString('es-AR', { dateStyle: 'medium', timeStyle: 'short' })
}

async function cargar() {
  cargando.value = true
  error.value = ''
  try {
    const [m, i] = await Promise.all([http.get('/eventos/mios'), http.get('/eventos/invitaciones/mias')])
    misEventos.value = m.data.data
    invitaciones.value = i.data.data
  } catch (err) {
    error.value = mensajeError(err, 'No se pudieron cargar tus eventos')
  } finally {
    cargando.value = false
  }
}

async function responder(inv, estado) {
  if (respondiendo.value.includes(inv.id)) return
  respondiendo.value.push(inv.id)
  error.value = ''
  try {
    await http.patch(`/eventos/invitaciones/${inv.id}`, { estado })
    inv.estado = estado
  } catch (err) {
    error.value = mensajeError(err, 'No se pudo actualizar la invitación')
  } finally {
    respondiendo.value = respondiendo.value.filter((id) => id !== inv.id)
  }
}

onMounted(cargar)
</script>

<template>
  <div class="container py-4 py-md-5">
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
      <h1 class="h3 fw-bold text-azul mb-0">Mis eventos</h1>
      <RouterLink class="btn btn-azul" to="/eventos/nuevo">+ Crear evento</RouterLink>
    </div>

    <div v-if="error" class="alert alert-danger">{{ error }}</div>
    <p v-if="cargando" class="text-secondary">Cargando…</p>

    <!-- Eventos que organizo -->
    <section class="mb-5">
      <h2 class="h5 fw-bold mb-3">Organizo</h2>
      <p v-if="!cargando && !misEventos.length" class="text-secondary">Todavía no creaste ningún evento.</p>
      <div class="list-group shadow-sm">
        <RouterLink
          v-for="ev in misEventos"
          :key="ev.id"
          :to="`/eventos/${ev.id}`"
          class="list-group-item list-group-item-action d-flex justify-content-between align-items-center"
        >
          <span class="min-w-0 me-2">
            <strong>{{ ev.titulo }}</strong>
            <small class="d-block text-secondary">{{ formatearFecha(ev.fecha_inicio) }} · {{ ev.ciudad || 'Sin ciudad' }}</small>
          </span>
          <EstadoBadge class="flex-shrink-0" :estado="ev.estado" />
        </RouterLink>
      </div>
    </section>

    <!-- Invitaciones recibidas -->
    <section>
      <h2 class="h5 fw-bold mb-3">Mis invitaciones</h2>
      <p v-if="!cargando && !invitaciones.length" class="text-secondary">No tenés invitaciones por ahora.</p>
      <div class="list-group shadow-sm">
        <div v-for="inv in invitaciones" :key="inv.id" class="list-group-item">
          <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div class="min-w-0">
              <RouterLink :to="`/eventos/${inv.event_id}`" class="fw-bold text-decoration-none enlace-tactil">{{ inv.titulo }}</RouterLink>
              <small class="d-block text-secondary">{{ formatearFecha(inv.fecha_inicio) }} · {{ inv.ciudad || inv.lugar_nombre || '' }}</small>
            </div>
            <div class="d-flex flex-wrap align-items-center gap-2">
              <EstadoBadge :estado="inv.estado" />
              <button v-if="inv.estado !== 'aceptada'" class="btn btn-azul" type="button" :disabled="respondiendo.includes(inv.id)" @click="responder(inv, 'aceptada')">Aceptar</button>
              <button v-if="inv.estado !== 'cancelada'" class="btn btn-outline-danger" type="button" :disabled="respondiendo.includes(inv.id)" @click="responder(inv, 'cancelada')">Cancelar</button>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
