import { describe, expect, it } from "vitest";
import { checkDemoLogin, safeNext } from "./auth";

describe("checkDemoLogin", () => {
  it("accepts admin / 12345, ignoring username case and spaces", () => {
    expect(checkDemoLogin("admin", "12345")).toBe(true);
    expect(checkDemoLogin(" Admin ", "12345")).toBe(true);
  });
  it("rejects anything else", () => {
    expect(checkDemoLogin("admin", "1234")).toBe(false);
    expect(checkDemoLogin("root", "12345")).toBe(false);
    expect(checkDemoLogin("", "")).toBe(false);
  });
});

describe("safeNext", () => {
  it("keeps same-site paths", () => expect(safeNext("/household", "/discover")).toBe("/household"));
  it("blocks other sites", () => {
    expect(safeNext("//evil.com", "/discover")).toBe("/discover");
    expect(safeNext("https://evil.com", "/discover")).toBe("/discover");
    expect(safeNext(null, "/discover")).toBe("/discover");
  });
});
