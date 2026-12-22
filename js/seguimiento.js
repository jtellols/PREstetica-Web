// Seguimiento en el iPad: elegir varias fotos a la vez (como «Añadir fotos del PC…» del programa) y leerlas de una en una,
// ya reducidas, para subirlas sin cargar todas en memoria. Sin «capture»: el iPad ofrece él solo la cámara o la fototeca.

let archivos = [];

/** Abre el selector de fotos. Devuelve cuántas se han elegido (0 si se cancela). */
export function elegir() {
    return new Promise(resolve => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.multiple = true;
        input.style.display = 'none';
        document.body.appendChild(input);
        input.addEventListener('cancel', () => { input.remove(); archivos = []; resolve(0); });
        input.onchange = () => {
            archivos = Array.from(input.files || []);
            input.remove();
            resolve(archivos.length);
        };
        input.click();
    });
}

/** La foto número «i» de las elegidas, reducida a «lado» px (y la miniatura a «ladoMini»), en JPEG y base64. */
export async function leer(i, lado, ladoMini) {
    const archivo = archivos[i];
    if (!archivo) return null;
    const nombre = archivo.name || 'foto.jpg';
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
        return { imagen: imagen, miniatura: miniatura, nombre: nombre, error: null };
    } catch (e) {
        return { imagen: null, miniatura: null, nombre: nombre, error: 'formato de imagen no admitido' };
    }
}

/** Olvida las fotos elegidas. */
export function soltar() { archivos = []; }
