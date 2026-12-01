// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
  namespace App {
    // interface Error {}
    // interface Locals {}
    // interface PageData {}
    // interface PageState {}
    // interface Platform {}
  }

  interface Window {
    /** Umami Cloud tracker; absent in dev, without `PUBLIC_UMAMI_WEBSITE_ID` or when blocked. */
    umami?: { track: (event: string, data?: Record<string, string | number | boolean>) => void };
  }
}

export {};
