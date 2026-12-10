/**
 * The pasted letter. Everything before the `Objet :` line is the recipient block, everything
 * after it is the body: plain text, because the letter is written elsewhere and pasted here.
 */

export const MAX_LETTER_LENGTH = 8000;

/** The letter is written from there; printed as "Toulouse, le 3 mars 2026". */
export const LETTER_CITY = "Toulouse";

const MONTHS = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
];

/** `Objet :`, `OBJET:` and their non-breaking-space variant. */
const SUBJECT_LINE = /^objet[ \u00a0]*:/i;

export interface LetterModel {
  /** Recipient lines in paste order: company, address, "À l'attention de …". */
  recipient: string[];
  /** Subject, without its `Objet :` prefix. */
  subject: string;
  /** Body: blank lines separate the paragraphs, single newlines are rejoined. */
  paragraphs: string[];
}

export type LetterError =
  | "empty"
  | "too-long"
  | "no-subject"
  | "empty-subject"
  | "no-recipient"
  | "no-body";

export type ParseLetter = { ok: true; letter: LetterModel } | { ok: false; error: LetterError };

function compact(lines: string[]): string[] {
  return lines.map((line) => line.trim()).filter((line) => line.length > 0);
}

export function parseLetter(text: string): ParseLetter {
  const source = text.replace(/\r\n?/g, "\n").trim();
  if (!source) return { ok: false, error: "empty" };
  if (source.length > MAX_LETTER_LENGTH) return { ok: false, error: "too-long" };

  const lines = source.split("\n");
  const subjectIndex = lines.findIndex((line) => SUBJECT_LINE.test(line));
  if (subjectIndex === -1) return { ok: false, error: "no-subject" };

  const recipient = compact(lines.slice(0, subjectIndex));
  if (recipient.length === 0) return { ok: false, error: "no-recipient" };

  const subject = lines[subjectIndex].replace(SUBJECT_LINE, "").trim();
  if (!subject) return { ok: false, error: "empty-subject" };

  const paragraphs = lines
    .slice(subjectIndex + 1)
    .join("\n")
    .split(/\n[ \t]*\n/)
    // A wrapped line inside a paragraph is one sentence, not two lines.
    .map((block) => block.replace(/[ \t]*\n[ \t]*/g, " ").trim())
    .filter((block) => block.length > 0);
  if (paragraphs.length === 0) return { ok: false, error: "no-body" };

  return { ok: true, letter: { recipient, subject, paragraphs } };
}

export function formatLetterDate(date: Date): string {
  const day = date.getDate();
  return `${LETTER_CITY}, le ${day === 1 ? "1er" : day} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

/** ASCII-only file name, built from the first recipient line (the company). */
export function letterFilename(letter: LetterModel): string {
  const slug =
    (letter.recipient[0] ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60)
      .replace(/-+$/, "") || "destinataire";
  return `Lettre_de_motivation_${slug}.pdf`;
}
