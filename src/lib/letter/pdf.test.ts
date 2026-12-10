import { describe, expect, it } from "vitest";

import { parseLetter } from "#lib/letter/parse.js";
import { renderLetterPdf } from "#lib/letter/pdf.js";

const TEXT = `Société Générale
29 boulevard Haussmann
75009 Paris
À l'attention de Mme Y

Objet : Candidature au poste d'ingénieur logiciel senior

Madame, Monsieur,

Je vous adresse ma candidature au poste d'ingénieur logiciel senior. Votre approche du
développement produit, la place donnée à l'artisanat logiciel et le périmètre de vos équipes
correspondent à ce que je recherche après douze années passées entre l'édition logicielle et le
conseil technique.

Mes expériences récentes recouvrent vos besoins : conception d'API, industrialisation des
déploiements, accompagnement des équipes sur les sujets d'intelligence artificielle appliquée.

Je serais heureux d'en discuter avec vous.

Bien cordialement,`;

const PARAGRAPH =
  "Un paragraphe de motivation supplémentaire, dense et factuel, pour vérifier la pagination.";

function letter(text: string) {
  const result = parseLetter(text);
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
    const pdf = await renderLetterPdf(letter(TEXT), new Date(2026, 2, 12));
    expect(Buffer.from(pdf.subarray(0, 5)).toString("latin1")).toBe("%PDF-");
    expect(pageCount(pdf)).toBe(1);
    // Text plus two subset fonts: far below the ~500 KB of the image-heavy CV.
    expect(pdf.byteLength).toBeGreaterThan(5_000);
    expect(pdf.byteLength).toBeLessThan(120_000);
  });

  it("spills a long letter onto a second page instead of truncating it", async () => {
    const long = `${TEXT}\n\n${Array.from({ length: 12 }, () => PARAGRAPH).join("\n\n")}`;
    expect(pageCount(await renderLetterPdf(letter(long), new Date(2026, 2, 12)))).toBe(2);
  });
});
