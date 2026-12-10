import PDFDocument from "pdfkit";

import { profile } from "#lib/content/profile.js";
import { fonts } from "#lib/letter/fonts.generated.js";
import { formatLetterDate, type LetterModel } from "#lib/letter/parse.js";

/**
 * One A4 letter in the CV's graphic language: primary band with the name and the title, secondary
 * rule, contacts, then the recipient block, the date, the subject, the body and the signature.
 * Text only, so the file stays around 30 KB: no image to compress afterwards.
 */

const PRIMARY = "#14213d";
const SECONDARY = "#fca311";
const INK = "#1f2937";
const ON_PRIMARY = "#cfd4e0";

// A4 portrait, in points.
const PAGE_WIDTH = 595.28;
const MARGIN = 56; // ≈ 2 cm
const BAND_HEIGHT = 104;
const RULE_HEIGHT = 3;
const RECIPIENT_WIDTH = 220;

/** Phone and mail on the first line, the rest on the second, as compact as the CV header. */
function contactLines(): string[] {
  const labels = (kinds: string[]): string =>
    profile.contacts
      .filter((contact) => kinds.includes(contact.kind))
      .map((contact) => contact.label)
      .join("   ·   ");
  return [labels(["phone", "mail"]), labels(["linkedin", "github", "website"])].filter(Boolean);
}

export async function renderLetterPdf(
  letter: LetterModel,
  date: Date,
): Promise<Uint8Array<ArrayBuffer>> {
  const doc = new PDFDocument({
    size: "A4",
    margin: MARGIN,
    info: {
      Title: `Lettre de motivation — ${letter.subject}`,
      Author: profile.name,
      Creator: "erik-aouizerate.me",
    },
  });

  const chunks: Buffer[] = [];
  doc.on("data", (chunk: Buffer) => chunks.push(chunk));
  const written = new Promise<void>((resolve, reject) => {
    doc.on("end", resolve);
    doc.on("error", reject);
  });

  // Latin woff faces, embedded as base64: see scripts/letter-fonts.mjs.
  doc.registerFont("inter", Buffer.from(fonts.regular, "base64"));
  doc.registerFont("inter-bold", Buffer.from(fonts.bold, "base64"));

  doc.rect(0, 0, PAGE_WIDTH, BAND_HEIGHT).fill(PRIMARY);
  doc.font("inter-bold").fontSize(19).fillColor("#ffffff").text(profile.name, MARGIN, 26);
  doc.font("inter").fontSize(10.5).fillColor(ON_PRIMARY).text(profile.title, MARGIN, 56);
  doc.font("inter").fontSize(8);
  contactLines().forEach((line, index) => doc.text(line, MARGIN, 78 + index * 12));
  doc.rect(0, BAND_HEIGHT, PAGE_WIDTH, RULE_HEIGHT).fill(SECONDARY);

  doc
    .font("inter")
    .fontSize(10.5)
    .fillColor(INK)
    .text(letter.recipient.join("\n"), PAGE_WIDTH - MARGIN - RECIPIENT_WIDTH, BAND_HEIGHT + 52, {
      width: RECIPIENT_WIDTH,
      align: "right",
      lineGap: 2,
    });

  doc.text(formatLetterDate(date), MARGIN, doc.y + 26);
  doc
    .font("inter-bold")
    .fontSize(11)
    .fillColor(PRIMARY)
    .text(`Objet : ${letter.subject}`, MARGIN, doc.y + 20);

  doc.font("inter").fontSize(11).fillColor(INK);
  letter.paragraphs.forEach((paragraph, index) => {
    doc.text(paragraph, MARGIN, doc.y + (index === 0 ? 22 : 9), {
      width: PAGE_WIDTH - 2 * MARGIN,
      align: "justify",
      lineGap: 3.5,
    });
  });

  // Room for a handwritten signature above the printed name.
  doc.font("inter-bold").fillColor(PRIMARY).text(profile.name, MARGIN, doc.y + 34, {
    width: PAGE_WIDTH - 2 * MARGIN,
    align: "right",
  });

  doc.end();
  await written;
  // Copied into a fresh buffer: a Response body must be backed by a plain ArrayBuffer.
  const merged = Buffer.concat(chunks);
  const pdf = new Uint8Array(merged.byteLength);
  pdf.set(merged);
  return pdf;
}
