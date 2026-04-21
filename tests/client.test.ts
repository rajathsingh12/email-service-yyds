import { describe, expect, it } from "vitest";
import { YydsMailClient } from "../src/index";

describe("YydsMailClient", () => {
  it("exports the main client class", () => {
    expect(YydsMailClient).toBeTypeOf("function");
  });
});
