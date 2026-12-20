import { createRouter, createWebHashHistory } from 'vue-router'
import { KEY_TOKEN, consultarEsAdmin } from '../services/api.js'
import { esRetroceso } from '../services/navegacion.js'
import { useModal } from '@greenborn/vue-greenborn-modal-manager'
import HomeView from '../views/HomeView.vue'

// Al volver, las listas tardan en cargar: espera (hasta 1,5 s) a que la página alcance la posición guardada.
function esperarAlto(top) {
  const limite = performance.now() + 1500
  return new Promise((listo) => {
    const revisar = () => {
      if (document.documentElement.scrollHeight >= top + window.innerHeight || performance.now() > limite) listo()
      else requestAnimationFrame(revisar)
    }
    revisar()
  })
}

// Rutas con hash (#/), según lineamientos del frontend.
const router = createRouter({
  history: createWebHashHistory(),
  // Al volver se restaura la posición; al avanzar se va arriba. Sin animación.
  scrollBehavior(to, from, saved) {
    if (!saved) return { top: 0, left: 0, behavior: 'instant' }
    return esperarAlto(saved.top).then(() => ({ ...saved, behavior: 'instant' }))
  },
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/login-redirect', name: 'login-redirect', component: () => import('../views/LoginRedirectView.vue') },
    { path: '/mis-eventos', name: 'mis-eventos', component: () => import('../views/MisEventosView.vue'), meta: { requiereSesion: true } },
    { path: '/eventos/nuevo', name: 'crear-evento', component: () => import('../views/CrearEventoView.vue'), meta: { requiereSesion: true } },
    { path: '/eventos/:id', name: 'evento-gestion', component: () => import('../views/EventoGestionView.vue'), meta: { requiereSesion: true } },
    { path: '/evento/:slug', name: 'evento-publico', component: () => import('../views/EventoPublicoView.vue') },
    { path: '/mis-reportes', name: 'mis-reportes', component: () => import('../views/MisReportesView.vue'), meta: { requiereSesion: true } },
    { path: '/admin/reportes', name: 'admin-reportes', component: () => import('../views/AdminReportesView.vue'), meta: { requiereSesion: true, requiereAdmin: true } },
    { path: '/invitacion/:token', name: 'invitacion', component: () => import('../views/InvitacionView.vue') },
    { path: '/restringida', name: 'restringida', component: () => import('../views/RestringidaView.vue') },
  ],
})

// «Atrás» con un modal abierto solo cierra el modal. vue-router deshace el
// retroceso si el guard devuelve false, así el historial no queda desfasado.
const { modals_, ocultar_modal } = useModal()
router.beforeEach((to, from) => {
  if (esRetroceso(to, from) && modals_.value.some((m) => m.activo)) {
    ocultar_modal()
    return false
  }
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
