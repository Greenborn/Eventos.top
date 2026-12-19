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
