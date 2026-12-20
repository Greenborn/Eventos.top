#!/usr/bin/env python3
"""Auditoría de usabilidad móvil: recorre las vistas con la API simulada.

Uso (con un servidor Vite ya levantado):
  python3 scripts/auditoria-movil.py --base http://localhost:5199 --salida /ruta/capturas [--vistas home,crear] [--anchos 320,390]
Requiere playwright para Python con chromium. No toca el back real: intercepta /api/ y los tiles.
Mide: desborde horizontal, objetivos táctiles < 44 px, campos < 16 px (zoom en iOS),
campos sin etiqueta y errores de consola. Guarda una captura por vista y tamaño.
"""
import argparse, base64, json, pathlib, re
from playwright.sync_api import sync_playwright

LARGO = 'Encuentro Interprovincial de Fotografía Urbana y Arquitectura Contemporánea 2027'
PNG = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPj/HwADBwIAMCbHYQAAAABJRU5ErkJggg==')
F = '2027-03-20T22:00:00.000Z'
EV = dict(id=1, slug='demo', titulo=LARGO, descripcion='Primera línea del detalle.\nSegunda línea https://ejemplo.com/' + 'a' * 60,
          estado='publicado', fecha_inicio=F, fecha_fin=None, lugar_nombre='Centro Cultural Universitario', direccion='Yrigoyen 662',
          ciudad='Tandil', capacidad=100, precio_base=1500, moneda='ARS', cover_url='https://img.test/p.png', lat=-37.32, lng=-59.13)
INV = [dict(id=i, event_id=1, email=e, nombre=n, mensaje='Te espero', token=f't{i}', estado=s, created_at=F, updated_at=F)
       for i, (e, n, s) in enumerate([('una.direccion.de.correo.muy.larga.sin.cortes@subdominio.ejemplo.com.ar', 'María Fernanda', 'pendiente'),
                                     ('b@ejemplo.com', None, 'aceptada'), (None, 'Juan', 'cancelada')], 1)]
REP = dict(id=1, evento_titulo=LARGO, created_at=F, estado='resuelto', motivo='contenido_inapropiado', accion='advertencia',
           descripcion='Descripción del reporte.', nota_admin='Nota', evento_estado='publicado',
           organizador_email='organizador.con.correo.largo@subdominio.ejemplo.com.ar', reportante_email=None, reportante_contacto='x@y.com',
           mensajes=[dict(id=1, autor_tipo='admin', mensaje='Hola', created_at=F, canal_comunicacion='soporte@ejemplo.com')])
FOTOS = [dict(id=i, nombre_original=f'IMG_2027032{i}_220000000_HDR.jpg', mime='image/png', tamano=1, created_at=F, user_id=1, subido_por='luz', propia=True) for i in range(1, 7)]

def api(ruta, metodo, organizador):
    p = re.sub(r'^.*/api', '', ruta.split('?')[0])
    tabla = [
        (r'/user/me', dict(id=1, email='a@b.com', username='a')), (r'/admin/acceso', {}),
        (r'/eventos/mios', [EV, {**EV, 'id': 2, 'titulo': 'Asado', 'estado': 'cancelado'}]),
        (r'/eventos/invitaciones/mias', [dict(id=1, estado='pendiente', event_id=1, slug='demo', titulo=LARGO, fecha_inicio=F, lugar_nombre='Centro', ciudad='Tandil')]),
        (r'/eventos/invitaciones/token/\w+', dict(estado='pendiente', nombre='Juan', mensaje='¡Te espero!', event_id=1, **{k: EV[k] for k in ('slug', 'titulo', 'descripcion', 'fecha_inicio', 'lugar_nombre', 'ciudad')})),
        (r'/eventos/gestion/\d+', {**EV, 'es_organizador': organizador, 'invitaciones': INV}),
        (r'/eventos/\d+/fotos', FOTOS), (r'/eventos', [EV]), (r'/eventos/[\w-]+', EV),
        (r'/reportes/de-mis-eventos|/admin/reportes', [REP, {**REP, 'id': 2}]), (r'/(admin/)?reportes/\d+', REP),
    ]
    if metodo == 'POST' and p == '/eventos': return EV
    return next((d for r, d in tabla if re.fullmatch(r, p)), {})

# nombre: (ruta, con sesión, organizador, selector listo, clic previo a medir)
VISTAS = {
    'home': ('/', False, True, '.hero', None),
    'menu': ('/', True, True, '.hero', '.navbar-toggler'),
    'restringida': ('/restringida', False, True, 'main .btn', None),
    'mis-eventos': ('/mis-eventos', True, True, '.list-group-item', None),
    'crear': ('/eventos/nuevo', True, True, '#titulo', None),
    'crear-mapa': ('/eventos/nuevo', True, True, '#titulo', 'text=Elegir punto en el mapa'),
    'gestion-organizador': ('/eventos/1', True, True, '.gb-galeria-grid__item >> nth=5', None),
    'gestion-asistente': ('/eventos/1', True, False, '.gb-galeria-grid__item >> nth=5', None),
    'lightbox': ('/eventos/1', True, True, '.gb-galeria-grid__item >> nth=5', '.gb-galeria-grid__item >> nth=0'),
    'evento-publico': ('/evento/demo', False, True, 'main h1', None),
    'evento-reportar': ('/evento/demo', False, True, 'main h1', 'text=Reportar este evento'),
    'invitacion': ('/invitacion/t1', False, True, 'main h1', None),
    'invitacion-sesion': ('/invitacion/t1', True, True, 'main h1', None),
    'mis-reportes': ('/mis-reportes', True, True, '.list-group-item', '.list-group-item >> nth=0'),
    'admin': ('/admin/reportes', True, True, '.list-group-item', '.list-group-item >> nth=0'),
}

MEDIR = r"""() => {
  const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' }
  const n = e => `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}.${[...e.classList].slice(0, 4).join('.')} "${(e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 40)}"`
  const r0 = e => { const r = e.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}` }
  const W = document.documentElement.clientWidth
  const recortado = e => { for (let p = e.parentElement; p; p = p.parentElement) if (getComputedStyle(p).overflowX !== 'visible') return true; return false }
  const q = s => [...document.querySelectorAll(s)].filter(vis)
  return {
    ancho: W, scrollWidth: document.documentElement.scrollWidth, alto: document.documentElement.scrollHeight,
    desbordan: q('body *').filter(e => e.getBoundingClientRect().right > W + 1 && !recortado(e)).slice(0, 8).map(e => `${n(e)} der=${Math.round(e.getBoundingClientRect().right)}`),
    tactil: q('a,button,select,input,textarea,label.btn,[role=button]').filter(e => !e.closest('.leaflet-control-attribution') && e.type !== 'file')
      .filter(e => { const r = e.getBoundingClientRect(); return r.height < 43.5 || r.width < 43.5 }).map(e => `${n(e)} ${r0(e)}`),
    camposChicos: q('input,select,textarea').filter(e => parseFloat(getComputedStyle(e).fontSize) < 16).map(n),
    sinEtiqueta: q('input,select,textarea').filter(e => !e.labels?.length && !e.getAttribute('aria-label') && !e.getAttribute('aria-labelledby')).map(e => n(e) + ' ' + (e.placeholder || '')),
  }
}"""

def main():
    a = argparse.ArgumentParser()
    a.add_argument('--base', default='http://localhost:5199'); a.add_argument('--salida', required=True)
    a.add_argument('--vistas', default=''); a.add_argument('--anchos', default='320,390,740,768')
    o = a.parse_args()
    altos = {320: 568, 360: 740, 390: 844, 740: 360, 768: 1024}
    sal = pathlib.Path(o.salida); sal.mkdir(parents=True, exist_ok=True)
    informe, fallas = {}, 0
    with sync_playwright() as p:
        b = p.chromium.launch()
        for w in map(int, o.anchos.split(',')):
            for nombre in (o.vistas.split(',') if o.vistas else VISTAS):
                ruta, sesion, org, listo, clic = VISTAS[nombre]
                ctx = b.new_context(viewport=dict(width=w, height=altos.get(w, 800)), is_mobile=True, has_touch=True, device_scale_factor=2, locale='es-AR', service_workers='block')
                if sesion:
                    ctx.add_init_script("localStorage.setItem('eventos_top_bearer_token','x');localStorage.setItem('eventos_top_unique_id','u');localStorage.setItem('eventos_top_user',JSON.stringify({id:1,email:'a@b.com'}))")
                def atender(rt):
                    u, m = rt.request.url, rt.request.method
                    h = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'}
                    if m == 'OPTIONS': return rt.fulfill(status=204, headers=h)
                    if u.split('?')[0].endswith('/archivo'): return rt.fulfill(body=PNG, content_type='image/png', headers=h)
                    rt.fulfill(json=dict(success=True, data=api(u, m, org)), headers=h)
                ctx.route(re.compile(r'^https?://[^/]+/api/'), atender)
                ctx.route(re.compile(r'^https?://(?!localhost|127\.)'), lambda rt: rt.fulfill(body=PNG, content_type='image/png'))
                pg = ctx.new_page(); errores = []
                pg.on('pageerror', lambda e: errores.append(str(e)))
                pg.on('console', lambda m: errores.append(m.text) if m.type in ('error', 'warning') else None)
                try:
                    pg.goto(f'{o.base}/#{ruta}'); pg.wait_for_selector(listo, timeout=15000)
                    if clic: pg.click(clic, timeout=5000); pg.wait_for_timeout(400)  # transición de menú/modal
                    r = pg.evaluate(MEDIR); r['consola'] = errores
                    pg.screenshot(path=str(sal / f'{nombre}-{w}.png'), full_page=clic is None or nombre in ('mis-reportes', 'admin', 'evento-reportar'))
                except Exception as e:
                    r = dict(FALLO=str(e)[:400], consola=errores); fallas += 1
                informe[f'{nombre}@{w}'] = r; ctx.close()
        b.close()
    (sal / 'informe.json').write_text(json.dumps(informe, ensure_ascii=False, indent=1))
    for k, r in informe.items():
        if 'FALLO' in r: print(k, 'FALLO', r['FALLO'], r['consola']); continue
        print(f"{k}: scroll={r['scrollWidth']}/{r['ancho']} alto={r['alto']} desbordan={len(r['desbordan'])} tactil<44={len(r['tactil'])} campos<16={len(r['camposChicos'])} sinEtiqueta={len(r['sinEtiqueta'])} consola={len(r['consola'])}")
    raise SystemExit(1 if fallas else 0)

main()
