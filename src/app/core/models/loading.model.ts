/**
 * Categoría de una petición HTTP según el feedback visual que debe producir.
 *
 * - `read`: consultas (GET/HEAD). Alimentan el indicador global no bloqueante.
 * - `write`: mutaciones (POST/PUT/PATCH/DELETE). Se reflejan en el control local
 *   que disparó la acción (botón con `loading`), nunca bloquean la interfaz.
 */
export type LoaderKind = 'read' | 'write';

/** Tiempo mínimo antes de mostrar el indicador (evita parpadeos en respuestas rápidas). */
export const LOADER_DEBOUNCE_MS = 200;

/** Tiempo mínimo que el indicador permanece visible una vez mostrado. */
export const LOADER_MIN_VISIBLE_MS = 400;

/** Umbral a partir del cual se registra una advertencia de carga anormalmente larga. */
export const LOADER_WATCHDOG_MS = 20_000;

/** Tiempo máximo de espera para lecturas (GET/HEAD) antes de abortar y liberar el indicador. */
export const READ_REQUEST_TIMEOUT_MS = 60_000;
