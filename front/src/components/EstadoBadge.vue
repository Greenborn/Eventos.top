<script setup>
defineProps({ estado: { type: String, required: true } })
const clases = { pendiente: 'bg-warning-subtle text-warning-emphasis', aceptada: 'bg-success-subtle text-success-emphasis', cancelada: 'bg-danger-subtle text-danger-emphasis' }
const textos = { pendiente: 'Pendiente', aceptada: 'Aceptada', cancelada: 'Cancelada' }
</script>

<template>
  <span class="badge rounded-pill" :class="clases[estado]">{{ textos[estado] || estado }}</span>
</template>
