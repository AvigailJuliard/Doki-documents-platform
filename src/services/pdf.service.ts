import config from 'config';
import { existsSync } from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';
import { StoredDocument } from '../types/document.types';
import { logger } from '../utils/logger';

const HEBREW = /[\u0590-\u05FF]/;

const resolveFontPath = (): string | undefined => {
  const configured = config.get<string>('pdf.fontPath');
  if (!configured) return undefined;

  const fontPath = path.resolve(process.cwd(), configured);
  if (existsSync(fontPath)) return fontPath;

  logger.warn('PDF font file not found, using the default font', { fontPath });
  return undefined;
};

const HEBREW_LETTER = /[\u0590-\u05FF]/;
const LTR_CHAR = /[0-9A-Za-z]/;
const MIRRORED: Record<string, string> = {
  '(': ')',
  ')': '(',
  '[': ']',
  ']': '[',
  '{': '}',
  '}': '{',
  '<': '>',
  '>': '<',
  '«': '»',
  '»': '«',
};

type RunType = 'hebrew' | 'ltr' | 'punctuation';
interface Run {
  type: RunType;
  text: string;
}
interface WordLayout {
  pieces: { text: string; width: number }[];
  width: number;
}

const classify = (char: string): RunType => {
  if (HEBREW_LETTER.test(char)) return 'hebrew';
  return LTR_CHAR.test(char) ? 'ltr' : 'punctuation';
};

// Splits a word into runs of Hebrew letters, digits/Latin text and punctuation.
// Punctuation between two digits/letters ("1/2", "1.5", "12:30") stays with them;
// any other punctuation follows the right-to-left direction of the paragraph.
const splitIntoRuns = (word: string): Run[] => {
  const chars = [...word];
  const types = chars.map(classify);

  for (let i = 0; i < chars.length; i += 1) {
    if (types[i] !== 'punctuation') continue;
    let end = i;
    while (end < chars.length && types[end] === 'punctuation') end += 1;
    if (i > 0 && end < chars.length && types[i - 1] === 'ltr' && types[end] === 'ltr') {
      types.fill('ltr', i, end);
    }
    i = end - 1;
  }

  const runs: Run[] = [];
  chars.forEach((char, i) => {
    const last = runs[runs.length - 1];
    if (last && last.type === types[i]) last.text += char;
    else runs.push({ type: types[i], text: char });
  });
  return runs;
};

// Punctuation in a right-to-left line: reverse its order and mirror brackets,
// so "(" before a Hebrew word is drawn as ")" on its right, like a browser does.
const toVisualText = ({ type, text }: Run): string =>
  type === 'punctuation'
    ? [...text]
        .reverse()
        .map((char) => MIRRORED[char] ?? char)
        .join('')
    : text;

// Pieces are returned in left-to-right drawing order. Hebrew runs are handed to pdfkit as-is
// (it reverses them correctly); digits and punctuation are placed by hand.
const layoutWord = (pdf: PDFKit.PDFDocument, word: string): WordLayout => {
  const pieces = splitIntoRuns(word)
    .reverse()
    .map((run) => {
      const text = toVisualText(run);
      return { text, width: pdf.widthOfString(text) };
    });
  return { pieces, width: pieces.reduce((sum, piece) => sum + piece.width, 0) };
};

// pdfkit handles the direction of a single Hebrew word correctly, but its line wrapper drops
// spaces in right-to-left lines. So Hebrew paragraphs are wrapped here, word by word:
// every word is placed by hand, starting at the right edge and moving left.
const writeHebrewParagraph = (
  pdf: PDFKit.PDFDocument,
  text: string,
  align: 'right' | 'center',
): void => {
  const left = pdf.page.margins.left;
  const right = pdf.page.width - pdf.page.margins.right;
  const maxWidth = right - left;
  const spaceWidth = pdf.widthOfString(' ');
  const lineHeight = pdf.currentLineHeight(true);

  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    pdf.y += lineHeight;
    return;
  }

  const lines: string[][] = [[]];
  let lineWidth = 0;
  const layouts = new Map<string, WordLayout>();
  const layout = (word: string): WordLayout => {
    if (!layouts.has(word)) layouts.set(word, layoutWord(pdf, word));
    return layouts.get(word) as WordLayout;
  };

  for (const word of words) {
    const wordWidth = layout(word).width;
    const current = lines[lines.length - 1];
    const widthWithWord = current.length ? lineWidth + spaceWidth + wordWidth : wordWidth;

    if (current.length && widthWithWord > maxWidth) {
      lines.push([word]);
      lineWidth = wordWidth;
    } else {
      current.push(word);
      lineWidth = widthWithWord;
    }
  }

  for (const lineWords of lines) {
    if (pdf.y + lineHeight > pdf.page.height - pdf.page.margins.bottom) pdf.addPage();

    const totalWidth =
      lineWords.reduce((sum, word) => sum + layout(word).width, 0) +
      spaceWidth * (lineWords.length - 1);
    let x = align === 'center' ? left + (maxWidth + totalWidth) / 2 : right;
    const y = pdf.y;

    for (const word of lineWords) {
      const { pieces, width } = layout(word);
      let pieceX = x - width;
      for (const piece of pieces) {
        pdf.text(piece.text, pieceX, y, { lineBreak: false });
        pieceX += piece.width;
      }
      x -= width + spaceWidth;
    }

    pdf.x = left;
    pdf.y = y + lineHeight;
  }
};

export class PdfService {
  generate({ title, content }: StoredDocument): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const pdf = new PDFDocument({ margin: config.get<number>('pdf.margin') });
      const chunks: Buffer[] = [];

      pdf.on('data', (chunk: Buffer) => chunks.push(chunk));
      pdf.on('end', () => resolve(Buffer.concat(chunks)));
      pdf.on('error', reject);

      const fontPath = resolveFontPath();
      if (fontPath) pdf.font(fontPath);

      pdf.fontSize(config.get<number>('pdf.titleFontSize'));
      if (HEBREW.test(title)) writeHebrewParagraph(pdf, title, 'center');
      else pdf.text(title, { align: 'center' });
      pdf.moveDown();

      const contentFontSize = config.get<number>('pdf.contentFontSize');
      const headingFontSize = config.get<number>('pdf.headingFontSize');
      for (const rawLine of content.split(/\r?\n/)) {
        // "## Title" is a section heading and "- item" a bullet: show them without the markers
        const heading = rawLine.match(/^##\s+(.*)$/);
        const paragraph = heading ? heading[1] : rawLine.replace(/^[-*]\s+/, '• ');

        if (heading) pdf.moveDown(0.5);
        pdf.fontSize(heading ? headingFontSize : contentFontSize);
        if (HEBREW.test(paragraph)) writeHebrewParagraph(pdf, paragraph, 'right');
        else pdf.text(paragraph || ' ', { align: 'left' });
      }

      pdf.end();
    });
  }
}
