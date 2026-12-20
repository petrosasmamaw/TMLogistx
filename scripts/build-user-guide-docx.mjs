#!/usr/bin/env node
/**
 * TMLogistx user guide — Word document (~10 pages), all roles, client-friendly.
 * Run from repo root: node scripts/build-user-guide-docx.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  AlignmentType,
  BorderStyle,
  ShadingType,
  PageBreak,
  LevelFormat,
} from 'docx';
import { GUIDE } from './user-guide-content.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const outPath = path.join(root, 'TMLogistx-User-Guide-All-Roles.docx');

const FONT = 'Calibri';
const BODY = 22;
const SMALL = 20;
const HEADING = 26;

function textRun(text, opts = {}) {
  return new TextRun({
    text,
    font: FONT,
    size: opts.size ?? BODY,
    bold: opts.bold,
    color: opts.color,
    italics: opts.italics,
  });
}

function para(children, opts = {}) {
  return new Paragraph({
    children: Array.isArray(children) ? children : [children],
    spacing: {
      after: opts.after ?? 100,
      line: opts.line ?? 276,
      lineRule: 'auto',
    },
    alignment: opts.align,
    numbering: opts.numbering,
  });
}

function heading1(text) {
  return para([textRun(text, { size: 36, bold: true, color: '0B7A5A' })], { after: 120 });
}

function heading2(text) {
  return para([textRun(text, { size: HEADING, bold: true, color: '0F766E' })], { after: 100 });
}

function heading3(text) {
  return para([textRun(text, { size: 24, bold: true, color: '334155' })], { after: 70 });
}

function bodyP(text) {
  return para([textRun(text)], { after: 140, line: 300 });
}

function partBanner(text) {
  return para([textRun(text, { size: 24, bold: true, color: '0B7A5A' })], {
    after: 120,
    align: AlignmentType.CENTER,
  });
}

function bulletRef() {
  return 'tmlogistx-guide-bullets';
}

function numberedRef() {
  return 'tmlogistx-guide-numbers';
}

function bulletItem(text) {
  return para([textRun(text)], {
    numbering: { reference: bulletRef(), level: 0 },
    after: 40,
  });
}

function makeTable(rows, colPercents) {
  const header = rows[0];
  const percents = colPercents || header.map(() => Math.floor(100 / header.length));
  const border = { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' };
  const borders = { top: border, bottom: border, left: border, right: border };

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: rows.map((row, ri) =>
      new TableRow({
        children: row.map((cell, ci) =>
          new TableCell({
            borders,
            width: { size: percents[ci] ?? 50, type: WidthType.PERCENTAGE },
            shading:
              ri === 0 ? { fill: 'E8F5F0', type: ShadingType.CLEAR, color: 'auto' } : undefined,
            margins: { top: 50, bottom: 50, left: 100, right: 100 },
            children: [
              para([textRun(String(cell), { size: SMALL, bold: ri === 0 })], { after: 0 }),
            ],
          })
        ),
      })
    ),
  });
}

function calloutBox(title, text) {
  const border = { style: BorderStyle.SINGLE, size: 1, color: 'F59E0B' };
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { fill: 'FFFBEB', type: ShadingType.CLEAR, color: 'auto' },
            borders: { top: border, bottom: border, left: border, right: border },
            margins: { top: 100, bottom: 100, left: 120, right: 120 },
            children: [
              para([textRun(title, { bold: true, size: SMALL, color: 'B45309' })], { after: 60 }),
              para([textRun(text, { size: SMALL })], { after: 0 }),
            ],
          }),
        ],
      }),
    ],
  });
}

function blockToDocx(block, numbering) {
  const out = [];
  switch (block.type) {
    case 'p':
      out.push(bodyP(block.text));
      break;
    case 'part':
      out.push(partBanner(block.text));
      break;
    case 'h3':
      out.push(heading3(block.text));
      break;
    case 'bullets':
      block.items.forEach((item) => out.push(bulletItem(item)));
      out.push(para([], { after: 60 }));
      break;
    case 'numbered':
      block.items.forEach((item) => {
        out.push(
          para([textRun(item)], {
            numbering: { reference: numbering, level: 0 },
            after: 40,
          })
        );
      });
      out.push(para([], { after: 60 }));
      break;
    case 'callout':
      out.push(calloutBox(block.title, block.text));
      out.push(para([], { after: 100 }));
      break;
    case 'table':
      if (block.title) out.push(heading3(block.title));
      out.push(makeTable(block.rows, block.colWidths?.map((f) => Math.round(f * 100))));
      out.push(para([], { after: 100 }));
      break;
    default:
      break;
  }
  return out;
}

async function build() {
  const tmpPath = outPath.replace(/\.docx$/i, '.build-tmp.docx');
  if (fs.existsSync(tmpPath)) {
    try {
      fs.unlinkSync(tmpPath);
    } catch {
      /* ignore */
    }
  }

  const numbering = numberedRef();
  const chapters = GUIDE.chapters || GUIDE.pages || [];
  const children = [];

  children.push(heading1(GUIDE.title));
  children.push(
    para([textRun(GUIDE.subtitle, { size: SMALL, color: '64748B' })], {
      after: 200,
      align: AlignmentType.CENTER,
    })
  );
  children.push(
    para([textRun('Start with Part 1 — the full story from admin setup to trip completed.', { size: 18, color: '94A3B8' })], {
      after: 240,
      align: AlignmentType.CENTER,
    })
  );
  children.push(new Paragraph({ children: [new PageBreak()] }));

  chapters.forEach((chapter, ci) => {
    const partHeader = chapter.blocks.find((b) => b.type === 'part');
    if (ci > 0 && partHeader && /PART TWO|PART THREE|PART FOUR/.test(partHeader.text)) {
      children.push(new Paragraph({ children: [new PageBreak()] }));
    }
    children.push(heading2(chapter.title));
    chapter.blocks.forEach((block) => {
      children.push(...blockToDocx(block, numbering));
    });
  });

  const doc = new Document({
    numbering: {
      config: [
        {
          reference: bulletRef(),
          levels: [
            {
              level: 0,
              format: LevelFormat.BULLET,
              text: '\u2022',
              alignment: AlignmentType.LEFT,
              style: { paragraph: { indent: { left: 720, hanging: 360 } } },
            },
          ],
        },
        {
          reference: numbering,
          levels: [
            {
              level: 0,
              format: LevelFormat.DECIMAL,
              text: '%1.',
              alignment: AlignmentType.START,
              style: { paragraph: { indent: { left: 720, hanging: 360 } } },
            },
          ],
        },
      ],
    },
    styles: {
      default: {
        document: { run: { font: FONT, size: BODY } },
      },
    },
    sections: [
      {
        properties: {
          page: {
            margin: { top: 900, bottom: 900, left: 1080, right: 1080 },
          },
        },
        children,
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  const v2Path = path.join(root, 'TMLogistx-User-Guide-All-Roles-v2.docx');
  fs.writeFileSync(tmpPath, buffer);
  fs.writeFileSync(v2Path, buffer);
  try {
    if (fs.existsSync(outPath)) fs.unlinkSync(outPath);
    fs.renameSync(tmpPath, outPath);
    console.log(`Created ${path.basename(outPath)} and ${path.basename(v2Path)} (${chapters.length} sections)`);
  } catch {
    console.log(`Created ${path.basename(v2Path)} (main file was open in Word — close it and re-run to refresh .docx)`);
    try {
      fs.unlinkSync(tmpPath);
    } catch {
      /* keep tmp */
    }
  }
}

build().catch((err) => {
  console.error(err);
  process.exit(1);
});
