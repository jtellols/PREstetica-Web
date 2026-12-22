// Compras (iPad): imprimir el pedido de compra sin el resto de la app (en el iPad, desde imprimir también se guarda en PDF
// o se comparte). Se copia el documento al final de la página, al imprimir se oculta todo lo demás y al terminar se quita.

let estilo = null;

export function imprimir(id) {
    const origen = document.getElementById(id);
    if (!origen) return;
    document.querySelectorAll('.compras-impresion').forEach(e => e.remove());
    if (!estilo) {
        estilo = document.createElement('style');
        estilo.textContent =
            '.compras-impresion { display: none; }' +
            '@page { size: A4; margin: 14mm; }' +
            '@media print {' +
            '  html, body { height: auto !important; overflow: visible !important; background: #fff !important; }' +
            '  body > *:not(.compras-impresion) { display: none !important; }' +
            '  .compras-impresion { display: block !important; }' +
            '}';
        document.head.appendChild(estilo);
    }
    const copia = origen.cloneNode(true);
    copia.removeAttribute('id');
    copia.classList.add('compras-impresion');
    document.body.appendChild(copia);
    const quitar = () => { copia.remove(); window.removeEventListener('afterprint', quitar); };
    window.addEventListener('afterprint', quitar);
    window.print();
}
