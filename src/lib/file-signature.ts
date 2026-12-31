const startsWith = (bytes: Uint8Array, signature: number[]) => signature.every((b, i) => bytes[i] === b);

/** Checks the first bytes of a file, so a renamed program cannot be published as a spreadsheet. */
export function matchesFileType(bytes: Uint8Array, type: string): boolean {
  const zip = startsWith(bytes, [0x50, 0x4b, 0x03, 0x04]);
  const contains = (text: string) => new TextDecoder("latin1").decode(bytes).includes(text);
  switch (type) {
    case "pdf":
      return startsWith(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d]);
    case "xls":
      return startsWith(bytes, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
    case "xlsx":
      return zip && contains("xl/workbook");
    case "docx":
      return zip && contains("word/document");
    case "zip":
      return zip;
    case "csv":
      try {
        const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
        return !text.includes("\0") && !/^\s*<(!doctype|html|script|svg)/i.test(text);
      } catch {
        return false;
      }
    default:
      return false;
  }
}
