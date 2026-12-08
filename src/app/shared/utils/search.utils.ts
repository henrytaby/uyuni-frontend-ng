import { FilterService } from 'primeng/api';

/**
 * Normaliza un texto eliminando tildes/diacríticos y convirtiendo a minúsculas.
 */
export function normalizeSearchText(text: unknown): string {
  return String(text ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/**
 * Registra el filtro `contains` en PrimeNG FilterService con coincidencia insensible
 * a tildes, prefijo `#` opcional y múltiples tokens separados por espacios.
 */
export function registerAccentInsensitiveContainsFilter(filterService: FilterService): void {
  filterService.register('contains', (value: unknown, filter: string) => {
    const cleanFilter = normalizeSearchText(filter).trim();
    if (!cleanFilter) return true;
    const val = normalizeSearchText(value);
    if (val.includes(cleanFilter)) return true;

    const strippedFilter = cleanFilter.replace(/^#\s*/, '');
    if (strippedFilter.length > 0 && val.includes(strippedFilter)) return true;

    const tokens = cleanFilter.split(/\s+/).filter(t => t.length > 0);
    if (tokens.length > 1) {
      const allTokensMatch = tokens.every(token => {
        const strippedToken = token.replace(/^#\s*/, '');
        return val.includes(token) || (strippedToken.length > 0 && val.includes(strippedToken));
      });
      if (allTokensMatch) return true;
    }

    return false;
  });
}

/**
 * Obtiene iniciales de 2 letras para placeholder de avatar de producto.
 */
export function getProductInitials(name?: string | null): string {
  if (!name) return 'PR';
  const words = name.trim().split(/\s+/);
  if (words.length >= 2) {
    return `${words[0].charAt(0)}${words[1].charAt(0)}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}
