import { makeOpenAICompat } from "./openaiCompat.js";
export const run = makeOpenAICompat("https://openrouter.ai/api/v1/chat/completions");
