import { describe, expect, it } from "vitest";

import { firstName, withSignOff } from "@/lib/leads/sign-off";

describe("withSignOff", () => {
  it("adds the reviewer's first name on its own line", () => {
    expect(withSignOff("Congrats on the new house!", "Ana Lopez")).toBe(
      "Congrats on the new house!\n\n— Ana",
    );
  });

  it("doesn't sign twice or sign an empty draft", () => {
    expect(withSignOff("Congrats!\n\n— Ana", "Ana Lopez")).toBe("Congrats!\n\n— Ana");
    expect(withSignOff("", "Ana")).toBe("");
    expect(withSignOff("Congrats!", "   ")).toBe("Congrats!");
  });

  it("takes the first word of the name", () => {
    expect(firstName("  Florent   Sahiti ")).toBe("Florent");
  });
});
