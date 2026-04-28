/**
 * Groq API client — isolated in lib/groq/
 * Retry, timeout, chatCompletion with system prompt injection
 */

import Groq from "groq-sdk";

const DEFAULT_MODEL = "llama-3.3-70b-versatile";
const DEFAULT_TIMEOUT_MS = 30_000;
const DEFAULT_MAX_RETRIES = 2;
const RETRY_DELAY_MS = 1000;

export interface ChatCompletionOptions {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
  maxRetries?: number;
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export async function chatCompletion(
  messages: ChatMessage[],
  options: ChatCompletionOptions = {}
): Promise<string> {
  const {
    model = DEFAULT_MODEL,
    temperature = 0.3,
    maxTokens = 1024,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    maxRetries = DEFAULT_MAX_RETRIES,
  } = options;

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error("GROQ_API_KEY is not set");
  }

  const client = new Groq({ apiKey });

  const doCompletion = async (): Promise<string> => {
    const completion = await client.chat.completions.create({
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
      model,
      temperature,
      max_completion_tokens: maxTokens,
    });
    return completion.choices[0]?.message?.content ?? "";
  };

  const withTimeout = <T>(promise: Promise<T>, ms: number): Promise<T> => {
    return new Promise((resolve, reject) => {
      const id = setTimeout(() => reject(new Error("Request timeout")), ms);
      promise.then(
        (v) => {
          clearTimeout(id);
          resolve(v);
        },
        (e) => {
          clearTimeout(id);
          reject(e);
        }
      );
    });
  };

  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await withTimeout(doCompletion(), timeoutMs);
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));

      const isRetryable =
        lastError.message === "Request timeout" ||
        (lastError as { status?: number }).status === 408 ||
        (lastError as { status?: number }).status === 429 ||
        (lastError as { status?: number }).status === 503;

      if (!isRetryable || attempt === maxRetries) {
        throw lastError;
      }

      await new Promise((r) => setTimeout(r, RETRY_DELAY_MS * (attempt + 1)));
    }
  }

  throw lastError ?? new Error("Chat completion failed");
}
