// Agenda del iPad (Pages/Pc/Agenda.razor): alto de la zona del mes (las casillas se ajustan para que se vean tres semanas,
// como en el PC) y desplazamiento hasta la semana del día elegido.

// Avisa a la página con el alto de la zona ahora y cada vez que cambie (al girar el iPad, por ejemplo)
export function vigilar(zona, pagina) {
    if (!zona) return;
    const avisar = () => pagina.invokeMethodAsync('TamanoCambiado', zona.clientHeight);
    zona._agendaObservador = new ResizeObserver(avisar);
    zona._agendaObservador.observe(zona);
    avisar();
}

export function dejar(zona) {
    if (zona && zona._agendaObservador) {
        zona._agendaObservador.disconnect();
        zona._agendaObservador = null;
    }
}

export function desplazar(zona, arriba) {
    if (zona) zona.scrollTop = arriba;
}

// Desplaza solo si la franja [arriba, arriba + alto] no se ve entera
export function mostrar(zona, arriba, alto) {
    if (!zona) return;
    if (arriba < zona.scrollTop || arriba + alto > zona.scrollTop + zona.clientHeight)
        zona.scrollTop = Math.max(0, arriba - 8);
}
