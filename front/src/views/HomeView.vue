<script setup>
import { useSesion, useSsoAuth } from '../services/sso.js'

const sso = useSsoAuth()
const estaLogueado = useSesion()

function irAComoFunciona() {
  document.getElementById('como-funciona')?.scrollIntoView({ behavior: 'smooth' })
}

const pasos = [
  {
    numero: '1',
    titulo: 'Ingresá con Google',
    texto: 'Iniciá sesión con tu cuenta de Google en segundos. Sin costos ni formularios largos.',
  },
  {
    numero: '2',
    titulo: 'Creá tu evento',
    texto: 'Cargá fecha, lugar, descripción y portada. Tu evento queda publicado y listo para compartir.',
  },
  {
    numero: '3',
    titulo: 'Compartí tus entradas',
    texto: 'Enviá el enlace público o compartí una imagen para WhatsApp, redes o donde quieras.',
  },
]

const beneficios = [
  { icono: '🆓', titulo: 'Uso 100% gratuito', texto: 'Publicar y gestionar tus eventos no tiene costo.' },
  { icono: '🎟️', titulo: 'Entradas compartibles', texto: 'Cualquiera puede acceder al evento desde un enlace.' },
  { icono: '🖼️', titulo: 'Compartir como imagen', texto: 'Generá una placa lista para difundir en redes.' },
  { icono: '📱', titulo: 'Funciona en el celular', texto: 'Diseño responsivo pensado para compartir desde cualquier dispositivo.' },
]
</script>

<template>
  <!-- Hero -->
  <section class="hero py-5 py-lg-6">
    <div class="container py-4">
      <div class="row align-items-center g-5">
        <div class="col-lg-7">
          <span class="badge badge-gratis rounded-pill px-3 py-2 mb-3">GRATIS · SIN COSTOS OCULTOS</span>
          <h1 class="display-4 fw-bold mb-3">
            Creá tu evento y compartí tus entradas en minutos
          </h1>
          <p class="lead mb-4">
            eventos.top es una plataforma de uso gratuito donde <strong>cualquiera</strong> puede
            crear su propio evento, publicarlo y compartir las entradas con sus invitados.
          </p>
          <div class="d-flex flex-column flex-sm-row gap-3">
            <button type="button" class="btn btn-light btn-lg text-azul fw-bold px-4" @click="estaLogueado ? $router.push('/eventos/nuevo') : sso.login()">
              Crear mi evento gratis
            </button>
            <button type="button" class="btn btn-outline-light btn-lg px-4" @click="irAComoFunciona">
              Cómo funciona
            </button>
          </div>
          <p class="small mt-3 mb-0 opacity-75">
            Ingresás con tu cuenta de Google. No se requieren tarjetas ni pagos.
          </p>
        </div>

        <div class="col-lg-5">
          <div class="hero-visual">
            <p class="small text-uppercase fw-bold mb-3 opacity-75">Así se ven tus entradas</p>
            <div class="entrada-demo">
              <div class="fw-bold text-azul">Fiesta de cierre de año</div>
              <div class="small text-secondary">Sábado 20 · 22:00 hs · Tandil</div>
              <div class="badge bg-success-subtle text-success-emphasis mt-2">Entrada gratuita</div>
            </div>
            <div class="entrada-demo">
              <div class="fw-bold text-azul">Taller de fotografía urbana</div>
              <div class="small text-secondary">Domingo 28 · 10:00 hs · Online</div>
              <div class="badge bg-success-subtle text-success-emphasis mt-2">Cupos: 25</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- Cómo funciona -->
  <section id="como-funciona" class="py-5 py-lg-6">
    <div class="container">
      <div class="text-center mb-5">
        <h2 class="fw-bold text-azul">¿Cómo funciona?</h2>
        <p class="text-secondary mb-0">Tres pasos y tu evento ya está en línea.</p>
      </div>
      <div class="row g-4">
        <div v-for="paso in pasos" :key="paso.numero" class="col-md-4">
          <div class="card card-paso h-100 p-4">
            <div class="icono-circulo mb-3">{{ paso.numero }}</div>
            <h3 class="h5 fw-bold">{{ paso.titulo }}</h3>
            <p class="text-secondary mb-0">{{ paso.texto }}</p>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- Beneficios -->
  <section class="bg-celeste-suave py-5 py-lg-6">
    <div class="container">
      <div class="text-center mb-5">
        <h2 class="fw-bold text-azul">Todo lo que necesitás, sin pagar nada</h2>
      </div>
      <div class="row g-4">
        <div v-for="beneficio in beneficios" :key="beneficio.titulo" class="col-sm-6 col-lg-3">
          <div class="card card-paso h-100 p-4 text-center">
            <div class="fs-1 mb-2" aria-hidden="true">{{ beneficio.icono }}</div>
            <h3 class="h6 fw-bold">{{ beneficio.titulo }}</h3>
            <p class="small text-secondary mb-0">{{ beneficio.texto }}</p>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- CTA final -->
  <section class="py-5 py-lg-6">
    <div class="container">
      <div class="cta-final p-4 p-md-5 text-center">
        <h2 class="fw-bold text-azul mb-3">¿Tenés un evento en mente?</h2>
        <p class="text-secondary mb-4">
          Sumate a eventos.top: es gratis, cualquiera puede crear su evento y compartir entradas en un clic.
        </p>
        <div class="d-flex flex-column flex-sm-row justify-content-center gap-3">
          <button type="button" class="btn btn-azul btn-lg px-4" @click="estaLogueado ? $router.push('/eventos/nuevo') : sso.login()">Empezar ahora</button>
        </div>
      </div>
    </div>
  </section>
</template>
