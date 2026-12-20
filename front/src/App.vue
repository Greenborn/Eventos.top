<script setup>
import { ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { RouterView, RouterLink, useRoute } from 'vue-router'
import { ModalContainer } from '@greenborn/vue-greenborn-modal-manager'
import { useSesion, useSsoAuth } from './services/sso.js'
import { puedeInstalar, instalar } from './services/pwa.js'
import UpdateBanner from './components/UpdateBanner.vue'
import { consultarEsAdmin } from './services/api.js'

const sso = useSsoAuth()
const estaLogueado = useSesion()

const menuAbierto = ref(false)
const esAdmin = ref(false)

// El enlace al área admin solo se muestra si el backend confirma el acceso.
watch(estaLogueado, async (logueado) => {
  esAdmin.value = logueado ? await consultarEsAdmin() : false
}, { immediate: true })

// Al elegir una opción el menú móvil se oculta automáticamente.
function cerrarMenu() {
  menuAbierto.value = false
}

// También se cierra al cambiar de ruta (p. ej. con «atrás»), al tocar afuera y con Escape.
const route = useRoute()
watch(() => route.fullPath, cerrarMenu)
const navEl = ref(null)
function alTocar(e) {
  if (menuAbierto.value && navEl.value && !navEl.value.contains(e.target)) cerrarMenu()
}
function alTeclear(e) {
  if (e.key === 'Escape' && menuAbierto.value) cerrarMenu()
}
onMounted(() => {
  document.addEventListener('pointerdown', alTocar)
  document.addEventListener('keydown', alTeclear)
})
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', alTocar)
  document.removeEventListener('keydown', alTeclear)
})
</script>

<template>
  <nav ref="navEl" class="navbar navbar-expand-lg navbar-dark navbar-eventos sticky-top shadow-sm">
    <div class="container">
      <RouterLink class="navbar-brand fw-bold" to="/" @click="cerrarMenu">eventos.top</RouterLink>

      <button
        class="navbar-toggler"
        type="button"
        :aria-expanded="menuAbierto"
        aria-controls="menuPrincipal"
        aria-label="Abrir menú"
        @click="menuAbierto = !menuAbierto"
      >
        <span class="navbar-toggler-icon"></span>
      </button>

      <div id="menuPrincipal" class="collapse navbar-collapse" :class="{ show: menuAbierto }">
        <ul class="navbar-nav ms-auto align-items-lg-center gap-lg-2">
          <li class="nav-item">
            <RouterLink class="nav-link" to="/" @click="cerrarMenu">Inicio</RouterLink>
          </li>
          <template v-if="estaLogueado">
            <li class="nav-item">
              <RouterLink class="nav-link" to="/mis-eventos" @click="cerrarMenu">Mis eventos</RouterLink>
            </li>
            <li class="nav-item">
              <RouterLink class="nav-link" to="/eventos/nuevo" @click="cerrarMenu">Crear evento</RouterLink>
            </li>
            <li class="nav-item">
              <RouterLink class="nav-link" to="/mis-reportes" @click="cerrarMenu">Reportes</RouterLink>
            </li>
            <li v-if="esAdmin" class="nav-item">
              <RouterLink class="nav-link" to="/admin/reportes" @click="cerrarMenu">Admin</RouterLink>
            </li>
            <li class="nav-item">
              <button class="btn btn-sm btn-outline-light w-100 w-lg-auto" type="button" @click="cerrarMenu(); sso.logout()">Cerrar sesión</button>
            </li>
          </template>
          <li v-if="puedeInstalar" class="nav-item">
            <button class="btn btn-sm btn-outline-light w-100 w-lg-auto" type="button" @click="cerrarMenu(); instalar()">Instalar app</button>
          </li>
          <li v-if="!estaLogueado" class="nav-item">
            <button class="btn btn-sm btn-light text-azul fw-semibold w-100 w-lg-auto" type="button" @click="cerrarMenu(); sso.login()">Iniciar sesión</button>
          </li>
        </ul>
      </div>
    </div>
  </nav>

  <main class="main-eventos">
    <RouterView />
  </main>

  <ModalContainer />
  <UpdateBanner />

  <footer class="footer-eventos bg-azul text-white py-4 mt-auto">
    <div class="container d-flex flex-column flex-md-row justify-content-between align-items-center gap-3">
      <span class="small">© {{ new Date().getFullYear() }} eventos.top · Un proyecto de Greenborn Software</span>
      <div class="small d-flex gap-3">
        <a href="https://greenborn.com.ar/politica-privacidad.html" target="_blank" rel="noopener">Política de Privacidad</a>
        <a href="https://greenborn.com.ar/condiciones-servicio.html" target="_blank" rel="noopener">Condiciones de Servicio</a>
      </div>
    </div>
  </footer>
</template>
