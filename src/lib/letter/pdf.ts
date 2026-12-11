import PDFDocument from "pdfkit";
import svgpath from "svgpath";

import { profile } from "#lib/content/profile.js";
import { fonts } from "#lib/letter/fonts.generated.js";
import { icons, letterContactKinds, type LetterContactKind } from "#lib/letter/icons.js";
import { formatLetterDate, type LetterModel } from "#lib/letter/parse.js";

/**
 * One A4 letter in the CV's graphic language. The header is a primary band: the name on the left
 * with the title just below it, the contacts stacked and right-aligned, one per line, clickable in
 * the PDF. The body size adapts so that the letter and its signature stay on a single page.
 */

const PRIMARY = "#14213d";
const SECONDARY = "#fca311";
const INK = "#1f2937";
const ON_PRIMARY = "#cfd4e0";

// A4 portrait, in points.
const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN = 40; // ≈ 1.4 cm: the contact column needs the extra width next to the title
const CONTENT_WIDTH = PAGE_WIDTH - 2 * MARGIN;
const RIGHT = PAGE_WIDTH - MARGIN;
const BOTTOM = PAGE_HEIGHT - MARGIN;

/** Space above the first contact line inside the band. */
const BAND_TOP = 30;
const NAME_SIZE = 22;
const TITLE_SIZE = 18;
/** Line height of the two-line title, in em. */
const TITLE_LINE_HEIGHT = 1.15;
const RULE_HEIGHT = 3;

const CONTACT_SIZE = 9.5;
const CONTACT_STEP = 17; // one contact line to the next
const ICON_SIZE = CONTACT_SIZE * 1.1;
const ICON_GAP = 4;
/** Inter cap height, in em: centres an icon on a line of text and aligns the name's top. */
const CAP_CENTER = 0.363;
const CAP_HEIGHT = 0.727;

const RECIPIENT_WIDTH = 210;

/** The body shrinks by half-points, down to the smallest size that still fits one page. */
const BODY_SIZES = [11, 10.5, 10, 9.5, 9];
const SMALLEST_BODY = 9;
const LINE_GAP_RATIO = 0.32;
const PARAGRAPH_GAP_RATIO = 0.85;
const SIGNATURE_GAP = 28;
const SIGNATURE_HEIGHT = 13;

interface ContactItem {
  kind: LetterContactKind;
  label: string;
  href: string;
  width: number;
}

const lineGapFor = (size: number): number => size * LINE_GAP_RATIO;
const paragraphGapFor = (size: number): number => size * PARAGRAPH_GAP_RATIO;

/**
 * pdfkit resolves relative moves and arcs by itself and gets the complex faces wrong (the GitHub
 * mark came out deformed), so every path is flattened to absolute segments and cubic curves first.
 */
function toAbsolute(path: string): string {
  return svgpath(path).abs().unshort().unarc().round(2).toString();
}

function drawIcon(doc: PDFKit.PDFDocument, kind: LetterContactKind, x: number, top: number): void {
  doc
    .save()
    .translate(x, top)
    .scale(ICON_SIZE / 24)
    .lineWidth(2)
    .lineCap("round")
    .lineJoin("round")
    .strokeColor(SECONDARY);
  for (const path of icons[kind]) doc.path(toAbsolute(path));
  doc.stroke().restore();
}

function contactItems(doc: PDFKit.PDFDocument): ContactItem[] {
  doc.font("inter").fontSize(CONTACT_SIZE);
  return letterContactKinds.map((kind) => {
    const contact = profile.contacts.find((entry) => entry.kind === kind);
    if (!contact) throw new Error(`missing contact: ${kind}`);
    return {
      kind,
      label: contact.label,
      href: contact.href,
      width: ICON_SIZE + ICON_GAP + doc.widthOfString(contact.label),
    };
  });
}

/**
 * One contact per line, right-aligned, the first one on the name's baseline. Each one is a single
 * link annotation over its icon and its label, so the whole item is clickable.
 */
function drawContacts(doc: PDFKit.PDFDocument, items: ContactItem[], firstBaseline: number): void {
  items.forEach((item, row) => {
    const baseline = firstBaseline + row * CONTACT_STEP;
    const x = RIGHT - item.width;
    drawIcon(doc, item.kind, x, baseline - CONTACT_SIZE * CAP_CENTER - ICON_SIZE / 2);
    doc
      .font("inter")
      .fontSize(CONTACT_SIZE)
      .fillColor(ON_PRIMARY)
      .text(item.label, x + ICON_SIZE + ICON_GAP, baseline, {
        baseline: "alphabetic",
        lineBreak: false,
      });
    doc.link(x, baseline - CONTACT_SIZE - 1, item.width, CONTACT_SIZE * 1.5, item.href);
  });
}

/**
 * The title on two lines: the role, then the stack that `profile.title` separates with an em dash,
 * which is dropped. Anything without a dash stays on one line.
 */
function titleLines(): string[] {
  const [role, stack] = profile.title.split(" — ");
  return stack ? [role, stack] : [profile.title];
}

/** Draws the band and its rule; returns the y where the page content can start. */
function drawHeader(doc: PDFKit.PDFDocument): number {
  const items = contactItems(doc);
  const firstBaseline = BAND_TOP + CONTACT_SIZE;
  // The name drops until its top sits on the first contact line's top, whatever its size.
  const nameBaseline = firstBaseline + (NAME_SIZE - CONTACT_SIZE) * CAP_HEIGHT;
  // The title closes the band, on the last contact line's baseline (the phone number).
  const lastBaseline = firstBaseline + (items.length - 1) * CONTACT_STEP;
  const titleBaseline = lastBaseline;
  const bandHeight = lastBaseline + Math.max(CONTACT_SIZE, TITLE_SIZE) * 0.4 + 8;

  doc.rect(0, 0, PAGE_WIDTH, bandHeight).fill(PRIMARY);
  doc
    .font("inter-bold")
    .fontSize(NAME_SIZE)
    .fillColor("#ffffff")
    .text(profile.name, MARGIN, nameBaseline, { baseline: "alphabetic", lineBreak: false });
  const lines = titleLines();
  const lineHeight = TITLE_SIZE * TITLE_LINE_HEIGHT;
  doc.font("inter").fontSize(TITLE_SIZE).fillColor(ON_PRIMARY);
  lines.forEach((line, index) => {
    const baseline = titleBaseline - (lines.length - 1 - index) * lineHeight;
    doc.text(line, MARGIN, baseline, { baseline: "alphabetic", lineBreak: false });
  });
  drawContacts(doc, items, firstBaseline);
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
  return {
    size: SMALLEST_BODY,
    lineGap: lineGapFor(SMALLEST_BODY),
    gap: paragraphGapFor(SMALLEST_BODY),
  };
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
    .text(letter.recipient.join("\n"), RIGHT - RECIPIENT_WIDTH, contentTop + 24, {
      width: RECIPIENT_WIDTH,
      align: "right",
      lineGap: 2,
    });

  doc.text(formatLetterDate(date), MARGIN, doc.y + 20);
  doc
    .font("inter-bold")
    .fontSize(11)
    .fillColor(PRIMARY)
    .text(`Objet : ${letter.subject}`, MARGIN, doc.y + 16);

  const bodyTop = doc.y + 18;
  const body = fitBody(doc, letter.paragraphs, bodyTop);

  doc.font("inter").fontSize(body.size).fillColor(INK);
  letter.paragraphs.forEach((paragraph, index) => {
    doc.text(paragraph, MARGIN, doc.y + (index === 0 ? 18 : body.gap), {
      width: CONTENT_WIDTH,
      align: "justify",
      lineGap: body.lineGap,
    });
  });

  // Room for a handwritten signature above the printed name.
  doc
    .font("inter-bold")
    .fontSize(body.size)
    .fillColor(PRIMARY)
    .text(profile.name, MARGIN, doc.y + SIGNATURE_GAP, {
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
