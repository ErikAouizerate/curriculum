export const HASH_KEY = "cv";
/** Display order of the skills section, only present once it differs from the catalog order. */
export const ORDER_KEY = "ord";

export interface CvFragment {
  code: string | null;
  order: string | null;
}

export function readCvFragment(): CvFragment {
  if (typeof window === "undefined") return { code: null, order: null };
  const params = new URLSearchParams(window.location.hash.slice(1));
  return { code: params.get(HASH_KEY), order: params.get(ORDER_KEY) };
}

export function writeCvFragment(fragment: CvFragment, push: boolean, state: unknown = null): void {
  if (typeof window === "undefined") return;
  const params = new URLSearchParams(window.location.hash.slice(1));
  if (fragment.code) params.set(HASH_KEY, fragment.code);
  if (fragment.order) {
    params.set(ORDER_KEY, fragment.order);
  } else {
    params.delete(ORDER_KEY);
  }
  const url = `${window.location.pathname}${window.location.search}#${params.toString()}`;
  if (push) {
    window.history.pushState(state, "", url);
  } else {
    window.history.replaceState(state, "", url);
  }
}
