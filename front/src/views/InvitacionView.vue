<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { http, mensajeError } from '../services/api.js'
import { useSesion, useSsoAuth } from '../services/sso.js'

const route = useRoute()
const router = useRouter()
const sso = useSsoAuth()
const estaLogueado = useSesion()

const inv = ref(null)
const error = ref('')
const hecho = ref('')

function formatearFecha(f) {
  return f ? new Date(f).toLocaleString('es-AR', { dateStyle: 'full', timeStyle: 'short' }) : ''
}

async function responder(estado) {
  error.value = ''
  try {
    const { data } = await http.post(`/eventos/invitaciones/token/${route.params.token}/responder`, { estado })
    if (estado === 'aceptada') router.push(`/eventos/${data.data.event_id}`)
    else hecho.value = 'Rechazaste la invitación.'
  } catch (err) {
    error.value = mensajeError(err, 'No se pudo responder la invitación')
  }
}

onMounted(async () => {
  try {
    const { data } = await http.get(`/eventos/invitaciones/token/${route.params.token}`)
    inv.value = data.data
  } catch (err) {
    error.value = mensajeError(err, 'Invitación no encontrada')
  }
})
</script>

<template>
  <div class="container py-5" style="max-width: 700px">
    <div v-if="error" class="alert alert-danger">{{ error }}</div>
    <div v-if="hecho" class="alert alert-secondary">{{ hecho }}</div>
    <div v-if="inv" class="card shadow-sm p-4">
      <p class="text-secondary mb-1">{{ inv.nombre ? `Hola ${inv.nombre}, estás invitado/a a` : 'Estás invitado/a a' }}</p>
      <h1 class="h3 fw-bold text-azul">{{ inv.titulo }}</h1>
      <p class="text-secondary">
        {{ formatearFecha(inv.fecha_inicio) }}
        <span v-if="inv.lugar_nombre"> · {{ inv.lugar_nombre }}</span>
        <span v-if="inv.ciudad"> · {{ inv.ciudad }}</span>
      </p>
      <blockquote v-if="inv.mensaje" class="border-start border-3 ps-3 fst-italic" style="white-space: pre-line">{{ inv.mensaje }}</blockquote>
      <p v-if="inv.descripcion" style="white-space: pre-line">{{ inv.descripcion }}</p>

      <div v-if="!hecho" class="d-flex flex-wrap gap-2 mt-2">
        <template v-if="estaLogueado">
          <button class="btn btn-azul" type="button" @click="responder('aceptada')">Aceptar invitación</button>
          <button class="btn btn-outline-danger" type="button" @click="responder('cancelada')">Rechazar</button>
        </template>
        <button v-else class="btn btn-azul" type="button" @click="sso.login()">Ingresar con Google para responder</button>
      </div>
    </div>
  </div>
</template>
