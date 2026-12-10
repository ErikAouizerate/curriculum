/**
 * The contacts the letter prints, in reading order. The CV header keeps the full
 * `profile.contacts` list; GitHub and the personal site are left out here.
 */
export const letterContactKinds = ["phone", "mail", "linkedin"] as const;
export type LetterContactKind = (typeof letterContactKinds)[number];

/**
 * Tabler Icons path data (`@tabler/icons/dist/icons/*.svg`, MIT), 24×24 viewBox, stroke based.
 * Copied instead of imported: pdfkit draws PDF paths, not Svelte components.
 */
export const icons: Record<LetterContactKind, string[]> = {
  phone: [
    "M6 5a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2v-14",
    "M11 4h2",
    "M12 17v.01",
  ],
  mail: [
    "M3 7a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-10",
    "M3 7l9 6l9 -6",
  ],
  linkedin: [
    "M8 11v5",
    "M8 8v.01",
    "M12 16v-5",
    "M16 16v-3a2 2 0 1 0 -4 0",
    "M3 7a4 4 0 0 1 4 -4h10a4 4 0 0 1 4 4v10a4 4 0 0 1 -4 4h-10a4 4 0 0 1 -4 -4l0 -10",
  ],
};
