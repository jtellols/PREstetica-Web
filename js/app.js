// Utilidades del navegador para la app web de Pablo Rubio Dermoestética (se llaman desde C# con IJSRuntime).
window.pre = {
    // ---------- Almacén local (sesión recordada en este iPhone/iPad) ----------
    // Enlace de invitación o de cambio de contraseña de Supabase: trae los datos tras el # de la dirección. Se leen y se quitan de
    // la dirección (para que el código no quede en el historial ni al recargar). Null si la dirección no trae nada de eso.
    leerEnlace: () => {
        const h = location.hash;
        if (!h || h.length < 2 || !/(^|[#&])(access_token|error)=/.test(h)) return null;
        try { history.replaceState(null, '', location.pathname + location.search); } catch { }
        return h.substring(1);
    },
    leer: k => { try { return localStorage.getItem('pre.' + k); } catch { return null; } },
    guardar: (k, v) => {
        try { if (v === null || v === undefined) localStorage.removeItem('pre.' + k); else localStorage.setItem('pre.' + k, v); } catch { }
    },

    // ---------- Avisos (en el iPhone salen como los del sistema) ----------
    aviso: m => alert(m),
    confirmar: m => confirm(m),
    pedir: (m, v) => prompt(m, v ?? ''),

    // ---------- Navegación ----------
    abrir: url => { window.location.href = url; },
    atras: () => history.back(),
    arriba: () => window.scrollTo(0, 0),
    // Sube al principio la ventana de encima (al pasar de rellenar un documento a firmarlo)
    subirVentana: () => { const v = document.querySelectorAll('.ventana-cuerpo'); if (v.length) v[v.length - 1].scrollTop = 0; },

    // ---------- Aspecto ----------
    // Colores de la paleta elegida en el PC (variables CSS)
    colores: vars => {
        const raiz = document.documentElement.style;
        for (const k in vars) raiz.setProperty(k, vars[k]);
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta && vars['--fondo']) meta.setAttribute('content', vars['--fondo']);
    },
    // iPad u ordenador: el lado corto de la pantalla mide 700 px o más (el iPad mini tiene 744; los iPhone, menos de 450)
    // (si el navegador no da el tamaño de la pantalla, se usa el de la ventana)
    pantallaGrande: () => (Math.min(screen.width, screen.height) || Math.min(innerWidth, innerHeight)) >= 700,

    // ---------- Archivos ----------
    descargar: (nombre, tipo, base64) => {
        const bin = atob(base64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        const url = URL.createObjectURL(new Blob([bytes], { type: tipo }));
        const a = document.createElement('a');
        a.href = url;
        a.download = nombre;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
    },

    // ---------- Adjuntar un archivo (PDF, imagen…): { nombre, tipo, datos (base64) } o null si se cancela ----------
    elegirArchivo: acepta => new Promise((resolve, reject) => {
        const input = document.createElement('input');
        input.type = 'file';
        if (acepta) input.accept = acepta;
        input.style.display = 'none';
        document.body.appendChild(input);
        input.addEventListener('cancel', () => { input.remove(); resolve(null); });
        input.onchange = () => {
            const archivo = input.files && input.files[0];
            input.remove();
            if (!archivo) { resolve(null); return; }
            const lector = new FileReader();
            lector.onload = () => resolve({ nombre: archivo.name, tipo: archivo.type || '', datos: String(lector.result).split(',')[1] || '' });
            lector.onerror = () => reject(new Error('No se ha podido leer el archivo.'));
            lector.readAsDataURL(archivo);
        };
        input.click();
    }),

    // Comprobante de un cobro con tarjeta: PDF tal cual; captura o foto, reducida y en JPEG (también las HEIC del iPhone, que
    // el PC no abre). { nombre, tipo, datos (base64) } o null si se cancela
    elegirComprobante: () => new Promise((resolve, reject) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*,application/pdf';
        input.style.display = 'none';
        document.body.appendChild(input);
        input.addEventListener('cancel', () => { input.remove(); resolve(null); });
        input.onchange = async () => {
            const archivo = input.files && input.files[0];
            input.remove();
            if (!archivo) { resolve(null); return; }
            try {
                if (archivo.type === 'application/pdf' || /\.pdf$/i.test(archivo.name)) {
                    const lector = new FileReader();
                    lector.onload = () => resolve({ nombre: archivo.name, tipo: 'application/pdf', datos: String(lector.result).split(',')[1] || '' });
                    lector.onerror = () => reject(new Error('No se ha podido leer el archivo.'));
                    lector.readAsDataURL(archivo);
                    return;
                }
                const bmp = await createImageBitmap(archivo, { imageOrientation: 'from-image' });
                const escala = Math.min(1, 2200 / Math.max(bmp.width, bmp.height));
                const c = document.createElement('canvas');
                c.width = Math.max(1, Math.round(bmp.width * escala));
                c.height = Math.max(1, Math.round(bmp.height * escala));
                const g = c.getContext('2d');
                g.fillStyle = '#fff';
                g.fillRect(0, 0, c.width, c.height);
                g.drawImage(bmp, 0, 0, c.width, c.height);
                if (bmp.close) bmp.close();
                resolve({ nombre: (archivo.name || 'comprobante').replace(/\.[^.]*$/, '') + '.jpg', tipo: 'image/jpeg', datos: c.toDataURL('image/jpeg', 0.88).split(',')[1] });
            } catch { reject(new Error('No se ha podido leer la imagen. Elige una captura, una foto o un PDF.')); }
        };
        input.click();
    }),

    // Copia un texto para pegarlo en otra app. Devuelve si se ha podido
    copiar: async texto => {
        try { await navigator.clipboard.writeText(texto); return true; } catch { return false; }
    },

    // ---------- Logo propio (Ajustes → Logo) ----------
    // Elige una imagen y la devuelve reducida como dirección de datos («data:image/png;base64,…»), o null si se cancela.
    // PNG si tiene partes transparentes (se conservan); si no, JPEG, que pesa mucho menos. Si aun así pasa de ~600 KB, se reduce más.
    elegirLogo: lado => new Promise((resolve, reject) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.style.display = 'none';
        document.body.appendChild(input);
        input.addEventListener('cancel', () => { input.remove(); resolve(null); });
        input.onchange = async () => {
            const archivo = input.files && input.files[0];
            input.remove();
            if (!archivo) { resolve(null); return; }
            const url = URL.createObjectURL(archivo);
            try {
                const img = new Image();
                img.src = url;
                await img.decode();
                const ancho0 = img.naturalWidth || img.width, alto0 = img.naturalHeight || img.height;
                if (!ancho0 || !alto0) throw new Error('La imagen no tiene tamaño.');
                for (let max = lado; max >= 96; max = Math.round(max * 0.75)) {
                    const escala = Math.min(1, max / Math.max(ancho0, alto0));
                    const c = document.createElement('canvas');
                    c.width = Math.max(1, Math.round(ancho0 * escala));
                    c.height = Math.max(1, Math.round(alto0 * escala));
                    const g = c.getContext('2d', { willReadFrequently: true });
                    g.drawImage(img, 0, 0, c.width, c.height);
                    const px = g.getImageData(0, 0, c.width, c.height).data;
                    let transparente = false;
                    for (let i = 3; i < px.length; i += 4) { if (px[i] < 250) { transparente = true; break; } }
                    if (!transparente) {   // sin transparencia, JPEG: el fondo blanco por si acaso
                        const f = document.createElement('canvas');
                        f.width = c.width; f.height = c.height;
                        const gf = f.getContext('2d');
                        gf.fillStyle = '#fff'; gf.fillRect(0, 0, f.width, f.height); gf.drawImage(c, 0, 0);
                        const jpeg = f.toDataURL('image/jpeg', 0.9);
                        if (jpeg.length <= 600000) { resolve(jpeg); return; }
                    } else {
                        const png = c.toDataURL('image/png');
                        if (png.length <= 600000) { resolve(png); return; }
                    }
                }
                throw new Error('La imagen pesa demasiado incluso reducida. Prueba con otra.');
            } catch (e) { reject(new Error('No se ha podido leer la imagen: ' + (e && e.message ? e.message : e))); }
            finally { URL.revokeObjectURL(url); }
        };
        input.click();
    }),

    // ---------- Imprimir (el iPad ofrece también guardar como PDF o compartir) ----------
    imprimir: () => window.print(),

    // ---------- Fotos ----------
    // Elige una foto (cámara o galería) y la devuelve reducida en JPEG, en base64: { imagen, miniatura, nombre }, o null si se cancela.
    // El navegador gira la foto según su orientación (EXIF) al dibujarla.
    elegirFoto: (camara, lado, ladoMini) => new Promise((resolve, reject) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        if (camara) input.capture = 'environment';
        input.style.display = 'none';
        document.body.appendChild(input);
        input.addEventListener('cancel', () => { input.remove(); resolve(null); });
        input.onchange = async () => {
            const archivo = input.files && input.files[0];
            input.remove();
            if (!archivo) { resolve(null); return; }
            try {
                const bmp = await createImageBitmap(archivo, { imageOrientation: 'from-image' });
                const reducir = (max, calidad) => {
                    const escala = Math.min(1, max / Math.max(bmp.width, bmp.height));
                    const c = document.createElement('canvas');
                    c.width = Math.max(1, Math.round(bmp.width * escala));
                    c.height = Math.max(1, Math.round(bmp.height * escala));
                    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
                    return c.toDataURL('image/jpeg', calidad).split(',')[1];
                };
                const imagen = reducir(lado, 0.85);
                const miniatura = reducir(ladoMini, 0.8);
                if (bmp.close) bmp.close();
                resolve({ imagen: imagen, miniatura: miniatura, nombre: archivo.name || 'foto.jpg' });
            } catch (e) { reject(new Error('No se ha podido leer la foto: ' + (e && e.message ? e.message : e))); }
        };
        input.click();
    })
};

// ---------- Parte visible de la pantalla ----------
// En el iPhone/iPad, al salir el teclado la pantalla no se encoge: el teclado se pone encima y tapa lo de abajo (los botones de una
// ventana, por ejemplo). Se publica en --vv-top y --vv-alto lo que de verdad se ve, y las ventanas y selectores se ajustan a eso.
// Con zoom (pellizco) no se aplica, para no descolocar nada.
(function () {
    const v = window.visualViewport;
    if (!v) return;
    const raiz = document.documentElement.style;
    let espera = 0;
    const ajustar = () => {
        espera = 0;
        if (v.scale > 1.02) { raiz.removeProperty('--vv-top'); raiz.removeProperty('--vv-alto'); return; }
        raiz.setProperty('--vv-top', Math.max(0, Math.round(v.offsetTop)) + 'px');
        raiz.setProperty('--vv-alto', Math.round(v.height) + 'px');
    };
    const pedir = () => { if (!espera) espera = requestAnimationFrame(ajustar); };
    v.addEventListener('resize', pedir);
    v.addEventListener('scroll', pedir);
    window.addEventListener('orientationchange', () => setTimeout(ajustar, 300));
    ajustar();
    // Al enfocar un campo, que quede a la vista dentro de su ventana (el teclado tarda un momento en salir)
    document.addEventListener('focusin', e => {
        const el = e.target;
        if (!el || !el.matches || !el.matches('input, select, textarea')) return;
        if (!el.closest('.ventana-cuerpo, .selector')) return;
        setTimeout(() => { try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch { } }, 350);
    });
})();

// ---------- Versión nueva ----------
// La app se guarda en el iPhone para abrir rápido. Cuando se publica una versión nueva, se descarga sola y aquí se ofrece
// cargarla (no se recarga sin avisar, para no perder lo que se esté escribiendo).
(function () {
    if (!('serviceWorker' in navigator)) return;
    let recargando = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (recargando) return;
        recargando = true;
        window.location.reload();
    });
    const ofrecer = trabajador => {
        if (document.getElementById('version-nueva')) return;
        const aviso = document.createElement('button');
        aviso.id = 'version-nueva';
        aviso.type = 'button';
        aviso.textContent = 'Hay una versión nueva de la app. Toca aquí para cargarla.';
        aviso.onclick = () => { aviso.disabled = true; trabajador.postMessage({ tipo: 'activar' }); };
        document.body.appendChild(aviso);
    };
    const vigilar = reg => {
        if (reg.waiting && navigator.serviceWorker.controller) ofrecer(reg.waiting);
        reg.addEventListener('updatefound', () => {
            const nuevo = reg.installing;
            if (!nuevo) return;
            nuevo.addEventListener('statechange', () => {
                if (nuevo.state === 'installed' && navigator.serviceWorker.controller) ofrecer(nuevo);
            });
        });
    };
    navigator.serviceWorker.register('service-worker.js', { updateViaCache: 'none' }).then(reg => {
        vigilar(reg);
        // Al volver a la app (estaba en segundo plano), mira si hay versión nueva
        document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => { }); });
    }).catch(() => { });

    // «Buscar actualizaciones» en Más: 'nueva', 'al-dia' o 'sin' (sin servicio, por ejemplo en pruebas)
    window.pre.buscarVersion = async () => {
        const reg = await navigator.serviceWorker.getRegistration();
        if (!reg) return 'sin';
        try { await reg.update(); } catch { return 'error'; }
        if (reg.waiting || reg.installing) { if (reg.waiting) ofrecer(reg.waiting); return 'nueva'; }
        return 'al-dia';
    };
})();
