import { env } from "../../config/env";

export class GroqProviderError extends Error {
  public readonly code: "MISSING_KEY" | "RATE_LIMIT" | "TIMEOUT" | "UNAVAILABLE" | "INVALID_JSON";

  constructor(
    message: string,
    code: "MISSING_KEY" | "RATE_LIMIT" | "TIMEOUT" | "UNAVAILABLE" | "INVALID_JSON"
  ) {
    super(message);
    this.name = "GroqProviderError";
    this.code = code;
  }
}

const GROQ_CHAT_COMPLETIONS_URL =
  "https://api.groq.com/openai/v1/chat/completions";

const extractJsonObject = (raw: string): unknown => {
  const trimmed = raw.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;

  try {
    return JSON.parse(candidate);
  } catch {
    const firstBrace = candidate.indexOf("{");
    const lastBrace = candidate.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      const sliced = candidate.slice(firstBrace, lastBrace + 1);
      try {
        return JSON.parse(sliced);
      } catch {
        throw new GroqProviderError(
          "Groq returned malformed JSON payload",
          "INVALID_JSON"
        );
      }
    }
    throw new GroqProviderError(
      "Groq response did not contain valid JSON",
      "INVALID_JSON"
    );
  }
};

export interface GroqTokenUsage {
  inputTokens: number | null;
  outputTokens: number | null;
  totalTokens: number | null;
}

export const callGroqJson = async <T>(params: {
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
}): Promise<{ data: T; model: string; usage: GroqTokenUsage }> => {
  if (!env.groqApiKey) {
    throw new GroqProviderError(
      "GROQ_API_KEY is not configured in environment variables",
      "MISSING_KEY"
    );
  }

  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => {
    controller.abort();
  }, env.aiRequestTimeoutMs);

  try {
    const response = await fetch(GROQ_CHAT_COMPLETIONS_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.groqApiKey}`
      },
      body: JSON.stringify({
        model: env.groqModel,
        temperature: params.temperature ?? 0.6,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: params.systemPrompt },
          { role: "user", content: params.userPrompt }
        ]
      }),
      signal: controller.signal
    });

    if (response.status === 429) {
      throw new GroqProviderError(
        "Groq API rate limit reached (HTTP 429)",
        "RATE_LIMIT"
      );
    }

    if (!response.ok) {
      throw new GroqProviderError(
        `Groq API request failed with status ${response.status}`,
        "UNAVAILABLE"
      );
    }

    const payload = (await response.json()) as {
      model?: string;
      choices?: Array<{ message?: { content?: string } }>;
      usage?: {
        prompt_tokens?: number;
        completion_tokens?: number;
        total_tokens?: number;
      };
    };

    const rawContent = payload.choices?.[0]?.message?.content;
    if (!rawContent || typeof rawContent !== "string") {
      throw new GroqProviderError(
        "Groq API returned an empty completion",
        "INVALID_JSON"
      );
    }

    const usage: GroqTokenUsage = {
      inputTokens:
        typeof payload.usage?.prompt_tokens === "number"
          ? payload.usage.prompt_tokens
          : null,
      outputTokens:
        typeof payload.usage?.completion_tokens === "number"
          ? payload.usage.completion_tokens
          : null,
      totalTokens:
        typeof payload.usage?.total_tokens === "number"
          ? payload.usage.total_tokens
          : null
    };

    const parsed = extractJsonObject(rawContent) as T;
    return {
      data: parsed,
      model: payload.model || env.groqModel,
      usage
    };
  } catch (error) {
    if (error instanceof GroqProviderError) {
      throw error;
    }
    if (error instanceof Error && error.name === "AbortError") {
      throw new GroqProviderError(
        `Groq API request timed out after ${env.aiRequestTimeoutMs}ms`,
        "TIMEOUT"
      );
    }
    throw new GroqProviderError(
      error instanceof Error ? error.message : "Groq provider unreachable",
      "UNAVAILABLE"
    );
  } finally {
    clearTimeout(timeoutHandle);
  }
};
