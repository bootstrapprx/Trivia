import { describe, expect, it } from "vitest";
import {
  requireOpenAIKey,
  resolveOpenAIEndpoint,
  tokenLimitField,
} from "./llm";

describe("OpenAI tutor configuration", () => {
  it("uses the official OpenAI base URL by default", () => {
    expect(resolveOpenAIEndpoint("https://api.openai.com/v1")).toBe(
      "https://api.openai.com/v1/chat/completions"
    );
  });

  it("normalizes a custom compatible base URL and avoids a duplicate path", () => {
    expect(resolveOpenAIEndpoint("https://llm.example/v1///")).toBe(
      "https://llm.example/v1/chat/completions"
    );
    expect(
      resolveOpenAIEndpoint("https://llm.example/v1/chat/completions/")
    ).toBe("https://llm.example/v1/chat/completions");
  });

  it("fails clearly when no API key is configured", () => {
    expect(() => requireOpenAIKey("")).toThrow(
      "OPENAI_API_KEY is required to use the tutor."
    );
  });

  it("uses the current completion token field for GPT-5 models", () => {
    expect(tokenLimitField("gpt-5-mini")).toBe("max_completion_tokens");
    expect(tokenLimitField("gpt-4o-mini")).toBe("max_tokens");
  });
});
