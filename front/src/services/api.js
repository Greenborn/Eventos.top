import axios from 'axios'

// Claves de localStorage con prefijo eventos_top (lineamientos del frontend).
export const KEY_TOKEN = 'eventos_top_bearer_token'
export const KEY_UNIQUE_ID = 'eventos_top_unique_id'
export const KEY_USER = 'eventos_top_user'

const baseURL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000').replace(/\/+$/, '')

export const http = axios.create({ baseURL: `${baseURL}/api` })

// Cada request protegido lleva JWT (Authorization) y unique_id en query.
http.interceptors.request.use((config) => {
  const token = localStorage.getItem(KEY_TOKEN)
  const uniqueId = localStorage.getItem(KEY_UNIQUE_ID)
  if (token) config.headers.Authorization = `Bearer ${token}`
  if (uniqueId) config.params = { ...(config.params || {}), unique_id: uniqueId }
  return config
})

// Renovación de sesión transparente del SSO.
http.interceptors.response.use(
  (res) => {
    const nuevo = res.headers['x-new-token']
    if (nuevo) localStorage.setItem(KEY_TOKEN, nuevo)
    return res
  },
  (err) => {
    if (err.response?.status === 401 && localStorage.getItem(KEY_TOKEN)) {
      localStorage.removeItem(KEY_TOKEN)
      localStorage.removeItem(KEY_USER)
    }
    return Promise.reject(err)
  },
)

export function mensajeError(err, fallback = 'Ocurrió un error') {
  if (err?.response?.data?.message) return err.response.data.message
  // Error de red sin respuesta del servidor.
  if (err && !err.response && (err.request || err.code === 'ERR_NETWORK' || err.message === 'Network Error')) {
    return 'No hay conexión. Revisá tu internet e intentá de nuevo.'
  }
  return fallback
}

// Carga una foto protegida como URL local (blob) para mostrarla en <img>.
export async function urlFotoPrivada(eventoId, fotoId) {
  const res = await http.get(`/eventos/${eventoId}/fotos/${fotoId}/archivo`, { responseType: 'blob' })
  return URL.createObjectURL(res.data)
}

// Consulta al backend si la sesión actual es el administrador (SSO Google + rol ADMIN).
export async function consultarEsAdmin() {
  if (!localStorage.getItem(KEY_TOKEN)) return false
  try {
    await http.get('/admin/acceso')
    return true
  } catch {
    return false
  }
}
