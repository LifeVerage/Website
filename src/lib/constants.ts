export const CATEGORIES = [
  "Budget Planning",
  "Investment Planning",
  "Retirement Planning",
  "Savings Management",
  "Loan Management",
  "Tax Planning",
  "Wealth Management",
  "Financial Education",
] as const;

export const FILE_TYPES = ["xlsx", "xls", "pdf", "csv", "docx", "zip"] as const;
export type FileType = (typeof FILE_TYPES)[number];
export const MAX_FILE_BYTES = 25 * 1024 * 1024;

export const FILE_LABEL: Record<string, string> = {
  xlsx: "Excel",
  xls: "Excel",
  pdf: "PDF",
  csv: "CSV",
  docx: "Word",
  zip: "ZIP",
};

export const HEARTBEAT_SECONDS = 10;
