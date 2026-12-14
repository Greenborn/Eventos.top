<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { GaleriaGrid, GaleriaLightbox } from '@greenborn/vue-greenborn-galeria-image'
import '@greenborn/vue-greenborn-galeria-image/style.css'
import { http, mensajeError, urlFotoPrivada } from '../services/api.js'

// Visualización: @greenborn/vue-greenborn-galeria-image.
// Subida, borrado y control de acceso: API propia (archivos privados por evento).
const props = defineProps({
  eventoId: { type: Number, required: true },
  esOrganizador: { type: Boolean, default: false },
})

const fotos = ref([])
const urls = ref({})
const cargando = ref(false)
const subiendo = ref(false)
const error = ref('')
const lightboxAbierto = ref(false)
const indiceActual = ref(0)

// Modelo que espera el visor: url (blob autenticado), título y descripción.
const imagenes = computed(() =>
  fotos.value
    .filter((f) => urls.value[f.id])
    .map((f) => ({
      id: f.id,
      url: urls.value[f.id],
      title: f.nombre_original,
      caption: `Subida por ${f.subido_por}`,
    })),
)

const misFotos = computed(() => fotos.value.filter((f) => f.propia || props.esOrganizador))

async function cargar() {
  cargando.value = true
  error.value = ''
  try {
    const { data } = await http.get(`/eventos/${props.eventoId}/fotos`)
    fotos.value = data.data
    for (const foto of fotos.value) {
      if (!urls.value[foto.id]) urls.value[foto.id] = await urlFotoPrivada(props.eventoId, foto.id)
    }
  } catch (err) {
    error.value = mensajeError(err, 'No se pudo cargar la galería')
  } finally {
    cargando.value = false
  }
}

async function subir(evento) {
  const archivo = evento.target.files?.[0]
  evento.target.value = ''
  if (!archivo) return
  const form = new FormData()
  form.append('archivo', archivo)
  subiendo.value = true
  error.value = ''
  try {
    await http.post(`/eventos/${props.eventoId}/fotos`, form)
    await cargar()
  } catch (err) {
    error.value = mensajeError(err, 'No se pudo subir la foto')
  } finally {
    subiendo.value = false
  }
}

async function borrar(foto) {
  if (!confirm('¿Borrar esta foto?')) return
  try {
    await http.delete(`/eventos/${props.eventoId}/fotos/${foto.id}`)
    URL.revokeObjectURL(urls.value[foto.id])
    delete urls.value[foto.id]
    fotos.value = fotos.value.filter((f) => f.id !== foto.id)
  } catch (err) {
    error.value = mensajeError(err, 'No se pudo borrar la foto')
  }
}

function abrir(indice) {
  indiceActual.value = indice
  lightboxAbierto.value = true
}

onMounted(cargar)
onBeforeUnmount(() => Object.values(urls.value).forEach((u) => URL.revokeObjectURL(u)))
</script>

<template>
  <section class="card border-0 shadow-sm p-4">
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
      <div>
        <h2 class="h5 fw-bold text-azul mb-0">Galería privada</h2>
        <small class="text-secondary">Solo organizador y asistentes pueden ver y subir fotos.</small>
      </div>
      <label class="btn btn-azul btn-sm mb-0" :class="{ disabled: subiendo }">
        {{ subiendo ? 'Subiendo…' : 'Subir foto' }}
        <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" class="d-none" :disabled="subiendo" @change="subir" />
      </label>
    </div>

    <div v-if="error" class="alert alert-danger py-2">{{ error }}</div>
    <p v-if="cargando" class="text-secondary">Cargando fotos…</p>
    <p v-else-if="!fotos.length" class="text-secondary mb-0">Todavía no hay fotos. ¡Subí la primera!</p>

    <GaleriaGrid v-else :imagenes="imagenes" :columnas="4" :mostrar-titulo="true" @select="abrir" />

    <div v-if="misFotos.length" class="mt-3">
      <small class="text-secondary d-block mb-1">Podés borrar:</small>
      <div class="d-flex flex-wrap gap-2">
        <button v-for="foto in misFotos" :key="foto.id" type="button" class="btn btn-outline-danger btn-sm" @click="borrar(foto)">
          Borrar “{{ foto.nombre_original }}”
        </button>
      </div>
    </div>

    <GaleriaLightbox v-model:open="lightboxAbierto" v-model:index="indiceActual" :imagenes="imagenes" />
  </section>
</template>
