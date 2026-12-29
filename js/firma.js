// Cuadro de firma del consentimiento (Componentes/FirmaPad.razor): se firma con el dedo o con el Apple Pencil.
// Los trazos se guardan en coordenadas relativas al cuadro (0..1), así se vuelven a dibujar igual si el iPad gira
// y la imagen que se guarda tiene siempre el mismo tamaño (600 × 200 px, fondo transparente).

const TINTA = '#201B0D';
const SALIDA = { ancho: 600, alto: 200 };

export function iniciar(lienzo, pagina) {
    const estado = { trazos: [], actual: null, longitud: 0, pagina };
    lienzo._firma = estado;

    const ctx = lienzo.getContext('2d');

    function ajustar() {
        const r = lienzo.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        const w = Math.max(1, Math.round(r.width * dpr));
        const h = Math.max(1, Math.round(r.height * dpr));
        if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h; }
        dibujar();
    }

    function punto(e) {
        const r = lienzo.getBoundingClientRect();
        return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
    }

    function trazar(c, trazo, ancho, alto, grosor) {
        if (trazo.length === 0) return;
        c.beginPath();
        const p0 = trazo[0];
        c.moveTo(p0[0] * ancho, p0[1] * alto);
        if (trazo.length === 1) c.lineTo(p0[0] * ancho + 0.01, p0[1] * alto);
        for (let i = 1; i < trazo.length - 1; i++) {
            // curva suave: cada punto es el control y se llega a la mitad del tramo siguiente
            const a = trazo[i], b = trazo[i + 1];
            c.quadraticCurveTo(a[0] * ancho, a[1] * alto, (a[0] + b[0]) / 2 * ancho, (a[1] + b[1]) / 2 * alto);
        }
        if (trazo.length > 1) {
            const u = trazo[trazo.length - 1];
            c.lineTo(u[0] * ancho, u[1] * alto);
        }
        c.lineWidth = grosor;
        c.lineCap = 'round';
        c.lineJoin = 'round';
        c.strokeStyle = TINTA;
        c.stroke();
    }

    function dibujar() {
        ctx.clearRect(0, 0, lienzo.width, lienzo.height);
        const grosor = Math.max(2, lienzo.width / 220);
        for (const t of estado.trazos) trazar(ctx, t, lienzo.width, lienzo.height, grosor);
    }

    function avisar() {
        const hay = estado.longitud >= 0.2;
        if (estado.avisado !== hay) {
            estado.avisado = hay;
            pagina.invokeMethodAsync('AlFirmar', hay);
        }
    }

    lienzo.addEventListener('pointerdown', e => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        e.preventDefault();
        lienzo.setPointerCapture(e.pointerId);
        estado.actual = [punto(e)];
        estado.trazos.push(estado.actual);
        dibujar();
    });

    lienzo.addEventListener('pointermove', e => {
        if (!estado.actual) return;
        e.preventDefault();
        const eventos = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
        for (const ev of (eventos.length ? eventos : [e])) {
            const p = punto(ev);
            const ant = estado.actual[estado.actual.length - 1];
            estado.longitud += Math.hypot(p[0] - ant[0], (p[1] - ant[1]) * lienzo.height / lienzo.width);
            estado.actual.push(p);
        }
        dibujar();
    });

    const soltar = e => {
        if (!estado.actual) return;
        estado.actual = null;
        avisar();
    };
    lienzo.addEventListener('pointerup', soltar);
    lienzo.addEventListener('pointercancel', soltar);
    // Evita que el iPad haga zoom o desplace la ventana mientras se firma
    lienzo.addEventListener('touchstart', e => e.preventDefault(), { passive: false });

    estado.observador = new ResizeObserver(ajustar);
    estado.observador.observe(lienzo);
    ajustar();
}

export function borrar(lienzo) {
    const e = lienzo && lienzo._firma;
    if (!e) return;
    e.trazos = []; e.actual = null; e.longitud = 0;
    lienzo.getContext('2d').clearRect(0, 0, lienzo.width, lienzo.height);
    if (e.avisado) { e.avisado = false; e.pagina.invokeMethodAsync('AlFirmar', false); }
}

// PNG de la firma en base64 (sin el prefijo «data:»); null si no hay firma
export function png(lienzo) {
    const e = lienzo && lienzo._firma;
    if (!e || e.longitud < 0.2) return null;
    const fuera = document.createElement('canvas');
    fuera.width = SALIDA.ancho; fuera.height = SALIDA.alto;
    const c = fuera.getContext('2d');
    // El cuadro de la pantalla puede tener otra proporción: se mantiene el grosor y se estira el dibujo al tamaño de salida
    for (const t of e.trazos) {
        if (t.length === 0) continue;
        c.beginPath();
        c.moveTo(t[0][0] * fuera.width, t[0][1] * fuera.height);
        if (t.length === 1) c.lineTo(t[0][0] * fuera.width + 0.01, t[0][1] * fuera.height);
        for (let i = 1; i < t.length - 1; i++)
            c.quadraticCurveTo(t[i][0] * fuera.width, t[i][1] * fuera.height,
                (t[i][0] + t[i + 1][0]) / 2 * fuera.width, (t[i][1] + t[i + 1][1]) / 2 * fuera.height);
        if (t.length > 1) c.lineTo(t[t.length - 1][0] * fuera.width, t[t.length - 1][1] * fuera.height);
        c.lineWidth = 3.2; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = TINTA; c.stroke();
    }
    return fuera.toDataURL('image/png').split(',')[1];
}

export function soltar(lienzo) {
    const e = lienzo && lienzo._firma;
    if (e && e.observador) e.observador.disconnect();
}
