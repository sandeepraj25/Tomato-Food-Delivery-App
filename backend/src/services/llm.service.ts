import { env } from '../config/env';
import { logger } from '../config/logger';

export interface LlmCompletionInput {
  systemPrompt: string;
  userPrompt: string;
}

export interface LlmProvider {
  generateAnswer(input: LlmCompletionInput): Promise<string | null>;
}

/**
 * Configurable OpenAI-compatible LLM provider.
 * Returns null when LLM_API_KEY is unset or the provider is unavailable so callers
 * can safely fall back to deterministic grounded responses.
 */
export class ConfigurableLlmProvider implements LlmProvider {
  async generateAnswer(input: LlmCompletionInput): Promise<string | null> {
    if (!env.LLM_API_KEY) {
      return null;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);

    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${env.LLM_API_KEY}`,
        },
        body: JSON.stringify({
          model: env.LLM_MODEL,
          temperature: 0.2,
          max_tokens: 250,
          messages: [
            { role: 'system', content: input.systemPrompt },
            { role: 'user', content: input.userPrompt },
          ],
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        logger.warn({ status: response.status }, 'LLM provider returned non-OK status');
        return null;
      }

      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      return data.choices?.[0]?.message?.content?.trim() || null;
    } catch (err) {
      logger.warn({ err: (err as Error).message }, 'LLM provider unavailable, using fallback');
      return null;
    } finally {
      clearTimeout(timeout);
    }
  }
}

export const llmProvider: LlmProvider = new ConfigurableLlmProvider();
