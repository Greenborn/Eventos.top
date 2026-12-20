<script setup>
defineProps({ estado: { type: String, required: true } })
const clases = {
  borrador: 'bg-secondary-subtle text-secondary-emphasis', publicado: 'bg-success-subtle text-success-emphasis', finalizado: 'bg-info-subtle text-info-emphasis', cancelado: 'bg-danger-subtle text-danger-emphasis',
  pendiente: 'bg-warning-subtle text-warning-emphasis', aceptada: 'bg-success-subtle text-success-emphasis', cancelada: 'bg-danger-subtle text-danger-emphasis',
}
const textos = {
  borrador: 'Borrador', publicado: 'Publicado', finalizado: 'Finalizado', cancelado: 'Cancelado',
  pendiente: 'Pendiente', aceptada: 'Aceptada', cancelada: 'Cancelada' }
</script>

<template>
  <span class="badge rounded-pill" :class="clases[estado] || 'bg-secondary-subtle text-secondary-emphasis'">{{ textos[estado] || estado }}</span>
</template>
