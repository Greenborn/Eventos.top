import { computed, unref } from 'vue'
import { installSso, useSsoAuth } from '@greenborn/vue-greenborn-sso-front'
import { KEY_TOKEN, KEY_UNIQUE_ID, KEY_USER } from './api.js'

const SSO_BASE = import.meta.env.VITE_SSO_BASE_URL || 'https://auth.greenborn.com.ar'
const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000').replace(/\/+$/, '')

// Configura el cliente SSO con las claves eventos_top_*.
export function configurarSso(app) {
  installSso(app, {
    ssoBaseUrl: SSO_BASE,
    ssoRedirect: '/login-redirect',
    nodeApiBaseUrl: `${API_BASE}/api`,
    meEndpoint: '/user/me',
    keyMap: {
      token: KEY_TOKEN,
      uniqueId: KEY_UNIQUE_ID,
      user: KEY_USER,
      redirectUrl: 'eventos_top_redirect_url',
    },
  })
}

export { useSsoAuth }

// Estado de sesión como booleano reactivo (desempaqueta el ref si corresponde).
export function useSesion() {
  const sso = useSsoAuth()
  return computed(() => Boolean(unref(sso.isAuthenticated)))
}
