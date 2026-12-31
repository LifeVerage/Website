// Creates the sample spreadsheets and PDFs, then uploads them to the private storage bucket.
// Usage: npm run seed:files            (create and upload)
//        npm run seed:files -- --local (only write them to ./seed-files)
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import ExcelJS from "exceljs";
import { PDFDocument, rgb, StandardFonts, type PDFFont } from "pdf-lib";

const OUT = "seed-files";
const RUPEE = '[$₹-4009]#,##0;[Red]-[$₹-4009]#,##0';
const DARK = "FF1C2430";
const GOLD = "FFC9A65B";
const INPUT = "FFFFF6DF";
const NOTE = "Educational template from LifeVerage. Not financial advice.";

function sheet(book: ExcelJS.Workbook, name: string, title: string, intro: string, widths: number[]) {
  const ws = book.addWorksheet(name, { views: [{ showGridLines: false }], pageSetup: { fitToPage: true, fitToWidth: 1, fitToHeight: 0, orientation: "portrait" } });
  ws.columns = widths.map((width) => ({ width }));
  ws.getCell("A1").value = title;
  ws.getCell("A1").font = { size: 18, bold: true, color: { argb: DARK } };
  ws.getCell("A2").value = intro;
  ws.getCell("A2").font = { color: { argb: "FF55606F" } };
  return ws;
}
function header(ws: ExcelJS.Worksheet, row: number, labels: string[]) {
  labels.forEach((label, i) => {
    const cell = ws.getCell(row, i + 1);
    cell.value = label;
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: DARK } };
    cell.alignment = { horizontal: i ? "right" : "left", wrapText: true, vertical: "middle" };
  });
}
function input(cell: ExcelJS.Cell, value: ExcelJS.CellValue, format = RUPEE) {
  cell.value = value;
  cell.numFmt = format;
  cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: INPUT } };
  cell.border = { bottom: { style: "hair", color: { argb: GOLD } } };
}
function calc(cell: ExcelJS.Cell, formula: string, format = RUPEE, bold = false) {
  cell.value = { formula } as ExcelJS.CellFormulaValue;
  cell.numFmt = format;
  if (bold) {
    cell.font = { bold: true };
    cell.border = { top: { style: "thin", color: { argb: GOLD } } };
  }
}
const newBook = () => {
  const book = new ExcelJS.Workbook();
  book.creator = "LifeVerage";
  book.calcProperties.fullCalcOnLoad = true;
  return book;
};

function budget() {
  const book = newBook();
  const ws = sheet(book, "Budget", "Monthly Budget Planner", "Fill in the shaded cells. Difference and totals update by themselves.", [34, 16, 16, 16, 14]);
  const groups: [string, string, [string, number][]][] = [
    ["Income", "Income", [["Salary after tax", 60000], ["Other income", 0]]],
    ["Needs", "Needs", [["Rent or home EMI", 18000], ["Groceries", 8000], ["Electricity, water, gas", 3000], ["Transport", 3500], ["Insurance", 2000], ["Phone and internet", 1200]]],
    ["Wants", "Wants", [["Eating out", 4000], ["Shopping", 3000], ["Subscriptions", 800], ["Travel and fun", 3500]]],
    ["Savings and debt", "Savings", [["Emergency fund", 5000], ["Investments", 6000], ["Extra loan payment", 2000]]],
  ];
  let row = 4;
  const totals: Record<string, number> = {};
  for (const [title, key, lines] of groups) {
    header(ws, row, [title, "Planned", "Actual", "Difference"]);
    const first = ++row;
    for (const [label, planned] of lines) {
      ws.getCell(row, 1).value = label;
      input(ws.getCell(row, 2), planned);
      input(ws.getCell(row, 3), null);
      calc(ws.getCell(row, 4), key === "Income" ? `C${row}-B${row}` : `B${row}-C${row}`);
      row++;
    }
    ws.getCell(row, 1).value = `Total ${title.toLowerCase()}`;
    ws.getCell(row, 1).font = { bold: true };
    for (const col of ["B", "C", "D"]) calc(ws.getCell(`${col}${row}`), `SUM(${col}${first}:${col}${row - 1})`, RUPEE, true);
    totals[key] = row;
    row += 2;
  }
  header(ws, row, ["Summary (planned)", "Amount", "Share of income", "Reference"]);
  for (const [key, ref] of [["Needs", 0.5], ["Wants", 0.3], ["Savings", 0.2]] as const) {
    row++;
    ws.getCell(row, 1).value = key;
    calc(ws.getCell(row, 2), `B${totals[key]}`);
    calc(ws.getCell(row, 3), `IF(B${totals.Income}=0,0,B${row}/B${totals.Income})`, "0%");
    ws.getCell(row, 4).value = ref;
    ws.getCell(row, 4).numFmt = "0%";
  }
  row++;
  ws.getCell(row, 1).value = "Left to assign";
  calc(ws.getCell(row, 2), `B${totals.Income}-B${totals.Needs}-B${totals.Wants}-B${totals.Savings}`, RUPEE, true);
  ws.getCell(row + 2, 1).value = "50/30/20 is a starting point, not a rule. High rents often push needs above 50%.";
  ws.getCell(row + 3, 1).value = NOTE;
  return book;
}

function sipPlanner() {
  const book = newBook();
  const ws = sheet(book, "SIP plan", "SIP Year-by-Year Planner", "Change the shaded cells. Returns are an assumption, not a promise.", [30, 18, 20, 20, 20]);
  ([["Monthly investment", 10000, RUPEE], ["Assumed annual return", 0.1, "0.0%"], ["Increase in SIP each year", 0.05, "0.0%"], ["Assumed inflation", 0.06, "0.0%"]] as const).forEach(([label, value, format], i) => {
    ws.getCell(4 + i, 1).value = label;
    input(ws.getCell(4 + i, 2), value, format);
  });
  header(ws, 9, ["Year", "Monthly amount", "Total invested", "Estimated value", "Value in today's money"]);
  for (let y = 1; y <= 30; y++) {
    const r = 9 + y;
    ws.getCell(r, 1).value = y;
    ws.getCell(r, 1).alignment = { horizontal: "left" };
    calc(ws.getCell(r, 2), y === 1 ? "$B$4" : `B${r - 1}*(1+$B$6)`);
    calc(ws.getCell(r, 3), y === 1 ? `B${r}*12` : `C${r - 1}+B${r}*12`);
    // last year's balance grows for 12 months; this year's instalments go in at the start of each month
    const year = `IF($B$5=0,B${r}*12,B${r}*((1+$B$5/12)^12-1)/($B$5/12)*(1+$B$5/12))`;
    calc(ws.getCell(r, 4), y === 1 ? year : `D${r - 1}*(1+$B$5/12)^12+${year}`);
    calc(ws.getCell(r, 5), `D${r}/(1+$B$7)^A${r}`);
  }
  ws.getCell(41, 1).value = NOTE;
  ws.views = [{ state: "frozen", ySplit: 9, showGridLines: false }];
  return book;
}

function retirement() {
  const book = newBook();
  const ws = sheet(book, "Retirement gap", "Retirement Gap Worksheet", "Fill in the shaded cells. The result is a rough estimate to discuss, not a target to rely on.", [52, 20]);
  const rows: [string, number | string, string, boolean][] = [
    ["Age today", 32, "0", true],
    ["Age at retirement", 60, "0", true],
    ["Years to plan for after retirement", 25, "0", true],
    ["Monthly expenses today", 40000, RUPEE, true],
    ["Assumed inflation", 0.06, "0.0%", true],
    ["Retirement savings today", 500000, RUPEE, true],
    ["Assumed return before retirement", 0.1, "0.0%", true],
    ["Assumed return after retirement", 0.07, "0.0%", true],
    ["Years until retirement", "B5-B4", "0", false],
    ["Monthly expenses at retirement", "B7*(1+B8)^B12", RUPEE, false],
    ["Real return after retirement", "(1+B11)/(1+B8)-1", "0.00%", false],
    ["Amount needed at retirement", "IF(ABS(B14)<0.000001,B13*12*B6,B13*12*(1-(1+B14)^-B6)/B14*(1+B14))", RUPEE, false],
    ["Projected value of today's savings", "B9*(1+B10)^B12", RUPEE, false],
    ["Estimated gap", "MAX(0,B15-B16)", RUPEE, false],
    ["Monthly investment that would close the gap", "IF(B10=0,B17/(B12*12),B17*(B10/12)/((1+B10/12)^(B12*12)-1)/(1+B10/12))", RUPEE, false],
  ];
  rows.forEach(([label, value, format, isInput], i) => {
    const r = 4 + i;
    ws.getCell(r, 1).value = label;
    if (isInput) input(ws.getCell(r, 2), value, format);
    else calc(ws.getCell(r, 2), String(value), format, r >= 15);
  });
  ws.getCell(20, 1).value = "Tax, medical costs and pensions such as EPF or NPS are not included.";
  ws.getCell(21, 1).value = NOTE;
  return book;
}

function netWorthTracker() {
  const book = newBook();
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const ws = sheet(book, "Net worth", "Net Worth Tracker", "Update every line on the same day each month. Use current values and outstanding balances.", [32, ...months.map(() => 13)]);
  const column = (i: number) => ws.getColumn(i + 2).letter;
  const block = (start: number, title: string, lines: string[]) => {
    header(ws, start, [title, ...months]);
    lines.forEach((label, i) => {
      ws.getCell(start + 1 + i, 1).value = label;
      months.forEach((_, m) => input(ws.getCell(start + 1 + i, m + 2), null));
    });
    const total = start + 1 + lines.length;
    ws.getCell(total, 1).value = `Total ${title.toLowerCase()}`;
    ws.getCell(total, 1).font = { bold: true };
    months.forEach((_, m) => calc(ws.getCell(total, m + 2), `SUM(${column(m)}${start + 1}:${column(m)}${total - 1})`, RUPEE, true));
    return total;
  };
  const assets = block(4, "Assets", ["Cash", "Savings account", "Fixed deposits", "Mutual funds and shares", "EPF, PPF, NPS", "Gold", "Property (market value)", "Other assets"]);
  const debts = block(assets + 2, "Liabilities", ["Home loan balance", "Vehicle loan balance", "Personal or education loan", "Credit card dues", "Money owed to family or friends"]);
  const net = debts + 2;
  header(ws, net, ["Net worth", ...months]);
  ws.getCell(net + 1, 1).value = "Assets minus liabilities";
  ws.getCell(net + 2, 1).value = "Change from last month";
  months.forEach((_, m) => {
    const c = column(m);
    calc(ws.getCell(net + 1, m + 2), `${c}${assets}-${c}${debts}`, RUPEE, true);
    if (m) calc(ws.getCell(net + 2, m + 2), `IF(COUNT(${c}5:${c}${assets - 1})=0,"",${c}${net + 1}-${column(m - 1)}${net + 1})`);
  });
  ws.getCell(net + 4, 1).value = NOTE;
  ws.pageSetup.orientation = "landscape";
  ws.views = [{ state: "frozen", xSplit: 1, ySplit: 4, showGridLines: false }];
  return book;
}

function loans() {
  const book = newBook();
  const ws = sheet(book, "Loans", "Loan Payoff Comparison", "Enter each loan, then try an extra monthly payment.", [24, 16, 12, 14, 16, 16, 16, 16, 16, 16]);
  header(ws, 4, ["Loan", "Balance", "Rate", "Months left", "Extra per month", "EMI", "Interest as planned", "Months with extra", "Interest with extra", "Interest saved"]);
  ws.getRow(4).height = 32;
  const examples: [string, number | null, number | null, number | null, number | null][] = [["Home loan", 2500000, 0.085, 216, 3000], ["Car loan", 450000, 0.095, 48, 1000], ["Personal loan", 150000, 0.14, 30, 1500], ["", null, null, null, null], ["", null, null, null, null]];
  examples.forEach(([name, balance, rate, months, extra], i) => {
    const r = 5 + i;
    input(ws.getCell(r, 1), name || null, "@");
    input(ws.getCell(r, 2), balance);
    input(ws.getCell(r, 3), rate, "0.0%");
    input(ws.getCell(r, 4), months, "0");
    input(ws.getCell(r, 5), extra);
    const when = (f: string) => `IF(OR(B${r}="",D${r}=""),"",${f})`;
    calc(ws.getCell(r, 6), when(`IF(C${r}=0,B${r}/D${r},B${r}*(C${r}/12)*(1+C${r}/12)^D${r}/((1+C${r}/12)^D${r}-1))`));
    calc(ws.getCell(r, 7), when(`F${r}*D${r}-B${r}`));
    calc(ws.getCell(r, 8), when(`IF(C${r}=0,B${r}/(F${r}+E${r}),-LN(1-B${r}*(C${r}/12)/(F${r}+E${r}))/LN(1+C${r}/12))`), "0.0");
    calc(ws.getCell(r, 9), when(`(F${r}+E${r})*H${r}-B${r}`));
    calc(ws.getCell(r, 10), when(`G${r}-I${r}`));
  });
  ws.getCell(10, 1).value = "Total";
  ws.getCell(10, 1).font = { bold: true };
  for (const c of ["B", "E", "F", "G", "I", "J"]) calc(ws.getCell(`${c}10`), `SUM(${c}5:${c}9)`, RUPEE, true);
  ws.getCell(12, 1).value = "Paying the highest interest rate first usually costs least overall. Check your lender's prepayment charges.";
  ws.getCell(13, 1).value = NOTE;
  ws.pageSetup.orientation = "landscape";
  return book;
}

const CSV = `Date,Category,Description,Payment method,Amount (INR)
2027-01-01,Groceries,Weekly vegetables and milk (example row - delete),UPI,850
2027-01-01,Transport,Metro card top-up (example row - delete),Card,500
2027-01-02,Eating out,Lunch with colleagues (example row - delete),Cash,320
`;

type Block = ["h", string] | ["p", string] | ["li", string] | ["box", string];

async function pdf(title: string, subtitle: string, blocks: Block[]) {
  const doc = await PDFDocument.create();
  doc.setTitle(title);
  doc.setAuthor("LifeVerage");
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.06, 0.08, 0.11);
  const grey = rgb(0.33, 0.38, 0.44);
  const gold = rgb(0.79, 0.65, 0.36);
  const [W, H, M] = [595, 842, 60];
  let page = doc.addPage([W, H]);
  page.drawRectangle({ x: 0, y: H - 170, width: W, height: 170, color: rgb(0.05, 0.067, 0.09) });
  page.drawText("LifeVerage", { x: M, y: H - 58, size: 12, font: bold, color: gold });
  page.drawText(title, { x: M, y: H - 105, size: 27, font: bold, color: rgb(1, 1, 1) });
  page.drawText(subtitle, { x: M, y: H - 132, size: 12, font: regular, color: rgb(0.65, 0.68, 0.73) });
  let y = H - 210;

  const wrap = (text: string, font: PDFFont, size: number, width: number) => {
    const lines: string[] = [];
    let line = "";
    for (const word of text.split(" ")) {
      const next = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(next, size) > width) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    return [...lines, line];
  };
  const room = (needed: number) => {
    if (y - needed < M + 20) {
      page = doc.addPage([W, H]);
      y = H - M;
    }
  };
  for (const [kind, text] of blocks) {
    if (kind === "h") {
      room(70);
      y -= 14;
      page.drawText(text, { x: M, y, size: 15, font: bold, color: ink });
      y -= 24;
      continue;
    }
    const indent = kind === "p" ? 0 : 20;
    const lines = wrap(text, regular, 11, W - 2 * M - indent);
    room(lines.length * 16);
    if (kind === "li") page.drawCircle({ x: M + 5, y: y + 4, size: 2, color: gold });
    if (kind === "box") page.drawRectangle({ x: M, y: y - 1.5, width: 10, height: 10, borderColor: grey, borderWidth: 1 });
    for (const line of lines) {
      page.drawText(line, { x: M + indent, y, size: 11, font: regular, color: ink });
      y -= 16;
    }
    y -= kind === "p" ? 8 : 4;
  }
  doc.getPages().forEach((p, i, all) => {
    p.drawText(NOTE, { x: M, y: 34, size: 8.5, font: regular, color: grey });
    p.drawText(`${i + 1} / ${all.length}`, { x: W - M - 20, y: 34, size: 8.5, font: regular, color: grey });
  });
  return Buffer.from(await doc.save());
}

const emergencyGuide = () =>
  pdf("Emergency Fund Guide", "Size it, park it, build it in stages", [
    ["p", "An emergency fund is money kept aside for a lost income, a medical bill or an urgent repair. Its job is to stop a bad month from turning into expensive debt."],
    ["h", "1. Work out one essential month"],
    ["p", "Add up only what you would still have to pay if your income stopped tomorrow:"],
    ["li", "Rent or home EMI, and other loan EMIs"], ["li", "Groceries, electricity, water, gas and phone"], ["li", "Transport, school fees, insurance and regular medicines"],
    ["p", "Leave out eating out, shopping and travel. The total is your essential month."],
    ["h", "2. Choose your target"],
    ["li", "About three essential months: steady job, two incomes at home, few people depending on you"], ["li", "About six essential months: one income, loans to pay, or people who depend on you"], ["li", "More than six: freelance or seasonal income, or a health condition in the family"],
    ["p", "Example: essentials of Rs 30,000 a month and a six-month target gives a fund of Rs 1,80,000."],
    ["h", "3. Keep it safe and reachable"],
    ["p", "Pick a place where the value does not swing and you can get the money within a day or two, such as a separate savings account or a deposit you can break. This money is for safety, so a lower return is acceptable. Shares and long lock-ins do not suit it."],
    ["h", "4. Build it in stages"],
    ["li", "Stage 1: a small starter amount, enough for one surprise bill"], ["li", "Stage 2: one full essential month"], ["li", "Stage 3: your full target"],
    ["p", "Set up an automatic transfer for the day after your salary arrives. If you carry credit card debt, many people finish stage 1 or 2 first, then clear the card, then return to stage 3."],
    ["h", "Checklist"],
    ["box", "I know my essential month: Rs ____________"], ["box", "My target is ____ months, or Rs ____________"], ["box", "The money sits in a separate account"], ["box", "An automatic transfer is set up for the ____ of each month"], ["box", "I will refill the fund first if I ever use it"],
  ]);

const termsGuide = () =>
  pdf("Investing Terms Explained", "The words that appear in fund documents", [
    ["h", "Risk and return"],
    ["p", "Return: how much an investment gains or loses, usually shown as a percentage for a year."], ["p", "Risk: the chance that the result differs from what you hoped for, including losing money."], ["p", "Volatility: how sharply the value moves up and down. High volatility makes short time frames harder."], ["p", "Inflation: the general rise in prices. If prices rise 6% and your money earns 4%, it buys less than before."], ["p", "Real return: roughly, the return after taking away inflation."],
    ["h", "Mutual fund words"],
    ["p", "NAV: net asset value, the price of one unit of a fund. A low NAV does not mean a fund is cheap."], ["p", "Expense ratio: the yearly cost of running a fund, taken from its value. Small differences add up over many years."], ["p", "Exit load: a fee charged if you sell within a set period."], ["p", "SIP: systematic investment plan, a fixed amount invested at regular intervals."], ["p", "Index fund: a fund that aims to copy a market index instead of choosing shares itself."], ["p", "Diversification: spreading money so that one bad result does not decide everything."], ["p", "Asset allocation: how your money is divided between types such as shares, debt, gold and cash."],
    ["h", "Compounding"],
    ["p", "Earning returns on past returns as well as on your own money. It needs time, and it works in reverse on unpaid debt."],
    ["h", "Ask before you invest"],
    ["box", "When will I need this money?"], ["box", "What is the most this could fall in a bad year, and could I leave it alone?"], ["box", "What will I pay in total each year?"], ["box", "Is there a lock-in or an exit fee?"], ["box", "How will the gains be taxed?"], ["box", "Is the seller registered, and are they paid for recommending this?"], ["box", "Do I already have an emergency fund?"],
  ]);

const reviewGuide = () =>
  pdf("Monthly Money Review", "Twenty minutes, same day every month", [
    ["h", "Before you start"],
    ["p", "Choose a fixed day, a few days after your salary arrives. Open your bank app, card statement and the Net Worth Tracker."],
    ["h", "Update (10 minutes)"],
    ["box", "Enter this month's asset values and loan balances"], ["box", "Compare planned and actual spending"], ["box", "Check that every automatic payment and SIP went through"], ["box", "Look through the card statement for charges you do not recognise"], ["box", "Pay the full card bill, or note the date you will"],
    ["h", "Think (7 minutes)"],
    ["p", "Write one sentence for each:"],
    ["li", "Did net worth go up or down, and what was the main reason?"], ["li", "Which purchase was worth it? Which was not?"], ["li", "Which subscription did I not use?"], ["li", "Is anything large coming in the next 60 days?"], ["li", "What is the one change for next month?"],
    ["h", "Act (3 minutes)"],
    ["box", "Cancel, move or schedule one thing before you close the app"],
    ["h", "Once a year"],
    ["box", "Check nominees on bank accounts, insurance and investments"], ["box", "Review health and term insurance cover"], ["box", "Gather tax documents and proofs in one folder"], ["box", "Download your credit report and look for errors"], ["box", "Increase automatic savings if your income rose"], ["box", "Tell one trusted person where the important papers are"],
  ]);

const TYPES: Record<string, string> = { xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", pdf: "application/pdf", csv: "text/csv" };

async function main() {
  mkdirSync(OUT, { recursive: true });
  const excel = async (book: ExcelJS.Workbook) => Buffer.from(await book.xlsx.writeBuffer());
  const files: Record<string, Buffer> = {
    "monthly-budget-planner.xlsx": await excel(budget()),
    "daily-expense-log.csv": Buffer.from("\uFEFF" + CSV),
    "emergency-fund-guide.pdf": await emergencyGuide(),
    "sip-year-by-year-planner.xlsx": await excel(sipPlanner()),
    "investing-terms-explained.pdf": await termsGuide(),
    "retirement-gap-worksheet.xlsx": await excel(retirement()),
    "net-worth-tracker.xlsx": await excel(netWorthTracker()),
    "loan-payoff-comparison.xlsx": await excel(loans()),
    "monthly-money-review.pdf": await reviewGuide(),
  };
  for (const [name, data] of Object.entries(files)) writeFileSync(`${OUT}/${name}`, data);
  console.log(`Wrote ${Object.keys(files).length} files to ./${OUT}`);
  if (process.argv.includes("--local")) return;

  const { projectHost, supabase } = await import("./client");
  for (const name of Object.keys(files)) {
    const path = `seed/${name}`;
    const data = readFileSync(`${OUT}/${name}`);
    const upload = await supabase.storage.from("toolkit-resources").upload(path, data, { upsert: true, contentType: TYPES[name.split(".").pop()!] });
    if (upload.error) throw new Error(`${name}: ${upload.error.message}`);
    const row = await supabase.from("resources").update({ file_size: data.length }).eq("file_path", path).select("id");
    if (row.error) throw new Error(`${name}: ${row.error.message}`);
    if (!row.data.length) console.warn(`${name} was uploaded, but no resource row uses it. Did you load supabase/seed.sql?`);
  }
  console.log(`Uploaded to ${projectHost}`);
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exit(1);
});
