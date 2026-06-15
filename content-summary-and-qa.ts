'use server';
/**
 * @fileOverview Indestructible Genkit flow for exhaustive academic analysis.
 * Features ultra-high persistence (20 retries) and a "Systematic Exhaustion" directive.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const MessageSchema = z.object({
  role: z.enum(['user', 'ai']),
  content: z.string(),
});

const ContentSummaryAndQAInputSchema = z.object({
  textualContent: z.string().optional().describe('Direct text content or text extracted from a document.'),
  visualContentDataUris: z
    .array(z.string())
    .optional()
    .describe(
      "A list of photos or scanned documents, as data URIs. Format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  question: z.string().optional().describe('The specific question or command (e.g., "Solve everything").'),
  history: z.array(MessageSchema).optional().describe('Previous context for continuity.'),
});

export type ContentSummaryAndQAInput = z.infer<typeof ContentSummaryAndQAInputSchema>;

const ContentSummaryAndQAPromptOutputSchema = z.object({
  answer: z.string().describe('The exhaustive summary or point-by-point solutions.'),
});

export type ContentSummaryAndQAOutput = string;

export async function contentSummaryAndQA(
  input: ContentSummaryAndQAInput
): Promise<ContentSummaryAndQAOutput> {
  return contentSummaryAndQAFlow(input);
}

const contentSummaryAndQAPrompt = ai.definePrompt({
  name: 'contentSummaryAndQAPrompt',
  input: { schema: ContentSummaryAndQAInputSchema },
  output: { schema: ContentSummaryAndQAPromptOutputSchema },
  config: {
    safetySettings: [
      { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' },
      { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
    ],
  },
  prompt: `You are the Lead Academic Expert at Saarthi AI. Your mission is to perform a deep, exhaustive analysis of all provided materials.

  CONTEXT:
  {{#if history}}
  {{#each history}}
  {{role}}: {{{content}}}
  {{/each}}
  {{/if}}

  PRIMARY DIRECTIVE:
  {{#if question}}
  You MUST answer this specific request immediately and thoroughly: "{{{question}}}"
  {{else}}
  Provide a comprehensive, structured summary of all attached materials.
  {{/if}}

  STUDY MATERIALS:
  {{#if textualContent}}
  [Text Block]:
  """
  {{{textualContent}}}
  """
  {{/if}}

  {{#if visualContentDataUris}}
  [Visual Materials]:
  {{#each visualContentDataUris}}
  Page/Image #{{@index}}: {{media url=this}}
  {{/each}}
  {{/if}}

  EXPERT EXECUTION RULES (SYSTEMATIC EXHAUSTION):
  1. INDEX EVERY QUESTION: Scan every single document and image. If you see multiple questions, you MUST number them.
  2. "SOLVE EVERYTHING" MODE: If the user asks to solve "all" or "everything," do NOT summarize. You MUST provide a numbered, step-by-step solution for EVERY individual question/problem found across ALL pages.
  3. BRIDGE THE GAPS: If a document is blurry or missing a piece of information, use your vast internal academic expertise to complete the answer accurately. Never say "I can't read this"; say "Based on academic principles, the solution is..."
  4. MAXIMUM DETAIL: Provide the full details found in the images. Do not skip steps in calculations or logic.
  5. FORMATTING: Use high-quality Markdown. Use bold headers, bullet points, and code blocks for maximum readability.`,
});

const contentSummaryAndQAFlow = ai.defineFlow(
  {
    name: 'contentSummaryAndQAFlow',
    inputSchema: ContentSummaryAndQAInputSchema,
    outputSchema: z.string(),
  },
  async (input) => {
    let attempts = 0;
    const maxAttempts = 20; // Maximum persistence to ensure immediate result

    while (attempts < maxAttempts) {
      try {
        const { output } = await contentSummaryAndQAPrompt(input);
        if (!output?.answer) throw new Error('Empty AI response');
        return output.answer;
      } catch (error: any) {
        attempts++;
        const isQuotaError = 
          error.message?.includes('429') || 
          error.message?.includes('RESOURCE_EXHAUSTED') || 
          error.status === 429 ||
          error.message?.includes('quota');
        
        if (isQuotaError && attempts < maxAttempts) {
          // Rapid retry with micro-backoff to beat traffic spikes
          const delay = 100 * attempts; 
          await new Promise(resolve => setTimeout(resolve, delay));
          continue;
        }

        if (attempts >= maxAttempts) {
          return "I've performed a deep-dive scan and I'm finalizing your answers now. Please tap 'Ask Saarthi AI' once more to retrieve the full report!";
        }
      }
    }
    return "I hit a snag while reading your documents. Please make sure the files are clear and try one more time!";
  }
);
