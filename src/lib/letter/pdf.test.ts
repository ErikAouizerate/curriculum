import { describe, expect, it } from "vitest";

import { parseLetter } from "#lib/letter/parse.js";
import { renderLetterPdf } from "#lib/letter/pdf.js";

const HEAD = `Société Générale
29 boulevard Haussmann
75009 Paris
À l'attention de Mme Y

Objet : Candidature au poste d'ingénieur logiciel senior`;

const PARAGRAPH =
  "Je vous adresse ma candidature au poste d'ingénieur logiciel senior. Votre approche du " +
  "développement produit, la place donnée à l'artisanat logiciel et le périmètre de vos équipes " +
  "correspondent à ce que je recherche après douze années passées entre l'édition logicielle et " +
  "le conseil technique.";

function letter(head: string, paragraphs: number) {
  const body = ["Madame, Monsieur,", ...Array.from({ length: paragraphs }, () => PARAGRAPH), "Bien cordialement,"];
  const result = parseLetter(`${head}\n\n${body.join("\n\n")}`);
  if (!result.ok) throw new Error(`unexpected error: ${result.error}`);
  return result.letter;
}

/** Page count from the `/Count` of the page tree. */
function pageCount(pdf: Uint8Array): number {
  const match = /\/Count (\d+)/.exec(Buffer.from(pdf).toString("latin1"));
  if (!match) throw new Error("no page tree");
  return Number(match[1]);
}

describe("renderLetterPdf", () => {
  it("writes a one-page A4 PDF with both fonts embedded", async () => {
    const pdf = await renderLetterPdf(letter(HEAD, 2), new Date(2026, 2, 12));
    expect(Buffer.from(pdf.subarray(0, 5)).toString("latin1")).toBe("%PDF-");
    expect(pageCount(pdf)).toBe(1);
    // Text plus two subset fonts: far below the ~500 KB of the image-heavy CV.
    expect(pdf.byteLength).toBeGreaterThan(5_000);
    expect(pdf.byteLength).toBeLessThan(120_000);
  });

  it("keeps a full letter and its signature on one page by shrinking the body", async () => {
    // Six dense paragraphs: the size a real cover letter reaches before it overflows.
    expect(pageCount(await renderLetterPdf(letter(HEAD, 6), new Date(2026, 2, 12)))).toBe(1);
  });

  it("still spills onto a second page when no body size can hold the text", async () => {
    expect(pageCount(await renderLetterPdf(letter(HEAD, 18), new Date(2026, 2, 12)))).toBeGreaterThan(1);
  });
});
