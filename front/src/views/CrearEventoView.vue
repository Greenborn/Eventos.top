<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useMapSelector } from '@greenborn/vue-greenborn-map-selector'
import { http, mensajeError } from '../services/api.js'

const router = useRouter()
const { abrir: abrirSelectorMapa } = useMapSelector()
const enviando = ref(false)
const error = ref('')
const form = ref({
  titulo: '',
  descripcion: '',
  fecha_inicio: '',
  fecha_fin: '',
  lugar_nombre: '',
  direccion: '',
  ciudad: '',
  provincia: '',
  capacidad: '',
  precio_base: 0,
  cover_url: '',
  lat: null,
  lng: null,
})

// Abre el selector de mapa; al confirmar guarda lat/lng (strings) en el form.
function elegirUbicacion() {
  abrirSelectorMapa({
    initialLat: form.value.lat,
    initialLng: form.value.lng,
    titulo: 'Elegí el punto del evento',
    onSelect: ({ lat, lng }) => {
      form.value.lat = lat
      form.value.lng = lng
    },
  })
}

function quitarUbicacion() {
  form.value.lat = null
  form.value.lng = null
}

async function guardar() {
  enviando.value = true
  error.value = ''
  try {
    const payload = {
      ...form.value,
      capacidad: form.value.capacidad || null,
      fecha_fin: form.value.fecha_fin || null,
      lat: form.value.lat ?? null,
      lng: form.value.lng ?? null,
    }
    const { data } = await http.post('/eventos', payload)
    router.push(`/eventos/${data.data.id}`)
  } catch (err) {
    error.value = mensajeError(err, 'No se pudo crear el evento')
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <div class="container py-5" style="max-width: 760px">
    <h1 class="h3 fw-bold text-azul mb-1">Crear evento</h1>
    <p class="text-secondary mb-4">Es gratis. Al publicarlo podés invitar personas y compartir las entradas.</p>

    <div v-if="error" class="alert alert-danger">{{ error }}</div>

    <form class="card border-0 shadow-sm p-4" @submit.prevent="guardar">
      <div class="row g-3">
        <div class="col-12">
          <label class="form-label fw-semibold" for="titulo">Título</label>
          <input id="titulo" v-model="form.titulo" class="form-control" required minlength="3" maxlength="200" />
        </div>
        <div class="col-12">
          <label class="form-label fw-semibold" for="descripcion">Descripción</label>
          <textarea id="descripcion" v-model="form.descripcion" class="form-control" rows="3"></textarea>
        </div>
        <div class="col-md-6">
          <label class="form-label fw-semibold" for="inicio">Inicio</label>
          <input id="inicio" v-model="form.fecha_inicio" type="datetime-local" class="form-control" required />
        </div>
        <div class="col-md-6">
          <label class="form-label fw-semibold" for="fin">Fin (opcional)</label>
          <input id="fin" v-model="form.fecha_fin" type="datetime-local" class="form-control" />
        </div>
        <div class="col-md-6">
          <label class="form-label fw-semibold" for="lugar">Lugar</label>
          <input id="lugar" v-model="form.lugar_nombre" class="form-control" />
        </div>
        <div class="col-md-6">
          <label class="form-label fw-semibold" for="direccion">Dirección</label>
          <input id="direccion" v-model="form.direccion" class="form-control" />
        </div>
        <div class="col-md-6">
          <label class="form-label fw-semibold" for="ciudad">Ciudad</label>
          <input id="ciudad" v-model="form.ciudad" class="form-control" />
        </div>
        <div class="col-md-3">
          <label class="form-label fw-semibold" for="capacidad">Capacidad</label>
          <input id="capacidad" v-model="form.capacidad" type="number" min="1" class="form-control" />
        </div>
        <div class="col-md-3">
          <label class="form-label fw-semibold" for="precio">Precio</label>
          <input id="precio" v-model="form.precio_base" type="number" min="0" step="0.01" class="form-control" />
        </div>
        <div class="col-12">
          <label class="form-label fw-semibold">Ubicación en el mapa (opcional)</label>
          <div class="d-flex flex-wrap align-items-center gap-2">
            <button class="btn btn-outline-secondary btn-sm" type="button" @click="elegirUbicacion">
              {{ form.lat !== null && form.lng !== null ? 'Cambiar punto en el mapa' : 'Elegir punto en el mapa' }}
            </button>
            <span v-if="form.lat !== null && form.lng !== null" class="small text-secondary">
              Lat {{ Number(form.lat).toFixed(5) }} · Lng {{ Number(form.lng).toFixed(5) }}
            </span>
            <button v-if="form.lat !== null && form.lng !== null" class="btn btn-link btn-sm p-0" type="button" @click="quitarUbicacion">Quitar</button>
          </div>
        </div>
      </div>
      <div class="d-flex justify-content-end mt-4">
        <button class="btn btn-azul px-4" type="submit" :disabled="enviando">{{ enviando ? 'Publicando…' : 'Publicar evento' }}</button>
      </div>
    </form>
  </div>
</template>
