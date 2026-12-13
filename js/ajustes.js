// Ajustes (iPad): insertar una variable de los textos de los avisos donde está el cursor.

/** Mete «texto» en el campo, donde está el cursor (o al final), deja el cursor detrás y devuelve el texto completo. */
export function insertar(campo, texto) {
    if (!campo) return null;
    const valor = campo.value ?? '';
    const desde = typeof campo.selectionStart === 'number' ? campo.selectionStart : valor.length;
    const hasta = typeof campo.selectionEnd === 'number' ? campo.selectionEnd : desde;
    campo.value = valor.slice(0, desde) + texto + valor.slice(hasta);
    const pos = desde + texto.length;
    campo.focus();
    try { campo.setSelectionRange(pos, pos); } catch { }
    return campo.value;
}
