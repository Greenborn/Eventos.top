<script setup>
import { ref, computed, watch, nextTick, onBeforeUnmount } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'

// Visor propio de fotos (reemplaza GaleriaLightbox): v-model:open y v-model:index.
// Cada imagen: { url, title, caption, borrable }. Emite `borrar` con la imagen visible.
const props = defineProps({
  imagenes: { type: Array, default: () => [] },
  open: { type: Boolean, default: false },
  index: { type: Number, default: 0 },
})
const emit = defineEmits(['update:open', 'update:index', 'borrar'])

const dialogo = ref(null)
const btnCerrar = ref(null)
let foco = null

const actual = computed(() => props.imagenes[props.index] || null)
const hayPrev = computed(() => props.index > 0)
const hayNext = computed(() => props.index < props.imagenes.length - 1)

function cerrar() {
  emit('update:open', false)
}
function ir(i) {
  if (i < 0 || i > props.imagenes.length - 1) return
  emit('update:index', i)
}

// Si borraron fotos: ajustar el índice o cerrar si no queda ninguna.
watch(() => props.imagenes.length, (n) => {
  if (!props.open) return
  if (n === 0) cerrar()
  else if (props.index > n - 1) emit('update:index', n - 1)
})

// Bloqueo de scroll de fondo, foco al abrir y al cerrar.
let overflowPrevio = ''
watch(() => props.open, async (abierto) => {
  if (abierto) {
    foco = document.activeElement
    overflowPrevio = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', teclado)
    await nextTick()
    btnCerrar.value?.focus()
  } else {
    liberar()
  }
}, { immediate: true })

function liberar() {
  window.removeEventListener('keydown', teclado)
  document.body.style.overflow = overflowPrevio
  if (foco && typeof foco.focus === 'function') foco.focus()
  foco = null
}
onBeforeUnmount(() => { if (props.open) liberar() })

function teclado(e) {
  if (e.key === 'Escape') cerrar()
  else if (e.key === 'ArrowLeft') ir(props.index - 1)
  else if (e.key === 'ArrowRight') ir(props.index + 1)
  else if (e.key === 'Tab' && dialogo.value) {
    // Mantener el foco dentro del visor.
    const f = [...dialogo.value.querySelectorAll('button, a[href]')]
    if (!f.length) return
    const primero = f[0]
    const ultimo = f[f.length - 1]
    if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus() }
    else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus() }
  }
}

// «Atrás» cierra el visor sin salir del evento.
onBeforeRouteLeave(() => {
  if (props.open) {
    cerrar()
    return false
  }
})

// Deslizar con un dedo; un pellizco o un gesto mayormente vertical no cambia de foto.
const toques = new Map()
let inicio = null
let multi = false
function alBajar(e) {
  toques.set(e.pointerId, true)
  if (toques.size > 1) multi = true
  else { multi = false; inicio = { x: e.clientX, y: e.clientY } }
}
function alSubir(e) {
  toques.delete(e.pointerId)
  if (toques.size > 0 || !inicio) return
  const { x, y } = inicio
  inicio = null
  if (multi || (window.visualViewport && window.visualViewport.scale > 1.05)) return
  const dx = e.clientX - x
  const dy = e.clientY - y
  if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return
  ir(props.index + (dx < 0 ? 1 : -1))
}
function alCancelar(e) {
  toques.delete(e.pointerId)
  if (!toques.size) inicio = null
  multi = true
}
</script>

<template>
  <Teleport to="body">
    <div v-if="open && actual" ref="dialogo" class="visor" role="dialog" aria-modal="true" aria-label="Visor de fotos">
      <div class="visor-barra">
        <span class="visor-contador" aria-live="polite">{{ index + 1 }} / {{ imagenes.length }}</span>
        <div class="visor-acciones">
          <a class="visor-btn" :href="actual.url" :download="actual.title || 'foto'" aria-label="Descargar foto">⬇</a>
          <button v-if="actual.borrable" type="button" class="visor-btn visor-btn-borrar" aria-label="Borrar foto" @click="emit('borrar', actual)">🗑</button>
          <button ref="btnCerrar" type="button" class="visor-btn" aria-label="Cerrar" @click="cerrar">✕</button>
        </div>
      </div>

      <div class="visor-escenario" @pointerdown="alBajar" @pointerup="alSubir" @pointercancel="alCancelar">
        <img :key="actual.url" :src="actual.url" :alt="actual.title" class="visor-img" draggable="false" />
        <button v-if="hayPrev" type="button" class="visor-nav visor-prev" aria-label="Foto anterior" @click.stop="ir(index - 1)">‹</button>
        <button v-if="hayNext" type="button" class="visor-nav visor-next" aria-label="Foto siguiente" @click.stop="ir(index + 1)">›</button>
      </div>

      <div class="visor-pie">
        <strong v-if="actual.title" class="visor-titulo">{{ actual.title }}</strong>
        <span v-if="actual.caption" class="visor-leyenda">{{ actual.caption }}</span>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.visor {
  position: fixed;
  inset: 0;
  z-index: 2000;
  display: flex;
  flex-direction: column;
  background: rgba(0, 0, 0, 0.94);
  color: #fff;
  padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
}
.visor-barra {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.25rem 0.5rem;
}
.visor-contador { font-weight: 600; padding-left: 0.5rem; }
.visor-acciones { display: flex; gap: 0.25rem; }
.visor-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 44px;
  min-height: 44px;
  border: 0;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
  font-size: 1.25rem;
  line-height: 1;
  text-decoration: none;
}
.visor-btn:hover { background: rgba(255, 255, 255, 0.25); color: #fff; }
.visor-btn:focus-visible, .visor-nav:focus-visible { outline: 3px solid #fff; outline-offset: 2px; }
.visor-escenario {
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  touch-action: pinch-zoom;
}
.visor-img { max-width: 100%; max-height: 100%; object-fit: contain; user-select: none; }
.visor-nav {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  min-width: 44px;
  min-height: 44px;
  border: 0;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.55);
  color: #fff;
  font-size: 1.75rem;
  line-height: 1;
}
.visor-prev { left: 0.5rem; }
.visor-next { right: 0.5rem; }
.visor-pie {
  display: flex;
  flex-direction: column;
  padding: 0.5rem 1rem 0.75rem;
  text-align: center;
  overflow-wrap: anywhere;
}
.visor-leyenda { font-size: 0.875rem; color: #d0d0d0; }
</style>
