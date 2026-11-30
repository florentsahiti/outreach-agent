import OpenAI from "openai";

// One shared OpenAI client. Server-side only: it reads OPENAI_API_KEY from the environment,
// and this file is only imported by server code (search pipeline, server actions, scripts).
export const openai = new OpenAI();

// Model names come from env vars so they can be swapped without a code change.
export function getModel(envVar: "CLASSIFY_MODEL" | "DRAFT_MODEL"): string {
  const model = process.env[envVar];
  if (!model) throw new Error(`${envVar} is not set in .env`);
  return model;
}
