import { createApp } from 'vue'
import 'bootstrap/dist/css/bootstrap.min.css'
import './style.css'
import '@greenborn/vue-greenborn-modal-manager/style.css'
import '@greenborn/vue-greenborn-map-selector/style.css'
import '@greenborn/vue-greenborn-map-viewer/style.css'
import App from './App.vue'
import router from './router'
import { configurarSso } from './services/sso.js'
import { iniciarPwa } from './services/pwa.js'

const app = createApp(App)
configurarSso(app)
app.use(router).mount('#app')
iniciarPwa()

// Tras un deploy, un chunk viejo puede no existir: se recarga una sola vez.
window.addEventListener('vite:preloadError', (e) => {
  if (sessionStorage.getItem('eventos_top_preload_recarga')) return
  e.preventDefault()
  sessionStorage.setItem('eventos_top_preload_recarga', '1')
  location.reload()
})
window.addEventListener('load', () => setTimeout(() => sessionStorage.removeItem('eventos_top_preload_recarga'), 5000))
