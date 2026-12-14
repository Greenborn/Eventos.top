<script setup>
import { useSsoAuth } from '../services/sso.js'
const sso = useSsoAuth()
</script>

<template>
  <section class="container py-6 text-center" style="max-width: 640px">
    <h1 class="h3 fw-bold text-azul mb-3">Zona de usuarios</h1>
    <p class="text-secondary">Esta función es solo para usuarios con sesión iniciada.</p>
    <button class="btn btn-azul btn-lg px-4 mt-2" type="button" @click="sso.login()">Iniciar sesión con Google</button>
    <p class="small mt-4 mb-0">
      Al continuar aceptás nuestra
      <a href="https://greenborn.com.ar/politica-privacidad.html" target="_blank" rel="noopener">Política de Privacidad</a>
      y las
      <a href="https://greenborn.com.ar/condiciones-servicio.html" target="_blank" rel="noopener">Condiciones de Servicio</a>.
    </p>
  </section>
</template>
