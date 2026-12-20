<script setup>
import { autoUpdate } from '../services/pwa.js'
</script>

<template>
  <div v-if="autoUpdate.updateAvailable.value" class="update-banner">
    <span>Hay una nueva versión disponible.</span>
    <button type="button" class="btn btn-light btn-sm fw-semibold" :disabled="autoUpdate.actualizando.value" @click="autoUpdate.aplicarActualizacion()">
      {{ autoUpdate.actualizando.value ? 'Actualizando…' : 'Actualizar ahora' }}
    </button>
  </div>
</template>

<style scoped>
.update-banner {
  position: fixed;
  bottom: max(1rem, env(safe-area-inset-bottom));
  left: max(.75rem, env(safe-area-inset-left));
  right: max(.75rem, env(safe-area-inset-right));
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  background: #4c1d95;
  color: #fff;
  padding: 0.75rem 1rem;
  border-radius: 0.5rem;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
}
/* En pantallas grandes se mantiene el aviso centrado y compacto. */
@media (min-width: 576px) {
  .update-banner {
    right: auto;
    left: 50%;
    transform: translateX(-50%);
    padding: 0.75rem 1.25rem;
  }
}
</style>
