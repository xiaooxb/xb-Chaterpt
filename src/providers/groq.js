import { makeOpenAICompat } from "./openaiCompat.js";
export const run = makeOpenAICompat("https://api.groq.com/openai/v1/chat/completions");
