import { expect, test } from "vitest";
import { assign, fillIn, tokensIn, type Values } from "../src/vault";

const pan = (value: string) => ({ type: "IN_PAN", key: value.toUpperCase(), value });

test("the same value keeps its token, and a new value gets a new one", () => {
  const values: Values = {};
  const counters = {};
  expect(assign([pan("ABCPE1234F"), pan("abcpe1234f")], values, counters)).toEqual(["[IN_PAN_1]", "[IN_PAN_1]"]);
  expect(assign([pan("ABCPE1234F"), pan("XYZPE9876K")], values, counters)).toEqual(["[IN_PAN_1]", "[IN_PAN_2]"]);
});

test("after the values are forgotten, an old token is never used again", () => {
  const counters = {};
  assign([pan("ABCPE1234F")], {}, counters);
  expect(assign([pan("XYZPE9876K")], {}, counters)).toEqual(["[IN_PAN_2]"]);
});

const valueOf = (t: string) => ({ "[IN_PAN_1]": "ABCPE1234F", "[IN_PAN_12]": "XYZPE9876K" })[t];

test.each([
  ["pan [IN_PAN_1] hai", "pan ABCPE1234F hai"],
  ["pan IN_PAN_1 hai", "pan ABCPE1234F hai"], // the AI dropped the brackets
  ["[IN_PAN_12], [IN_PAN_1]", "XYZPE9876K, ABCPE1234F"],
  ["<IN_PAN_1", "<IN_PAN_1"], // still being written: could become 12
  ["IN_PAN_1", "IN_PAN_1"],
  ["[IN_PAN_7]", "[IN_PAN_7]"], // not ours
  ["MY_IN_PAN_1 x", "MY_IN_PAN_1 x"],
  ["[IN_PAN_1", "[IN_PAN_1"], // still being written
  ["pan \\<IN_PAN_1> aur \\[IN\\_PAN\\_12\\] x", "pan ABCPE1234F aur XYZPE9876K x"], // a copied message
  ["pan <IN_PAN_1> hai", "pan ABCPE1234F hai"], // the AI changed the brackets
  ["PAN: <escape><IN_PAN_1></escape>, ok", "PAN: ABCPE1234F, ok"], // seen on the real ChatGPT
  ["PAN: <escape>[IN_PAN_12]</escape>", "PAN: XYZPE9876K"],
])("fillIn %s", (text, expected) => {
  const result = fillIn(text, valueOf);
  expect(result.text).toBe(expected);
  for (const [a, b] of result.spans) expect(["ABCPE1234F", "XYZPE9876K"]).toContain(expected.slice(a, b));
});

test.each([
  ["IN_PAN_1", "ABCPE1234F"],
  ["pan: IN_PAN_12", "pan: XYZPE9876K"],
  ["IN_PAN_123", "IN_PAN_123"],
])("fillIn, finished text %s", (text, expected) => expect(fillIn(text, valueOf, true).text).toBe(expected));

test("tokensIn", () => expect(tokensIn("[IN_PAN_1] IN_BANK_ACCOUNT_2 x <IN_UPI_3")).toEqual(["[IN_PAN_1]", "[IN_BANK_ACCOUNT_2]"]));
