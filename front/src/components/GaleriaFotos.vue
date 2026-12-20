<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { GaleriaGrid } from '@greenborn/vue-greenborn-galeria-image'
import '@greenborn/vue-greenborn-galeria-image/style.css'
import { http, mensajeError, urlFotoPrivada } from '../services/api.js'
import VisorFotos from './VisorFotos.vue'

// Visualización: grilla de @greenborn/vue-greenborn-galeria-image + visor propio.
// Subida, borrado y control de acceso: API propia (archivos privados por evento).
const props = defineProps({
  eventoId: { type: Number, required: true },
  esOrganizador: { type: Boolean, default: false },
})

const MAX_BYTES = 10 * 1024 * 1024
const SIMULTANEAS = 3

const fotos = ref([])
const urls = ref({})
const cargando = ref(false)
const subiendo = ref(false)
const error = ref('')
const fallidas = ref(0)
const visorAbierto = ref(false)
const indiceActual = ref(0)
const ancho = ref(typeof window !== 'undefined' ? window.innerWidth : 1024)
let desmontado = false
let borrando = false

// 2 columnas hasta 575 px, 3 hasta 991 px, 4 desde ahí.
const columnas = computed(() => (ancho.value < 576 ? 2 : ancho.value < 992 ? 3 : 4))
function alRedimensionar() { ancho.value = window.innerWidth }

// Modelo que espera el visor: url (blob autenticado), título, descripción y si se puede borrar.
const imagenes = computed(() =>
  fotos.value
    .filter((f) => urls.value[f.id])
    .map((f) => ({
      id: f.id,
      url: urls.value[f.id],
      title: f.nombre_original,
      caption: `Subida por ${f.subido_por}`,
      borrable: Boolean(f.propia || props.esOrganizador),
    })),
)

// Si llega una foto anterior con el visor abierto, se mantiene la que se está viendo.
watch(imagenes, (nuevas, previas) => {
  if (!visorAbierto.value) return
  const i = nuevas.findIndex((f) => f.id === previas[indiceActual.value]?.id)
  if (i >= 0) indiceActual.value = i
}, { flush: 'sync' })

// Las acciones por foto (editar/borrar) se hacen desde el visor, no desde la grilla.
const sinAcciones = () => false

// Descarga con hasta 3 simultáneas; la grilla se llena a medida que llegan.
async function descargar(pendientes) {
  const cola = [...pendientes]
  async function trabajador() {
    while (cola.length && !desmontado) {
      const foto = cola.shift()
      try {
        const url = await urlFotoPrivada(props.eventoId, foto.id)
        if (desmontado) URL.revokeObjectURL(url)
        else urls.value[foto.id] = url
      } catch {
        fallidas.value++
      }
    }
  }
  await Promise.all(Array.from({ length: SIMULTANEAS }, trabajador))
}

async function cargar() {
  cargando.value = true
  error.value = ''
  fallidas.value = 0
  try {
    const { data } = await http.get(`/eventos/${props.eventoId}/fotos`)
    fotos.value = data.data
    cargando.value = false
    await descargar(fotos.value.filter((f) => !urls.value[f.id]))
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
  if (archivo.size > MAX_BYTES) {
    error.value = 'La foto pesa más de 10 MB. Elegí una más liviana.'
    return
  }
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

// Borra la foto visible en el visor y muestra la vecina (o cierra si no queda ninguna).
async function borrar(imagen) {
  if (borrando || !confirm('¿Borrar esta foto?')) return
  borrando = true
  error.value = ''
  try {
    await http.delete(`/eventos/${props.eventoId}/fotos/${imagen.id}`)
    URL.revokeObjectURL(urls.value[imagen.id])
    delete urls.value[imagen.id]
    fotos.value = fotos.value.filter((f) => f.id !== imagen.id)
  } catch (err) {
    visorAbierto.value = false // el aviso queda detrás del visor
    error.value = mensajeError(err, 'No se pudo borrar la foto')
  } finally {
    borrando = false
  }
}

function abrir(indice) {
  indiceActual.value = indice
  visorAbierto.value = true
}

onMounted(() => {
  window.addEventListener('resize', alRedimensionar)
  cargar()
})
onBeforeUnmount(() => {
  desmontado = true
  window.removeEventListener('resize', alRedimensionar)
  Object.values(urls.value).forEach((u) => URL.revokeObjectURL(u))
})
</script>
<template>
  <section class="card border-0 shadow-sm p-3 p-md-4">
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
      <div class="min-w-0">
        <h2 class="h5 fw-bold text-azul mb-0">Galería privada</h2>
        <small class="text-secondary">Solo organizador y asistentes pueden ver y subir fotos.</small>
      </div>
      <label class="btn btn-azul mb-0 subir" :class="{ disabled: subiendo }">
        {{ subiendo ? 'Subiendo…' : 'Subir foto' }}
        <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" class="visually-hidden" :disabled="subiendo" @change="subir" />
      </label>
    </div>

    <div v-if="error" class="alert alert-danger py-2" role="alert">{{ error }}</div>
    <div v-if="fallidas" class="alert alert-warning py-2" role="alert">
      {{ fallidas === 1 ? 'No se pudo cargar 1 foto.' : `No se pudieron cargar ${fallidas} fotos.` }}
    </div>
    <p v-if="cargando" class="text-secondary">Cargando fotos…</p>
    <p v-else-if="!fotos.length" class="text-secondary mb-0">Todavía no hay fotos. ¡Subí la primera!</p>

    <GaleriaGrid v-else :imagenes="imagenes" :columnas="columnas" :mostrar-titulo="false" :permissions-check="sinAcciones" @select="abrir" />

    <VisorFotos v-model:open="visorAbierto" v-model:index="indiceActual" :imagenes="imagenes" @borrar="borrar" />
  </section>
</template>

<style scoped>
.subir:focus-within { outline: 3px solid #0d6efd; outline-offset: 2px; }
</style>
