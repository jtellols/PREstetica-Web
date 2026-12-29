// Mapa facial de la historia clínica (Componentes/MapaFacial.razor): se dibuja encima de la cara con el dedo o el Apple Pencil.
// Los trazos se guardan en coordenadas relativas (0..1), así se pueden recuperar de un borrador y seguir dibujando.

const SALIDA = { ancho: 600, alto: 660 };

export function iniciar(lienzo, fondo, trazos, pagina) {
    const e = { trazos: [], actual: null, color: '#C0392B', fondo: new Image(), pagina };
    try { e.trazos = JSON.parse(trazos || '[]'); } catch { /* trazos ilegibles: en blanco */ }
    lienzo._mapa = e;
    e.fondo.onload = () => ajustar(lienzo);
    e.fondo.src = fondo;

    const punto = ev => {
        const r = lienzo.getBoundingClientRect();
        return [+((ev.clientX - r.left) / r.width).toFixed(4), +((ev.clientY - r.top) / r.height).toFixed(4)];
    };
    lienzo.addEventListener('pointerdown', ev => {
        if (ev.pointerType === 'mouse' && ev.button !== 0) return;
        ev.preventDefault();
        lienzo.setPointerCapture(ev.pointerId);
        e.actual = { c: e.color, p: [punto(ev)] };
        e.trazos.push(e.actual);
        dibujar(lienzo);
    });
    lienzo.addEventListener('pointermove', ev => {
        if (!e.actual) return;
        ev.preventDefault();
        e.actual.p.push(punto(ev));
        dibujar(lienzo);
    });
    const soltar = () => {
        if (!e.actual) return;
        e.actual = null;
        pagina.invokeMethodAsync('AlDibujar');
    };
    lienzo.addEventListener('pointerup', soltar);
    lienzo.addEventListener('pointercancel', soltar);
    lienzo.addEventListener('touchstart', ev => ev.preventDefault(), { passive: false });
    e.observador = new ResizeObserver(() => ajustar(lienzo));
    e.observador.observe(lienzo);
}

function ajustar(lienzo) {
    const r = lienzo.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    if (r.width < 2) return;   // oculto
    lienzo.width = Math.round(r.width * dpr);
    lienzo.height = Math.round(r.height * dpr);
    dibujar(lienzo);
}

function pintar(c, e, ancho, alto) {
    c.fillStyle = '#fff';
    c.fillRect(0, 0, ancho, alto);
    if (e.fondo.complete && e.fondo.naturalWidth) c.drawImage(e.fondo, 0, 0, ancho, alto);
    c.lineWidth = ancho / 150; c.lineCap = 'round'; c.lineJoin = 'round';
    for (const t of e.trazos) {
        c.strokeStyle = t.c;
        c.beginPath();
        c.moveTo(t.p[0][0] * ancho, t.p[0][1] * alto);
        if (t.p.length === 1) c.lineTo(t.p[0][0] * ancho + 0.01, t.p[0][1] * alto);
        for (const p of t.p.slice(1)) c.lineTo(p[0] * ancho, p[1] * alto);
        c.stroke();
    }
}

function dibujar(lienzo) { pintar(lienzo.getContext('2d'), lienzo._mapa, lienzo.width, lienzo.height); }

export function color(lienzo, c) { lienzo._mapa.color = c; }
export function deshacer(lienzo) { lienzo._mapa.trazos.pop(); dibujar(lienzo); }
export function borrar(lienzo) { lienzo._mapa.trazos = []; dibujar(lienzo); }
export function trazos(lienzo) { const t = lienzo._mapa.trazos; return t.length ? JSON.stringify(t) : ''; }

// PNG en base64 de la cara con lo dibujado ('' si no hay nada dibujado)
export function png(lienzo) {
    const e = lienzo._mapa;
    if (!e.trazos.length) return '';
    const fuera = document.createElement('canvas');
    fuera.width = SALIDA.ancho; fuera.height = SALIDA.alto;
    pintar(fuera.getContext('2d'), e, SALIDA.ancho, SALIDA.alto);
    return fuera.toDataURL('image/png').split(',')[1];
}

export function soltar(lienzo) { lienzo?._mapa?.observador?.disconnect(); }
