import { describe, expect, it } from "vitest";
import parity from "./parity.json";
import { redact, restore, type Mode } from "./shield";

describe("gives the same answers as the Python version", () => {
  it.each(parity)("$text", (expected) => {
    const found = redact(expected.text).entities.map(({ value: _value, ...rest }) => rest);
    expect(found).toEqual(expected.entities);
    for (const mode of ["token", "mask", "last4"] as Mode[])
      expect(redact(expected.text, mode).text).toBe(expected[mode as "token" | "mask" | "last4"]);
  });
});

describe("restore", () => {
  it("puts the real value back", () => {
    expect(restore("Noted <IN_PAN_1>", { "<IN_PAN_1>": "ABCPE1234F" })).toBe("Noted ABCPE1234F");
  });
  it("replaces a token every time it appears", () => {
    expect(restore("<IN_PAN_1> and <IN_PAN_1>", { "<IN_PAN_1>": "ABCPE1234F" })).toBe("ABCPE1234F and ABCPE1234F");
  });
  it("handles several tokens", () => {
    const mapping = { "<IN_PAN_1>": "ABCPE1234F", "<IN_UPI_1>": "rahul.test@okaxis" };
    expect(restore("<IN_UPI_1>, <IN_PAN_1>", mapping)).toBe("rahul.test@okaxis, ABCPE1234F");
  });
});
