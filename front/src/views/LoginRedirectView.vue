<script setup>
import { SsoCallback } from '@greenborn/vue-greenborn-sso-front'
</script>

<template>
  <div class="container py-5 text-center">
    <SsoCallback register-path="/" fallback-path="/mis-eventos" />
    <p class="text-secondary mt-3">Verificando tu sesión…</p>
  </div>
</template>
