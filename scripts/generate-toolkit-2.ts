// Generates ONLY the 2nd Toolkit's original files in ./seed-files without touching any existing files.
// Usage: npx tsx scripts/generate-toolkit-2.ts
import { mkdirSync, statSync, writeFileSync } from "node:fs";
import ExcelJS from "exceljs";
import { PDFDocument, rgb, StandardFonts, type PDFFont } from "pdf-lib";

const OUT = "seed-files";
const NAVY = "FF0F1D33";
const GOLD = "FFC49A45";
const SAGE = "FF466D5A";
const INPUT_BG = "FFFFF8E7";
const SUBTLE_BG = "FFF4F6F9";
const USD = "$#,##0;($#,##0);\"-\"";
const NOTE = "Original educational companion workbook by LifeVerage (lifeverage.world). Educational use only, not financial advice.";

function createBook() {
  const book = new ExcelJS.Workbook();
  book.creator = "LifeVerage";
  book.calcProperties.fullCalcOnLoad = true;
  return book;
}

function createSheet(book: ExcelJS.Workbook, name: string, title: string, intro: string, widths: number[]) {
  const ws = book.addWorksheet(name, {
    views: [{ showGridLines: false }],
    pageSetup: { fitToPage: true, fitToWidth: 1, fitToHeight: 0, orientation: "portrait" },
  });
  ws.columns = widths.map((width) => ({ width }));
  ws.getCell("A1").value = title;
  ws.getCell("A1").font = { name: "Calibri", size: 18, bold: true, color: { argb: NAVY } };
  ws.getCell("A2").value = intro;
  ws.getCell("A2").font = { name: "Calibri", size: 11, color: { argb: "FF55606F" } };
  ws.getRow(1).height = 28;
  ws.getRow(2).height = 20;
  return ws;
}

function headerRow(ws: ExcelJS.Worksheet, row: number, labels: string[], rightFrom = 1) {
  ws.getRow(row).height = 24;
  labels.forEach((label, i) => {
    const cell = ws.getCell(row, i + 1);
    cell.value = label;
    cell.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: NAVY } };
    cell.alignment = { horizontal: i >= rightFrom ? "right" : "left", wrapText: true, vertical: "middle" };
  });
}

function inputCell(cell: ExcelJS.Cell, value: ExcelJS.CellValue, format?: string) {
  cell.value = value;
  if (format) cell.numFmt = format;
  cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: INPUT_BG } };
  cell.border = { bottom: { style: "thin", color: { argb: GOLD } } };
}

function calcCell(cell: ExcelJS.Cell, formula: string, format?: string, bold = false) {
  cell.value = { formula } as ExcelJS.CellFormulaValue;
  if (format) cell.numFmt = format;
  cell.font = { name: "Calibri", size: 11, bold, color: { argb: bold ? NAVY : "FF1F2937" } };
  if (bold) {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: SUBTLE_BG } };
    cell.border = { top: { style: "thin", color: { argb: GOLD } }, bottom: { style: "double", color: { argb: NAVY } } };
  }
}

function buildWorksheet(): ExcelJS.Workbook {
  const book = createBook();

  // Tab 1: Start Here
  const start = createSheet(
    book,
    "Start Here",
    "Wealth & Leverage Action Worksheet",
    "An original LifeVerage companion workbook for turning timeless wealth, leverage, and clear-judgment principles into measurable weekly action.",
    [32, 68],
  );
  headerRow(start, 4, ["Sheet", "How to use it"], 99);
  const overview: [string, string][] = [
    ["1. Hourly Rate & Outsourcing", "Set your aspirational hourly rate and evaluate which low-leverage tasks to automate, delegate, or eliminate."],
    ["2. Leverage Audit", "Score your current work across Labor, Capital, Code, and Media to shift from renting time to building equity and compounding assets."],
    ["3. Specific Knowledge Map", "Identify the rare intersection of curiosity, skill, and market demand that cannot be easily outsourced or commoditized."],
    ["4. Decision & Habit Filter", "Score major career, business, and financial decisions on long-term compounding, reversibility, and peace of mind."],
  ];
  overview.forEach(([tab, desc], i) => {
    const r = 5 + i;
    start.getRow(r).height = 28;
    start.getCell(r, 1).value = tab;
    start.getCell(r, 1).font = { bold: true, color: { argb: NAVY } };
    start.getCell(r, 2).value = desc;
    start.getCell(r, 2).alignment = { wrapText: true, vertical: "middle" };
  });

  start.getCell("A11").value = "Recommended Reading";
  start.getCell("A11").font = { bold: true, size: 12, color: { argb: SAGE } };
  start.getCell("A12").value =
    "This LifeVerage workbook is an original educational tool inspired by modern wealth and judgment frameworks. For Eric Jorgenson's full free book 'The Almanack of Naval Ravikant', download the official edition at https://www.navalmanack.com/.";
  start.getCell("A12").alignment = { wrapText: true };
  start.mergeCells("A12:B13");
  start.getCell("A15").value = NOTE;
  start.getCell("A15").font = { italic: true, size: 10, color: { argb: "FF6B7280" } };

  // Tab 2: Hourly Rate & Outsourcing
  const hourly = createSheet(
    book,
    "Hourly Rate & Outsourcing",
    "Aspirational Hourly Rate & Delegation Calculator",
    "Fill in the shaded cells. Any recurring task that costs less than your aspirational hourly rate is a candidate to automate, delegate, or drop.",
    [34, 18, 18, 18, 22],
  );
  headerRow(hourly, 4, ["Baseline Inputs", "Value", "Unit", "", ""], 1);
  const inputs: [string, number, string, string][] = [
    ["Current annual income (USD/CAD)", 90000, USD, "per year"],
    ["Working hours per week", 45, "0", "hours / week"],
    ["Working weeks per year", 48, "0", "weeks / year"],
    ["Aspirational hourly rate target", 150, USD, "per hour"],
  ];
  inputs.forEach(([label, val, fmt, unit], idx) => {
    const r = 5 + idx;
    hourly.getCell(r, 1).value = label;
    inputCell(hourly.getCell(r, 2), val, fmt);
    hourly.getCell(r, 3).value = unit;
    hourly.getCell(r, 3).font = { color: { argb: "FF6B7280" } };
  });

  hourly.getCell(9, 1).value = "Current implied hourly rate";
  calcCell(hourly.getCell(9, 2), "IF(B6*B7=0,0,B5/(B6*B7))", USD, true);
  hourly.getCell(10, 1).value = "Leverage gap (Target - Current)";
  calcCell(hourly.getCell(10, 2), "B8-B9", USD, true);

  headerRow(hourly, 12, ["Recurring Task", "Hours / Month", "Outsource Cost / Hr", "Monthly Savings Value", "Recommended Action"], 1);
  const sampleTasks: [string, number, number][] = [
    ["Routine bookkeeping & receipts", 4, 35],
    ["Grocery shopping & errands", 8, 20],
    ["Basic admin & inbox sorting", 6, 25],
    ["Repetitive formatting / editing", 5, 40],
    ["Home cleaning & yard work", 8, 30],
    ["Custom task #1 (edit me)", 4, 30],
    ["Custom task #2 (edit me)", 3, 25],
  ];
  sampleTasks.forEach(([task, hrs, cost], idx) => {
    const r = 13 + idx;
    hourly.getCell(r, 1).value = task;
    inputCell(hourly.getCell(r, 2), hrs, "0.0");
    inputCell(hourly.getCell(r, 3), cost, USD);
    calcCell(hourly.getCell(r, 4), `B${r}*($B$8-C${r})`, USD);
    calcCell(hourly.getCell(r, 5), `IF(C${r}<$B$8,"Delegate / Automate","Keep or Eliminate")`);
    hourly.getCell(r, 5).alignment = { horizontal: "right" };
  });
  const totRow = 13 + sampleTasks.length;
  hourly.getCell(totRow, 1).value = "Total Monthly Hours & Net Value";
  hourly.getCell(totRow, 1).font = { bold: true, color: { argb: NAVY } };
  calcCell(hourly.getCell(totRow, 2), `SUM(B13:B${totRow - 1})`, "0.0", true);
  calcCell(hourly.getCell(totRow, 4), `SUM(D13:D${totRow - 1})`, USD, true);
  hourly.getCell(totRow + 2, 1).value = NOTE;

  // Tab 3: Leverage Audit
  const lev = createSheet(
    book,
    "Leverage Audit",
    "Four Types of Leverage Audit",
    "Score each leverage pillar from 1 (low) to 10 (high) for your current career or business, then define one 90-day upgrade.",
    [24, 34, 14, 14, 36],
  );
  headerRow(lev, 4, ["Leverage Type", "How It Scales", "Current (1-10)", "90-Day Target", "One Concrete 90-Day Action"], 2);
  const pillars: [string, string, number, number, string][] = [
    ["Code & Automation", "Software, scripts, AI workflows, and tools that run 24/7 at near-zero marginal cost.", 3, 7, "Automate 1 weekly workflow or ship a simple digital tool."],
    ["Media & Distribution", "Writing, YouTube, podcasts, and guides that educate thousands while you sleep.", 4, 8, "Publish 1 high-signal piece weekly sharing your real lessons."],
    ["Capital & Equity", "Index funds, business ownership, IP, and cash-flowing assets compounding over decades.", 5, 8, "Automate monthly investing and negotiate equity or ownership."],
    ["Labor & Team", "Trusted collaborators, contractors, or specialists multiplying execution capacity.", 3, 6, "Document 2 SOPs and delegate recurring low-leverage tasks."],
  ];
  pillars.forEach(([type, desc, cur, tgt, act], idx) => {
    const r = 5 + idx;
    lev.getRow(r).height = 36;
    lev.getCell(r, 1).value = type;
    lev.getCell(r, 1).font = { bold: true, color: { argb: NAVY } };
    lev.getCell(r, 2).value = desc;
    lev.getCell(r, 2).alignment = { wrapText: true, vertical: "middle" };
    inputCell(lev.getCell(r, 3), cur, "0");
    inputCell(lev.getCell(r, 4), tgt, "0");
    inputCell(lev.getCell(r, 5), act);
    lev.getCell(r, 5).alignment = { wrapText: true, vertical: "middle" };
  });
  lev.getCell(9, 1).value = "Average Leverage Score";
  lev.getCell(9, 1).font = { bold: true, color: { argb: NAVY } };
  calcCell(lev.getCell(9, 3), "AVERAGE(C5:C8)", "0.0", true);
  calcCell(lev.getCell(9, 4), "AVERAGE(D5:D8)", "0.0", true);
  lev.getCell(11, 1).value = NOTE;

  // Tab 4: Specific Knowledge Map
  const sk = createSheet(
    book,
    "Specific Knowledge Map",
    "Specific Knowledge & Accountability Builder",
    "Map the skills that feel like play to you but look like work to others, then pair them with accountability and long-term games.",
    [28, 52, 24],
  );
  headerRow(sk, 4, ["Prompt", "Your Honest Answer (Edit Shaded Cells)", "Actionable Next Step"], 99);
  const prompts: [string, string, string][] = [
    ["Curiosity & Obsession", "What topics do you naturally read about on weekends without being asked?", "Turn top 1 topic into a weekly study log"],
    ["Unique Skill Stack", "Which 2-3 skills do you combine that few people around you combine?", "Build 1 portfolio project combining them"],
    ["Accountability", "Where can you put your own name and reputation on a measurable outcome?", "Own 1 visible deliverable this quarter"],
    ["Long-Term People", "Who are 3 high-integrity, long-term thinkers you want to build with?", "Schedule 1 thoughtful conversation/month"],
    ["Asset Ownership", "What asset (equity, IP, product, portfolio) will still pay you in 5 years?", "Dedicate 5 protected hours/week to it"],
  ];
  prompts.forEach(([p, a, n], idx) => {
    const r = 5 + idx;
    sk.getRow(r).height = 34;
    sk.getCell(r, 1).value = p;
    sk.getCell(r, 1).font = { bold: true, color: { argb: NAVY } };
    inputCell(sk.getCell(r, 2), a);
    sk.getCell(r, 2).alignment = { wrapText: true, vertical: "middle" };
    inputCell(sk.getCell(r, 3), n);
    sk.getCell(r, 3).alignment = { wrapText: true, vertical: "middle" };
  });
  sk.getCell(11, 1).value = NOTE;

  // Tab 5: Decision & Habit Filter
  const dec = createSheet(
    book,
    "Decision & Habit Filter",
    "Long-Term Decision & Compounding Filter",
    "Rate big choices from 1 to 5 across four clarity criteria. Prioritize decisions scoring 16+ out of 20.",
    [32, 15, 15, 15, 15, 14, 22],
  );
  headerRow(dec, 4, ["Decision / Opportunity", "Compounds? (1-5)", "Builds Equity? (1-5)", "High Integrity? (1-5)", "Peace of Mind? (1-5)", "Total (/20)", "Verdict"], 1);
  const decisions: [string, number, number, number, number][] = [
    ["Automate 20% monthly index investing", 5, 5, 5, 5],
    ["Launch a focused digital product / course", 5, 5, 5, 4],
    ["Take a high-stress short-term side gig", 2, 1, 4, 2],
    ["Your Decision #1 (edit me)", 4, 4, 5, 4],
    ["Your Decision #2 (edit me)", 3, 3, 4, 4],
  ];
  decisions.forEach(([name, c1, c2, c3, c4], idx) => {
    const r = 5 + idx;
    dec.getCell(r, 1).value = name;
    inputCell(dec.getCell(r, 2), c1, "0");
    inputCell(dec.getCell(r, 3), c2, "0");
    inputCell(dec.getCell(r, 4), c3, "0");
    inputCell(dec.getCell(r, 5), c4, "0");
    calcCell(dec.getCell(r, 6), `SUM(B${r}:E${r})`, "0", true);
    calcCell(dec.getCell(r, 7), `IF(F${r}>=16,"Strong Yes",IF(F${r}>=12,"Consider Carefully","Say No"))`);
    dec.getCell(r, 7).alignment = { horizontal: "right" };
  });
  dec.getCell(12, 1).value = NOTE;

  return book;
}

function wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

async function buildPdf(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle("LifeVerage — Wealth & Leverage Playbook");
  doc.setAuthor("LifeVerage");
  doc.setSubject("Original LifeVerage study guide on wealth creation, specific knowledge, leverage, clear judgment, and long-term compounding.");

  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const italic = await doc.embedFont(StandardFonts.HelveticaOblique);

  const navy = rgb(15 / 255, 29 / 255, 51 / 255);
  const gold = rgb(196 / 255, 154 / 255, 69 / 255);
  const sage = rgb(70 / 255, 109 / 255, 90 / 255);
  const ink = rgb(31 / 255, 41 / 255, 55 / 255);
  const muted = rgb(95 / 255, 107 / 255, 122 / 255);
  const softBg = rgb(247 / 255, 245 / 255, 240 / 255);

  const W = 595;
  const H = 842;
  const M = 54;
  const CW = W - M * 2;

  let page = doc.addPage([W, H]);
  let y = H - 56;
  let pageNum = 1;

  const drawFooter = (p: ReturnType<typeof doc.addPage>, num: number) => {
    p.drawLine({ start: { x: M, y: 42 }, end: { x: W - M, y: 42 }, thickness: 0.75, color: rgb(225 / 255, 222 / 255, 214 / 255) });
    p.drawText("LifeVerage  |  Understand Money. Master Your Decisions. Build Your Wealth.  |  lifeverage.world", {
      x: M,
      y: 28,
      size: 8.5,
      font: regular,
      color: muted,
    });
    p.drawText(`Page ${num}`, { x: W - M - 32, y: 28, size: 8.5, font: bold, color: navy });
  };

  const newPage = () => {
    drawFooter(page, pageNum);
    pageNum += 1;
    page = doc.addPage([W, H]);
    y = H - 56;
    page.drawText("LIFEVERAGE  —  WEALTH & LEVERAGE PLAYBOOK", { x: M, y: H - 30, size: 8, font: bold, color: gold });
    page.drawLine({ start: { x: M, y: H - 36 }, end: { x: W - M, y: H - 36 }, thickness: 0.6, color: rgb(225 / 255, 222 / 255, 214 / 255) });
  };

  const ensureSpace = (needed: number) => {
    if (y - needed < 64) newPage();
  };

  // Cover Header Banner
  page.drawRectangle({ x: 0, y: H - 185, width: W, height: 185, color: navy });
  page.drawText("LIFEVERAGE EDUCATIONAL PLAYBOOK", { x: M, y: H - 52, size: 10, font: bold, color: gold });
  page.drawText("Wealth, Leverage &", { x: M, y: H - 92, size: 28, font: bold, color: rgb(1, 1, 1) });
  page.drawText("Clear Judgment", { x: M, y: H - 124, size: 28, font: bold, color: rgb(1, 1, 1) });
  page.drawText("A practical framework for building assets, applying modern leverage, and compounding better decisions.", {
    x: M,
    y: H - 154,
    size: 11,
    font: regular,
    color: rgb(215 / 255, 222 / 255, 232 / 255),
  });
  page.drawRectangle({ x: M, y: H - 185, width: 90, height: 4, color: gold });

  y = H - 220;

  const addSection = (num: string, title: string, paragraphs: string[], bullets: string[], action: string) => {
    ensureSpace(150);
    page.drawText(`${num}  ${title}`, { x: M, y, size: 14, font: bold, color: navy });
    y -= 6;
    page.drawLine({ start: { x: M, y }, end: { x: M + 48, y }, thickness: 2, color: gold });
    y -= 18;

    for (const para of paragraphs) {
      const lines = wrapText(para, regular, 10.5, CW);
      ensureSpace(lines.length * 15 + 10);
      for (const line of lines) {
        page.drawText(line, { x: M, y, size: 10.5, font: regular, color: ink });
        y -= 15;
      }
      y -= 6;
    }

    for (const b of bullets) {
      const lines = wrapText(b, regular, 10, CW - 18);
      ensureSpace(lines.length * 14 + 6);
      page.drawCircle({ x: M + 5, y: y + 3.5, size: 2.3, color: sage });
      for (const line of lines) {
        page.drawText(line, { x: M + 16, y, size: 10, font: regular, color: ink });
        y -= 14;
      }
      y -= 4;
    }

    // Action callout box
    const actionLines = wrapText(`Action Step: ${action}`, bold, 9.8, CW - 24);
    const boxH = actionLines.length * 14 + 16;
    ensureSpace(boxH + 18);
    page.drawRectangle({ x: M, y: y - boxH + 8, width: CW, height: boxH, color: softBg });
    page.drawRectangle({ x: M, y: y - boxH + 8, width: 3.5, height: boxH, color: sage });
    let ay = y - 6;
    for (const line of actionLines) {
      page.drawText(line, { x: M + 14, y: ay, size: 9.8, font: bold, color: navy });
      ay -= 14;
    }
    y = y - boxH - 16;
  };

  addSection(
    "01",
    "Wealth vs. Money vs. Status",
    [
      "Most people spend decades chasing income (money) or social rank (status) while overlooking true wealth. Money is simply how society transfers time and value. Status is a zero-sum ranking game where someone else must lose for you to climb.",
      "Wealth is different: wealth consists of assets, ownership, systems, and investments that earn while you sleep. Building wealth is a positive-sum game — you create something genuinely useful at scale and keep a piece of the ownership.",
    ],
    [
      "Renting your time caps your upside linearly; owning equity, products, or compounding portfolios decouples your income from hours worked.",
      "Avoid status traps (lifestyle inflation, flashy debt, and comparison spending) that quietly convert future freedom into monthly obligations.",
      "Measure progress by net worth, savings rate, and owned productive assets — not by appearances.",
    ],
    "Open the accompanying Excel workbook and list one owned asset you will build or fund automatically every month this year.",
  );

  addSection(
    "02",
    "Specific Knowledge & Accountability",
    [
      "If a skill can be taught quickly in a standard classroom, it can usually be commoditized or automated. Specific knowledge is built through genuine curiosity, apprenticeship, and hands-on iteration — it often sits at the unique intersection of two or three disciplines.",
      "Pair specific knowledge with accountability: take ownership of measurable outcomes under your own name. When you accept responsibility for results, you earn the trust and equity that anonymous effort rarely receives.",
    ],
    [
      "Notice what feels like play to you but looks like hard work to others — that is your strongest clue to durable specific knowledge.",
      "Build foundational fluency in reading, writing, arithmetic, persuasion, and basic financial literacy — these never expire.",
      "Choose long-term games with high-integrity people so trust and reputation compound year after year.",
    ],
    "Complete the 'Specific Knowledge Map' tab in your worksheet to identify your top 3 compounding strengths.",
  );

  addSection(
    "03",
    "The Four Pillars of Modern Leverage",
    [
      "Leverage is the force multiplier on your judgment. Historically, leverage required permission — you needed someone to lend you money (capital) or work for you (labor). Today, the highest-return forms of leverage are permissionless: code and media.",
      "Code (software, scripts, automations) and media (articles, videos, podcasts, templates) replicate at virtually zero marginal cost. Once created, they can serve ten people or ten million people without asking anyone's permission.",
    ],
    [
      "Labor leverage: working with skilled people and delegating routine tasks below your aspirational hourly rate.",
      "Capital leverage: compounding savings through diversified investments, tax-advantaged accounts (401(k)/IRA in the US, RRSP/TFSA/FHSA in Canada), and business ownership.",
      "Code & Media leverage: publishing clear educational content, digital tools, or automated workflows that operate 24/7.",
    ],
    "Use the 'Hourly Rate & Outsourcing' and 'Leverage Audit' tabs to eliminate 5+ low-leverage hours per month.",
  );

  addSection(
    "04",
    "Clear Judgment & Long-Term Compounding",
    [
      "In an age of infinite leverage, judgment matters more than raw hours worked. One well-reasoned decision on career direction, asset allocation, debt avoidance, or business partners can outweigh years of frantic busywork.",
      "All significant returns in life — in wealth, relationships, and knowledge — come from compound interest. The hardest part of compounding is staying patient and consistent during the quiet early years.",
    ],
    [
      "Protect your calendar for deep thinking; chronic busyness destroys the clarity required for high-stakes financial decisions.",
      "Read foundational books slowly rather than skimming daily market noise and hot takes.",
      "Before saying yes to any major commitment, score it on compounding potential, ownership, integrity, and peace of mind.",
    ],
    "Score your next 3 major career or financial decisions in the 'Decision & Habit Filter' tab before committing.",
  );

  addSection(
    "05",
    "Happiness as a Practicable Skill",
    [
      "Financial independence is meant to buy autonomy and peace of mind — not an endless treadmill of higher anxiety. Happiness is not merely something you inherit; it is a set of daily choices and habits you can practice.",
      "Protecting your physical health, sleeping well, keeping your desires intentional, and living below your means create the emotional stability needed to invest patiently through market cycles.",
    ],
    [
      "Keep your fixed living costs comfortably below your income so you always retain walk-away power.",
      "Treat health, sleep, and daily movement as non-negotiable foundations — wealth without health has no utility.",
      "Choose internal scorecards (calm, craftsmanship, family, freedom) over external applause.",
    ],
    "Schedule one 20-minute monthly Money & Clarity Review on the same calendar day every month.",
  );

  // Recommended Reading & Attribution Box
  ensureSpace(120);
  page.drawRectangle({ x: M, y: y - 92, width: CW, height: 96, color: softBg });
  page.drawRectangle({ x: M, y: y - 92, width: 3.5, height: 96, color: gold });
  page.drawText("Recommended Reading & Attribution", { x: M + 14, y: y - 14, size: 11, font: bold, color: navy });
  const attrLines = wrapText(
    "This Wealth & Leverage Playbook is an original educational guide written by LifeVerage (lifeverage.world). If you would like to read Eric Jorgenson's full free book 'The Almanack of Naval Ravikant' (which explores many of these ideas in depth), you can download the official free edition directly from the author at: https://www.navalmanack.com/",
    regular,
    9.5,
    CW - 28,
  );
  let ty = y - 32;
  for (const line of attrLines) {
    page.drawText(line, { x: M + 14, y: ty, size: 9.5, font: regular, color: ink });
    ty -= 13;
  }
  page.drawText("Disclaimer: Educational content only. Not personalized financial, tax, or investment advice.", {
    x: M + 14,
    y: y - 84,
    size: 8.5,
    font: italic,
    color: muted,
  });

  drawFooter(page, pageNum);
  return doc.save();
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const pdfPath = `${OUT}/wealth-leverage-playbook.pdf`;
  const xlsxPath = `${OUT}/wealth-leverage-worksheet.xlsx`;

  const pdfBytes = await buildPdf();
  writeFileSync(pdfPath, pdfBytes);

  const book = buildWorksheet();
  await book.xlsx.writeFile(xlsxPath);

  console.log("Generated 2nd Toolkit files cleanly (existing seed-files untouched):");
  console.log(`- ${pdfPath}: ${statSync(pdfPath).size} bytes`);
  console.log(`- ${xlsxPath}: ${statSync(xlsxPath).size} bytes`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
