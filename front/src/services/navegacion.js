// En un retroceso del navegador, el estado del historial ya apunta al destino.
export function esRetroceso(to, from) {
  const st = window.history.state
  return st?.current === to.fullPath && st?.forward === from.fullPath
}
