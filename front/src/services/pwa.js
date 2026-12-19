import { ref, computed } from 'vue'
import { useAutoUpdatePwa } from '@greenborn/vue-greenborn-sso-front'
import { registerSW } from 'virtual:pwa-register'
import { version as versionBuild } from '../../package.json'

// Estado de instalación (sin Pinia: el proyecto no la usa).
const installPrompt = ref(null)
export const instalada = ref(false)
export const puedeInstalar = computed(() => installPrompt.value !== null && !instalada.value)

export async function instalar() {
  if (!installPrompt.value) return
  installPrompt.value.prompt()
  const { outcome } = await installPrompt.value.userChoice
  if (outcome === 'accepted') instalada.value = true
  installPrompt.value = null
}

// Actualizaciones: useAutoUpdatePwa del paquete SSO (versión + polling de /version.json).
export const autoUpdate = useAutoUpdatePwa({ versionUrl: '/version.json', currentVersion: versionBuild })

export function iniciarPwa() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    installPrompt.value = e
  })
  window.addEventListener('appinstalled', () => { instalada.value = true })

  registerSW({
    immediate: true,
    onNeedRefresh: autoUpdate.marcarActualizacionDisponible,
    // El SW nuevo tomó el control: una sola recarga, con URL distinta.
    onNeedReload: autoUpdate.recargar,
  })
  autoUpdate.iniciarPolling()
}
