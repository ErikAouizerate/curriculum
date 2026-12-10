import { describe, expect, it } from "vitest";

import {
  formatLetterDate,
  letterFilename,
  MAX_LETTER_LENGTH,
  parseLetter,
  type LetterModel,
} from "#lib/letter/parse.js";

const LETTER = `Entreprise SAS
12 rue de la Paix
31000 Toulouse
À l'attention de Mme Y

Objet : Candidature au poste d'ingénieur logiciel

Madame, Monsieur,

Je vous adresse ma candidature au poste d'ingénieur logiciel senior.

Mes expériences récentes recouvrent vos besoins.

Bien cordialement,
Erik Aouizerate`;

function letter(text: string): LetterModel {
  const result = parseLetter(text);
  if (!result.ok) throw new Error(`unexpected error: ${result.error}`);
  return result.letter;
}

describe("parseLetter", () => {
  it("splits the recipient block, the subject and the paragraphs", () => {
    expect(letter(LETTER)).toStrictEqual({
      recipient: ["Entreprise SAS", "12 rue de la Paix", "31000 Toulouse", "À l'attention de Mme Y"],
      subject: "Candidature au poste d'ingénieur logiciel",
      paragraphs: [
        "Madame, Monsieur,",
        "Je vous adresse ma candidature au poste d'ingénieur logiciel senior.",
        "Mes expériences récentes recouvrent vos besoins.",
        "Bien cordialement, Erik Aouizerate",
      ],
    });
  });

  it("accepts CRLF line endings and surrounding blank lines", () => {
    expect(letter(`\n\n${LETTER.replace(/\n/g, "\r\n")}\n\n`)).toStrictEqual(letter(LETTER));
  });

  it("matches the subject line in any case and with a non-breaking space", () => {
    const upper = LETTER.replace("Objet :", "OBJET\u00a0:");
    expect(letter(upper).subject).toBe("Candidature au poste d'ingénieur logiciel");
  });

  it("rejoins the wrapped lines of a paragraph", () => {
    const wrapped = LETTER.replace("Mes expériences récentes", "Mes expériences\nrécentes");
    expect(letter(wrapped).paragraphs[2]).toBe("Mes expériences récentes recouvrent vos besoins.");
  });

  it("rejects an empty text", () => {
    expect(parseLetter("   \n\n ")).toStrictEqual({ ok: false, error: "empty" });
  });

  it("rejects a text over the length cap", () => {
    const long = `${LETTER}\n${"x".repeat(MAX_LETTER_LENGTH)}`;
    expect(parseLetter(long)).toStrictEqual({ ok: false, error: "too-long" });
  });

  it("rejects a missing subject line", () => {
    const withoutSubject = LETTER.replace(/^Objet :.*$/m, "");
    expect(parseLetter(withoutSubject)).toStrictEqual({ ok: false, error: "no-subject" });
  });

  it("rejects an empty subject", () => {
    const emptySubject = LETTER.replace(/^Objet :.*$/m, "Objet :   ");
    expect(parseLetter(emptySubject)).toStrictEqual({ ok: false, error: "empty-subject" });
  });

  it("rejects a missing recipient block", () => {
    const noRecipient = LETTER.slice(LETTER.indexOf("Objet :"));
    expect(parseLetter(noRecipient)).toStrictEqual({ ok: false, error: "no-recipient" });
  });

  it("rejects a missing body", () => {
    const noBody = LETTER.slice(0, LETTER.indexOf("Objet :") + "Objet : Candidature".length);
    expect(parseLetter(noBody)).toStrictEqual({ ok: false, error: "no-body" });
  });
});

describe("formatLetterDate", () => {
  it("writes a French date, with 1er for the first of the month", () => {
    expect(formatLetterDate(new Date(2026, 2, 12))).toBe("Toulouse, le 12 mars 2026");
    expect(formatLetterDate(new Date(2026, 7, 1))).toBe("Toulouse, le 1er août 2026");
  });
});

describe("letterFilename", () => {
  it("builds an ASCII file name from the company line", () => {
    const model: LetterModel = { recipient: ["Société Générale & Cie"], subject: "", paragraphs: [] };
    expect(letterFilename(model)).toBe("Lettre_de_motivation_Societe-Generale-Cie.pdf");
  });

  it("falls back to a generic name", () => {
    expect(letterFilename({ recipient: ["—"], subject: "", paragraphs: [] })).toBe(
      "Lettre_de_motivation_destinataire.pdf",
    );
  });

  it("never ends the slug with a dash after truncation", () => {
    const model: LetterModel = { recipient: [`${"a".repeat(59)} b`], subject: "", paragraphs: [] };
    expect(letterFilename(model)).toBe(`Lettre_de_motivation_${"a".repeat(59)}.pdf`);
  });
});
