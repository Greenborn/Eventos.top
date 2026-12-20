<script setup>
import { ref, computed } from 'vue'
import { MapViewerComponent } from '@greenborn/vue-greenborn-map-viewer'

// Mapa del evento. En pantallas táctiles no captura el dedo hasta tocar «Activar mapa»,
// para que el scroll de la página no se trabe.
const props = defineProps({ evento: { type: Object, required: true } })

const tactil = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches
const activo = ref(!tactil)

const lat = computed(() => Number(props.evento.lat))
const lng = computed(() => Number(props.evento.lng))
const puntos = computed(() => [{
  id: props.evento.id,
  lat: lat.value,
  lng: lng.value,
  nombre: props.evento.titulo,
  subtitulo: props.evento.lugar_nombre || '',
  descripcion: props.evento.direccion || '',
  popup: true,
}])
const urlComoLlegar = computed(() => `https://www.google.com/maps/dir/?api=1&destination=${lat.value},${lng.value}`)
</script>

<template>
  <div>
    <div class="mapa-evento position-relative">
      <MapViewerComponent
        :puntos="puntos"
        :centro="[lat, lng]"
        :zoom="15"
        altura="300px"
        :mostrar-resumen="false"
        label-accesibilidad="Ubicación del evento"
      />
      <!-- Capa que deja pasar el scroll vertical hasta activar el mapa -->
      <div v-if="!activo" class="mapa-capa" aria-hidden="true"></div>
    </div>
    <div class="d-flex flex-wrap gap-2 mt-2">
      <button v-if="tactil" type="button" class="btn btn-outline-secondary" :aria-pressed="activo" @click="activo = !activo">
        {{ activo ? 'Desactivar mapa' : 'Activar mapa' }}
      </button>
      <a class="btn btn-azul" :href="urlComoLlegar" target="_blank" rel="noopener">Cómo llegar</a>
    </div>
  </div>
</template>

<style scoped>
.mapa-capa {
  position: absolute;
  inset: 0;
  z-index: 1000;
  touch-action: pan-y;
}
</style>
