<script setup>
defineProps({ estado: { type: String, required: true } })
const clases = {
  pendiente: 'bg-warning-subtle text-warning-emphasis',
  resuelto: 'bg-success-subtle text-success-emphasis',
  desestimado: 'bg-secondary-subtle text-secondary-emphasis',
  apelado: 'bg-info-subtle text-info-emphasis',
}
const textos = { pendiente: 'Pendiente', resuelto: 'Resuelto', desestimado: 'Desestimado', apelado: 'Apelado' }
</script>

<template>
  <span class="badge rounded-pill" :class="clases[estado]">{{ textos[estado] || estado }}</span>
</template>
