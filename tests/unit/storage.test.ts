import { mkdtempSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createDownloadLink, isDownloadLinkValid, readStored, removeStored, saveUpload, storageRoot, storedSize } from "@/lib/storage";
import { addRange, totalSeconds } from "@/lib/watch-ranges";

const secret = "s".repeat(32);

it("makes download links that fit one file, one person and one minute", () => {
  const now = Date.now();
  const link = new URL(createDownloadLink("file", "asha", secret, now), "http://x");
  const parts = { resourceId: "file", userId: "asha", expires: link.searchParams.get("expires"), token: link.searchParams.get("token") };
  expect(isDownloadLinkValid(parts, secret, now)).toBe(true);
  expect(isDownloadLinkValid(parts, secret, now + 61_000)).toBe(false);
  for (const change of [{ resourceId: "other" }, { userId: "bob" }, { expires: "99999999999" }, { token: "x" }, { token: null }, { expires: null }]) expect(isDownloadLinkValid({ ...parts, ...change }, secret, now)).toBe(false);
  expect(isDownloadLinkValid(parts, "t".repeat(32), now)).toBe(false);
});

describe("storage folder", () => {
  const app = "/home/u1/domains/example.com/hbuilds/versions/42/nodejs";
  it("stays outside the folders that a Hostinger deployment replaces", () => {
    expect(storageRoot({ NODE_ENV: "production" }, app)).toBe("/home/u1/domains/example.com/lifeverage-files");
    expect(storageRoot({ NODE_ENV: "production", STORAGE_DIR: "/home/u1/files" }, app)).toBe("/home/u1/files");
    for (const STORAGE_DIR of ["files", "/home/u1/domains/example.com/public_html/files", "/home/u1/x/../domains/example.com/hbuilds"]) expect(() => storageRoot({ STORAGE_DIR }, app)).toThrow();
    expect(() => storageRoot({ NODE_ENV: "production" }, "/srv/app")).toThrow();
  });
  it("stores, measures and removes files, and refuses other paths", async () => {
    process.env.STORAGE_DIR = mkdtempSync(path.join(tmpdir(), "lv-"));
    const file = await saveUpload(new Blob(["a,b"]).stream(), "csv");
    expect(new TextDecoder().decode((await readStored(file))!)).toBe("a,b");
    expect(await storedSize(file)).toBe(3);
    await expect(saveUpload(new Blob([]).stream(), "csv")).rejects.toMatchObject({ status: 400 });
    await expect(saveUpload(new Blob([new Uint8Array(26 * 1024 * 1024)]).stream(), "csv")).rejects.toMatchObject({ status: 413 });
    await removeStored([file, "seed/daily-expense-log.csv"]);
    expect(await readStored(file)).toBeNull();
    expect(readdirSync(path.join(process.env.STORAGE_DIR, "uploads"))).toEqual([]); // no half-written files either
    expect(await storedSize("seed/daily-expense-log.csv")).toBeGreaterThan(0);
    for (const bad of ["../.env.local", "uploads/../../x.csv", "seed/../package.json", "/etc/passwd"]) expect(() => readStored(bad)).toThrow();
  });
});

it("counts every part of a video once", () => {
  let r = addRange([], 0, 10);
  r = addRange(r, 5, 15);
  r = addRange(r, 15, 20);
  r = addRange(r, 40, 50.5);
  expect(r).toEqual([[0, 20], [40, 50.5]]);
  expect(totalSeconds(r)).toBe(30.5);
  expect(addRange(r, 0, 60)).toEqual([[0, 60]]);
});
