// Business Intelligence (iPad): avisa a la gráfica de su tamaño para dibujarla en píxeles, como en el PC.
// observar(elemento, dotnet) llama a dotnet.Medido(ancho, alto) al empezar y cada vez que cambia; devuelve { dejar() }.
export function observar(elemento, dotnet) {
    let ancho = -1, alto = -1;
    const avisar = () => {
        const r = elemento.getBoundingClientRect();
        const a = Math.round(r.width), h = Math.round(r.height);
        if (a === ancho && h === alto) return;
        ancho = a; alto = h;
        dotnet.invokeMethodAsync('Medido', a, h);
    };
    const ro = new ResizeObserver(avisar);
    ro.observe(elemento);
    avisar();
    return { dejar: () => ro.disconnect() };
}
