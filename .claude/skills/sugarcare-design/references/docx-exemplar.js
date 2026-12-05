const d = require('docx');
const fs = require('fs');
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  WidthType, ShadingType, BorderStyle, AlignmentType, HeadingLevel,
  LevelFormat, convertInchesToTwip, VerticalAlign
} = d;

// ---- SugarCARE tokens ----
const PURPLE = '4A2FA0';
const ORANGE = 'E86A1A';
const INK    = '1A0E50';
const SEC    = '5C5478';
const FAINT  = '6E668C';
const ROWALT = 'F8F7FB';
const BORDER = 'E7E4F0';
const FONT   = 'Plus Jakarta Sans';

const NONE = { style: BorderStyle.NONE, size: 0, color: 'auto' };
const noBorders = { top: NONE, bottom: NONE, left: NONE, right: NONE };

// 2.5px orange signature rule (~1.9pt -> 15 eighths of a point)
const rule = (space = 200) => new Paragraph({
  spacing: { before: space, after: space },
  border: { bottom: { style: BorderStyle.SINGLE, size: 15, color: ORANGE, space: 6 } },
  children: [new TextRun({ text: ' ', font: FONT, size: 6, color: 'FFFFFF' })],
});

const ruleShort = () => new Table({
  columnWidths: [640],
  width: { size: 640, type: WidthType.DXA },
  borders: { ...noBorders, insideHorizontal: NONE, insideVertical: NONE },
  rows: [new TableRow({ children: [new TableCell({
    width: { size: 640, type: WidthType.DXA },
    margins: { top: 0, bottom: 0, left: 0, right: 0 },
    borders: { top: NONE, left: NONE, right: NONE,
               bottom: { style: BorderStyle.SINGLE, size: 15, color: ORANGE } },
    children: [new Paragraph({ spacing: { before: 40, after: 0 },
      children: [new TextRun({ text: ' ', font: FONT, size: 6, color: 'FFFFFF' })] })],
  })] })],
});

const p = (text, opts = {}) => new Paragraph({
  spacing: { after: opts.after ?? 140, line: 300 },
  alignment: opts.align,
  indent: opts.indent,
  children: [new TextRun({
    text, font: FONT,
    size: opts.size ?? 21,
    color: opts.color ?? INK,
    bold: opts.bold, italics: opts.italics,
  })],
});

// rich paragraph from [text, {bold,color,...}] pairs
const rp = (parts, opts = {}) => new Paragraph({
  spacing: { after: opts.after ?? 140, line: 300 },
  alignment: opts.align,
  children: parts.map(([t, o = {}]) => new TextRun({
    text: t, font: FONT, size: o.size ?? opts.size ?? 21,
    color: o.color ?? INK, bold: o.bold, italics: o.italics,
    characterSpacing: o.spacing,
  })),
});

// SugarCARE wordmark runs
const wordmark = (size = 21) => ([
  new TextRun({ text: 'Sugar', font: FONT, size, bold: true, color: INK }),
  new TextRun({ text: 'CARE', font: FONT, size, bold: true, color: ORANGE }),
]);

// eyebrow label: uppercase, 800, wide tracking, purple
const eyebrow = (text, color = PURPLE) => new Paragraph({
  spacing: { before: 260, after: 90 },
  children: [new TextRun({
    text: text.toUpperCase(), font: FONT, size: 16, bold: true,
    color, characterSpacing: 26,
  })],
});

const h2 = (text) => new Paragraph({
  heading: HeadingLevel.HEADING_1,
  spacing: { before: 340, after: 60 },
  children: [new TextRun({ text, font: FONT, size: 28, bold: true, color: PURPLE })],
});

const bullet = (text) => new Paragraph({
  numbering: { reference: 'sc-bullets', level: 0 },
  spacing: { after: 110, line: 300 },
  children: [new TextRun({ text, font: FONT, size: 21, color: INK })],
});

// ---- table helpers ----
const cellBorders = {
  top: { style: BorderStyle.SINGLE, size: 4, color: BORDER },
  bottom: { style: BorderStyle.SINGLE, size: 4, color: BORDER },
  left: { style: BorderStyle.SINGLE, size: 4, color: BORDER },
  right: { style: BorderStyle.SINGLE, size: 4, color: BORDER },
};

const headCell = (text, w) => new TableCell({
  width: { size: w, type: WidthType.DXA },
  shading: { type: ShadingType.CLEAR, fill: PURPLE, color: 'auto' },
  margins: { top: 100, bottom: 100, left: 140, right: 140 },
  borders: { ...cellBorders, top: { style: BorderStyle.SINGLE, size: 4, color: PURPLE },
             left: { style: BorderStyle.SINGLE, size: 4, color: PURPLE },
             right: { style: BorderStyle.SINGLE, size: 4, color: PURPLE } },
  verticalAlign: VerticalAlign.CENTER,
  children: [new Paragraph({ spacing: { after: 0 }, children: [new TextRun({
    text: text.toUpperCase(), font: FONT, size: 16, bold: true, color: 'FFFFFF', characterSpacing: 22,
  })] })],
});

const bodyCell = (text, w, alt, opts = {}) => new TableCell({
  width: { size: w, type: WidthType.DXA },
  shading: alt ? { type: ShadingType.CLEAR, fill: ROWALT, color: 'auto' } : undefined,
  margins: { top: 110, bottom: 110, left: 140, right: 140 },
  borders: cellBorders,
  verticalAlign: VerticalAlign.CENTER,
  children: [new Paragraph({
    spacing: { after: 0, line: 280 },
    alignment: opts.align,
    children: [new TextRun({
      text, font: FONT, size: 20,
      color: opts.color ?? INK, bold: opts.bold,
    })],
  })],
});

const makeTable = (widths, header, rows, opts = {}) => new Table({
  columnWidths: widths,
  width: { size: widths.reduce((a, b) => a + b, 0), type: WidthType.DXA },
  rows: [
    new TableRow({
      tableHeader: true,
      children: header.map((t, i) => headCell(t, widths[i])),
    }),
    ...rows.map((cells, ri) => new TableRow({
      cantSplit: true,
      children: cells.map((t, ci) => bodyCell(t, widths[ci], ri % 2 === 1, {
        bold: opts.boldCol === ci,
        color: opts.boldCol === ci ? PURPLE : INK,
        align: opts.rightCols && opts.rightCols.includes(ci) ? AlignmentType.RIGHT : undefined,
      })),
    })),
  ],
});

// callout: tinted panel with purple left edge
const callout = (parts) => new Table({
  columnWidths: [9360],
  width: { size: 9360, type: WidthType.DXA },
  rows: [new TableRow({ children: [new TableCell({
    width: { size: 9360, type: WidthType.DXA },
    shading: { type: ShadingType.CLEAR, fill: ROWALT, color: 'auto' },
    margins: { top: 200, bottom: 200, left: 220, right: 200 },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: BORDER },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: BORDER },
      right: { style: BorderStyle.SINGLE, size: 4, color: BORDER },
      left: { style: BorderStyle.SINGLE, size: 18, color: PURPLE },
    },
    children: parts,
  })] })],
});

const W = 9360; // usable width in DXA for 1in margins on A4-ish

// =============== DOCUMENT ===============
const children = [];

// --- Masthead ---
children.push(new Paragraph({
  spacing: { after: 200 },
  children: [new d.ImageRun({
    type: 'png',
    data: fs.readFileSync(require('path').join(__dirname, 'sugarcare-logo.png')),
    transformation: { width: 215, height: 52 },
  })],
}));
children.push(new Paragraph({
  spacing: { after: 240 },
  children: [new TextRun({
    text: 'HOMORX HEALTHTECH PVT LTD · KERALA', font: FONT, size: 15, bold: true,
    color: FAINT, characterSpacing: 30,
  })],
}));

// --- Title block (SAMPLE CONTENT — placeholders only; replace with the real document) ---
children.push(new Paragraph({
  spacing: { after: 60 },
  children: [new TextRun({
    text: 'SAMPLE DOCUMENT', font: FONT, size: 16, bold: true, color: FAINT, characterSpacing: 30,
  })],
}));
children.push(new Paragraph({
  spacing: { after: 40 },
  children: [new TextRun({ text: 'PROGRAMME BRIEF', font: FONT, size: 52, bold: true, color: INK, characterSpacing: -8 })],
}));
children.push(new Paragraph({
  spacing: { after: 140 },
  children: [new TextRun({ text: '[Programme name]', font: FONT, size: 26, bold: true, color: PURPLE })],
}));
children.push(rp([
  ['A [duration] programme for [location]. Delivered by ', {}],
  ['Sugar', { bold: true }], ['CARE', { bold: true, color: ORANGE }],
  [' Clinics with [partner name].', {}],
]));
children.push(p('[One-sentence purpose of the programme.]', { italics: true, color: SEC }));

children.push(rule());

// --- Section with paragraph + table ---
children.push(ruleShort());
children.push(h2('How the programme works'));
children.push(p('[Short paragraph describing the approach. Keep sentences plain and specific.]', { after: 200 }));

children.push(eyebrow('The stages'));
children.push(makeTable(
  [2000, 4100, 3260],
  ['Stage', 'What happens', 'What it is for'],
  [
    ['[Stage 1]', '[Description of stage 1]', '[Purpose of stage 1]'],
    ['[Stage 2]', '[Description of stage 2]', '[Purpose of stage 2]'],
    ['[Stage 3]', '[Description of stage 3]', '[Purpose of stage 3]'],
  ],
));

children.push(rule());

// --- Section with bullets ---
children.push(ruleShort());
children.push(h2('Who does what'));
children.push(eyebrow('[Partner name] — role'));
['[Responsibility 1]', '[Responsibility 2]', '[Responsibility 3]'].forEach(t => children.push(bullet(t)));
children.push(new Paragraph({
  spacing: { before: 160, after: 80 },
  children: [
    ...wordmark(16),
    new TextRun({ text: ' CLINICS — ROLE', font: FONT, size: 16, bold: true, color: PURPLE, characterSpacing: 26 }),
  ],
}));
['[Responsibility 1]', '[Responsibility 2]', '[Responsibility 3]'].forEach(t => children.push(bullet(t)));

children.push(rule());

// --- Outcomes + callout ---
children.push(ruleShort());
children.push(h2('What we will report'));
['[Measurable outcome 1]', '[Measurable outcome 2]', '[Measurable outcome 3]'].forEach(t => children.push(bullet(t)));

children.push(new Paragraph({ spacing: { after: 160 }, children: [] }));
children.push(callout([
  new Paragraph({
    spacing: { after: 100 },
    children: [new TextRun({
      text: 'WHAT WE WILL NOT CLAIM', font: FONT, size: 16, bold: true, color: PURPLE, characterSpacing: 26,
    })],
  }),
  new Paragraph({
    spacing: { after: 0, line: 300 },
    children: [new TextRun({
      text: '[State plainly what this programme cannot show. Use control / management framing only — never cure, reversal or "diabetes-free" claims. Run any public-facing copy through sugarcare-marketing-compliance.]',
      font: FONT, size: 21, color: INK, italics: true,
    })],
  }),
]));

children.push(rule(300));
children.push(new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { after: 0 },
  children: [new TextRun({
    text: '[CLOSING LINE]',
    font: FONT, size: 17, bold: true, color: PURPLE, characterSpacing: 30,
  })],
}));

const doc = new Document({
  creator: 'SugarCARE Clinics',
  title: 'Sample Programme Brief',
  styles: {
    default: {
      document: { run: { font: FONT, size: 21, color: INK }, paragraph: { spacing: {} } },
    },
  },
  numbering: {
    config: [{
      reference: 'sc-bullets',
      levels: [{
        level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT,
        style: {
          run: { color: PURPLE, font: FONT, size: 22 },
          paragraph: { indent: { left: 340, hanging: 220 } },
        },
      }],
    }],
  },
  sections: [{
    properties: {
      page: {
        margin: { top: 1200, bottom: 1100, left: 1080, right: 1080 },
      },
    },
    children,
  }],
});

Packer.toBuffer(doc).then(b => {
  const out = require('path').join(process.cwd(), 'sample-brief.docx');
  fs.writeFileSync(out, b);
  console.log('written', out, b.length);
});
