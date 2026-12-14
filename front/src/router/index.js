import { createRouter, createWebHashHistory } from 'vue-router'
import { KEY_TOKEN } from '../services/api.js'
import HomeView from '../views/HomeView.vue'
import LoginRedirectView from '../views/LoginRedirectView.vue'
import MisEventosView from '../views/MisEventosView.vue'
import CrearEventoView from '../views/CrearEventoView.vue'
import EventoGestionView from '../views/EventoGestionView.vue'
import RestringidaView from '../views/RestringidaView.vue'

// Rutas con hash (#/), según lineamientos del frontend.
const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/login-redirect', name: 'login-redirect', component: LoginRedirectView },
    { path: '/mis-eventos', name: 'mis-eventos', component: MisEventosView, meta: { requiereSesion: true } },
    { path: '/eventos/nuevo', name: 'crear-evento', component: CrearEventoView, meta: { requiereSesion: true } },
    { path: '/eventos/:id', name: 'evento-gestion', component: EventoGestionView, meta: { requiereSesion: true } },
    { path: '/restringida', name: 'restringida', component: RestringidaView },
  ],
})

// Zona restringida: sin sesión se guarda la ruta y se va a restringida.
router.beforeEach((to) => {
  if (!to.meta.requiereSesion) return true
  // Fuera de setup no hay inject del SSO: se usa el token guardado.
  if (localStorage.getItem(KEY_TOKEN)) return true
  return { path: '/restringida', query: { destino: to.fullPath } }
})

export default router
