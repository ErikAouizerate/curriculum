import PDFDocument from "pdfkit";

import { profile } from "#lib/content/profile.js";
import type { ContactKind } from "#lib/content/profile.js";
import { fonts } from "#lib/letter/fonts.generated.js";
import { icons } from "#lib/letter/icons.js";
import { formatLetterDate, type LetterModel } from "#lib/letter/parse.js";

/**
 * One A4 letter in the CV's graphic language. The header is a compact primary band: name on the
 * left, title on the right, then the contacts with their icons, clickable in the PDF. The body
 * size adapts so that the letter and its signature stay on a single page.
 */

const PRIMARY = "#14213d";
const SECONDARY = "#fca311";
const INK = "#1f2937";
const ON_PRIMARY = "#cfd4e0";

// A4 portrait, in points.
const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN = 48; // ≈ 1.7 cm
const CONTENT_WIDTH = PAGE_WIDTH - 2 * MARGIN;
const BOTTOM = PAGE_HEIGHT - MARGIN;

const BAND_PADDING = 26;
const NAME_SIZE = 19;
const TITLE_SIZE = 9.5;
const RULE_HEIGHT = 3;

const CONTACT_SIZE = 9.5;
const CONTACT_STEP = CONTACT_SIZE + 4;
const ICON_SIZE = CONTACT_SIZE * 1.1;
const ICON_GAP = 4;
const CONTACT_GAP = 16;

const RECIPIENT_WIDTH = 220;

/** The body shrinks by half-points, down to the smallest size that still fits one page. */
const BODY_SIZES = [11, 10.5, 10, 9.5, 9];
const SMALLEST_BODY = 9;
const LINE_GAP_RATIO = 0.32;
const PARAGRAPH_GAP_RATIO = 0.85;
const SIGNATURE_GAP = 28;
const SIGNATURE_HEIGHT = 13;

/** Web links are underlined so they are recognisable on paper; phone and mail stay plain. */
const UNDERLINED = new Set<ContactKind>(["linkedin", "github", "website"]);

interface ContactItem {
  kind: ContactKind;
  label: string;
  href: string;
  width: number;
}

const lineGapFor = (size: number): number => size * LINE_GAP_RATIO;
const paragraphGapFor = (size: number): number => size * PARAGRAPH_GAP_RATIO;

function drawIcon(doc: PDFKit.PDFDocument, kind: ContactKind, x: number, y: number): void {
  doc
    .save()
    .translate(x, y)
    .scale(ICON_SIZE / 24)
    .lineWidth(2)
    .lineCap("round")
    .lineJoin("round")
    .strokeColor(SECONDARY);
  for (const path of icons[kind]) doc.path(path);
  doc.stroke().restore();
}

/** Contacts as wide as the page allows: greedy wrapping, so a new label never overflows. */
function contactLines(doc: PDFKit.PDFDocument): ContactItem[][] {
  doc.font("inter").fontSize(CONTACT_SIZE);
  const lines: ContactItem[][] = [];
  let line: ContactItem[] = [];
  let used = 0;

  for (const contact of profile.contacts) {
    const width = ICON_SIZE + ICON_GAP + doc.widthOfString(contact.label);
    if (line.length > 0 && used + CONTACT_GAP + width > CONTENT_WIDTH) {
      lines.push(line);
      line = [];
      used = 0;
    }
    used += (line.length > 0 ? CONTACT_GAP : 0) + width;
    line.push({ kind: contact.kind, label: contact.label, href: contact.href, width });
  }
  if (line.length > 0) lines.push(line);
  return lines;
}

function drawContacts(doc: PDFKit.PDFDocument, lines: ContactItem[][], top: number): void {
  lines.forEach((line, row) => {
    let x = MARGIN;
    const y = top + row * CONTACT_STEP;
    for (const item of line) {
      drawIcon(doc, item.kind, x, y);
      doc
        .font("inter")
        .fontSize(CONTACT_SIZE)
        .fillColor(ON_PRIMARY)
        .text(item.label, x + ICON_SIZE + ICON_GAP, y + ICON_SIZE / 2 - CONTACT_SIZE * 0.35, {
          link: item.href,
          underline: UNDERLINED.has(item.kind),
          lineBreak: false,
        });
      x += item.width + CONTACT_GAP;
    }
  });
}

/** Draws the band and its rule; returns the y where the page content can start. */
function drawHeader(doc: PDFKit.PDFDocument): number {
  const lines = contactLines(doc);
  const nameBaseline = BAND_PADDING + NAME_SIZE;
  const contactTop = BAND_PADDING + 24 + 8;
  const bandHeight = contactTop + lines.length * CONTACT_STEP + 6;

  doc.rect(0, 0, PAGE_WIDTH, bandHeight).fill(PRIMARY);
  doc
    .font("inter-bold")
    .fontSize(NAME_SIZE)
    .fillColor("#ffffff")
    .text(profile.name, MARGIN, nameBaseline, { baseline: "alphabetic", lineBreak: false });
  doc
    .font("inter")
    .fontSize(TITLE_SIZE)
    .fillColor(ON_PRIMARY)
    .text(profile.title, MARGIN, nameBaseline, {
      baseline: "alphabetic",
      width: CONTENT_WIDTH,
      align: "right",
      lineBreak: false,
    });
  drawContacts(doc, lines, contactTop);
  doc.rect(0, bandHeight, PAGE_WIDTH, RULE_HEIGHT).fill(SECONDARY);

  return bandHeight + RULE_HEIGHT;
}

/** Largest body size whose paragraphs, gap and signature still fit above the bottom margin. */
function fitBody(
  doc: PDFKit.PDFDocument,
  paragraphs: string[],
  top: number,
): { size: number; lineGap: number; gap: number } {
  for (const size of BODY_SIZES) {
    doc.font("inter").fontSize(size);
    const gap = paragraphGapFor(size);
    const height = paragraphs.reduce(
      (sum, paragraph, index) =>
        sum + doc.heightOfString(paragraph, { width: CONTENT_WIDTH, lineGap: lineGapFor(size) }) +
        (index > 0 ? gap : 0),
      0,
    );
    if (top + height + SIGNATURE_GAP + SIGNATURE_HEIGHT <= BOTTOM) {
      return { size, lineGap: lineGapFor(size), gap };
    }
  }
  return { size: SMALLEST_BODY, lineGap: lineGapFor(SMALLEST_BODY), gap: paragraphGapFor(SMALLEST_BODY) };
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

  const contentTop = drawHeader(doc);

  doc
    .font("inter")
    .fontSize(10)
    .fillColor(INK)
    .text(letter.recipient.join("\n"), PAGE_WIDTH - MARGIN - RECIPIENT_WIDTH, contentTop + 26, {
      width: RECIPIENT_WIDTH,
      align: "right",
      lineGap: 2,
    });

  doc.text(formatLetterDate(date), MARGIN, doc.y + 22);
  doc
    .font("inter-bold")
    .fontSize(11)
    .fillColor(PRIMARY)
    .text(`Objet : ${letter.subject}`, MARGIN, doc.y + 18);

  const bodyTop = doc.y + 20;
  const body = fitBody(doc, letter.paragraphs, bodyTop);

  doc.font("inter").fontSize(body.size).fillColor(INK);
  letter.paragraphs.forEach((paragraph, index) => {
    doc.text(paragraph, MARGIN, doc.y + (index === 0 ? 20 : body.gap), {
      width: CONTENT_WIDTH,
      align: "justify",
      lineGap: body.lineGap,
    });
  });

  // Room for a handwritten signature above the printed name.
  doc.font("inter-bold").fontSize(body.size).fillColor(PRIMARY).text(profile.name, MARGIN, doc.y + SIGNATURE_GAP, {
    width: CONTENT_WIDTH,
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
