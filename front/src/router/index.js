import { createRouter, createWebHashHistory } from 'vue-router'
import { KEY_TOKEN, consultarEsAdmin } from '../services/api.js'
import HomeView from '../views/HomeView.vue'
import LoginRedirectView from '../views/LoginRedirectView.vue'
import MisEventosView from '../views/MisEventosView.vue'
import CrearEventoView from '../views/CrearEventoView.vue'
import EventoGestionView from '../views/EventoGestionView.vue'
import EventoPublicoView from '../views/EventoPublicoView.vue'
import MisReportesView from '../views/MisReportesView.vue'
import AdminReportesView from '../views/AdminReportesView.vue'
import InvitacionView from '../views/InvitacionView.vue'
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
    { path: '/evento/:slug', name: 'evento-publico', component: EventoPublicoView },
    { path: '/mis-reportes', name: 'mis-reportes', component: MisReportesView, meta: { requiereSesion: true } },
    { path: '/admin/reportes', name: 'admin-reportes', component: AdminReportesView, meta: { requiereSesion: true, requiereAdmin: true } },
    { path: '/invitacion/:token', name: 'invitacion', component: InvitacionView },
    { path: '/restringida', name: 'restringida', component: RestringidaView },
  ],
})

// Zona restringida: sin sesión se guarda la ruta y se va a restringida.
router.beforeEach(async (to) => {
  if (!to.meta.requiereSesion) return true
  // Fuera de setup no hay inject del SSO: se usa el token guardado.
  if (!localStorage.getItem(KEY_TOKEN)) return { path: '/restringida', query: { destino: to.fullPath } }
  // Área administrativa: el backend valida rol ADMIN + Google; acá solo se evita mostrarla.
  if (to.meta.requiereAdmin && !(await consultarEsAdmin())) return { path: '/restringida' }
  return true
})

export default router
