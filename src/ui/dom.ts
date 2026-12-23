// Small tools for everything that is written on the glass.
type Kid = Node | string | null | undefined | false;
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, a: Record<string, any> = {}, ...k: (Kid | Kid[])[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const n in a) {
    const v = a[n];
    if (n === 'class') e.className = v;
    else if (n === 'html') e.innerHTML = v;
    else if (n.startsWith('on') && typeof v === 'function') (e as any)[n.toLowerCase()] = v;
    else if (v === true) e.setAttribute(n, '');
    else if (v !== false && v != null) e.setAttribute(n, String(v));
  }
  for (const c of k.flat()) if (c || c === '') e.append(c as any);
  return e;
}
/** text for `html`: *stress*, **bold**, and nothing else gets through */
export const fmt = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<i>$1</i>');
/** the same without any marks, for places that can only show plain letters */
export const plain = (s: string) => s.replace(/\*+/g, '');
export const MOTH =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="wl" d="M12 11C8 4 2 4 2 8c0 4 5 5 10 4zM12 13c-5 0-7 3-5 6 2 2 5-1 5-6z" fill="#f7ecd6"/><path class="wr" d="M12 11c4-7 10-7 10-3 0 4-5 5-10 4zM12 13c5 0 7 3 5 6-2 2-5-1-5-6z" fill="#f7ecd6"/><path d="M12 8v9" stroke="#8a744c" stroke-width="2" stroke-linecap="round"/></svg>';
