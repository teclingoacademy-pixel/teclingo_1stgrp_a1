/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * groqClient.ts
 * Cliente Groq para generación de contenido académico complejo.
 * Usa el modelo openai/gpt-oss-120b (muy rápido, JSON confiable).
 */
import Groq from 'groq-sdk';

export type GroqMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

const GROQ_API_KEY = process.env.GROQ_API_KEY || '';
const GROQ_MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';

const groq = new Groq({ apiKey: GROQ_API_KEY });

export interface CallGroqOptions {
  json?: boolean;
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
}

export async function callGroq(
  messages: GroqMessage[],
  opts: CallGroqOptions = {}
): Promise<string> {
  if (!GROQ_API_KEY) {
    throw new Error('GROQ_API_KEY no configurada en .env');
  }

  const completion = await groq.chat.completions.create({
    model: GROQ_MODEL,
    messages: messages as any,
    temperature: opts.temperature ?? 0.3,
    max_tokens: opts.maxTokens ?? 4000,
    ...(opts.json ? { response_format: { type: 'json_object' } } : {}),
  });

  const content = completion.choices[0]?.message?.content || '';
  if (!content) throw new Error('Groq devolvio una respuesta vacia');
  return String(content).trim();
}
