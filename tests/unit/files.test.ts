import { expect, it } from "vitest";
import { matchesFileType } from "@/lib/file-signature";
import { parseIsoDuration } from "@/lib/youtube/duration";

const bytes = (s: string) => new TextEncoder().encode(s);

it("rejects files whose content does not match the extension", () => {
  expect(matchesFileType(bytes("%PDF-1.7 ..."), "pdf")).toBe(true);
  expect(matchesFileType(bytes("MZ program"), "pdf")).toBe(false);
  expect(matchesFileType(bytes("PK\x03\x04 xl/workbook.xml"), "xlsx")).toBe(true);
  expect(matchesFileType(bytes("PK\x03\x04 word/document.xml"), "xlsx")).toBe(false);
  expect(matchesFileType(bytes("Date,Amount\n2027-01-01,₹50"), "csv")).toBe(true);
  expect(matchesFileType(bytes("<html><script>alert(1)</script>"), "csv")).toBe(false);
  expect(matchesFileType(new Uint8Array([0xff, 0xfe, 0]), "csv")).toBe(false);
  expect(matchesFileType(bytes("anything"), "exe")).toBe(false);
});
it("reads YouTube durations", () => {
  expect(parseIsoDuration("PT22M24S")).toBe(1344);
  expect(parseIsoDuration("PT1H2M10S")).toBe(3730);
  expect(parseIsoDuration("P0D")).toBeNull();
  expect(parseIsoDuration("soon")).toBeNull();
});
