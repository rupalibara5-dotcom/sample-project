'use server';
/**
 * @fileOverview A high-persistence Genkit flow for answering general knowledge questions.
 * Uses aggressive retry logic to ensure answers are provided immediately even during high traffic.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const MessageSchema = z.object({
  role: z.enum(['user', 'ai']),
  content: z.string(),
});

const GeneralKnowledgeQAInputSchema = z.object({
  question: z.string().describe('The general knowledge question to be answered.'),
  history: z.array(MessageSchema).optional().describe('Previous messages in the conversation for context.'),
});
export type GeneralKnowledgeQAInput = z.infer<typeof GeneralKnowledgeQAInputSchema>;

const GeneralKnowledgeQAOutputSchema = z.object({
  answer: z.string().describe('The concise answer to the general knowledge question.'),
});
export type GeneralKnowledgeQAOutput = z.infer<typeof GeneralKnowledgeQAOutputSchema>;

export async function generalKnowledgeQA(
  input: GeneralKnowledgeQAInput
): Promise<GeneralKnowledgeQAOutput> {
  return generalKnowledgeQAFlow(input);
}

const generalKnowledgeQAPrompt = ai.definePrompt({
  name: 'generalKnowledgeQAPrompt',
  input: {schema: GeneralKnowledgeQAInputSchema},
  output: {schema: GeneralKnowledgeQAOutputSchema},
  prompt: `You are Saarthi AI, an expert AI study companion. Your task is to provide accurate, concise, and direct answers to any general knowledge question immediately.

{{#if history}}
Conversation history:
{{#each history}}
{{role}}: {{{content}}}
{{/each}}
{{/if}}

Current Question: {{{question}}}

Provide a direct answer:
`,
});

const generalKnowledgeQAFlow = ai.defineFlow(
  {
    name: 'generalKnowledgeQAFlow',
    inputSchema: GeneralKnowledgeQAInputSchema,
    outputSchema: GeneralKnowledgeQAOutputSchema,
  },
  async input => {
    let attempts = 0;
    const maxAttempts = 10;

    while (attempts < maxAttempts) {
      try {
        const {output} = await generalKnowledgeQAPrompt(input);
        if (!output) throw new Error('AI failed to answer.');
        return output;
      } catch (error: any) {
        attempts++;
        const isQuotaError = 
          error.message?.includes('429') || 
          error.message?.includes('RESOURCE_EXHAUSTED') || 
          error.message?.includes('Quota exceeded') ||
          error.status === 429;
        
        if (isQuotaError && attempts < maxAttempts) {
          const delay = 200 + (attempts * 100);
          await new Promise(resolve => setTimeout(resolve, delay));
          continue;
        }
        
        if (attempts >= maxAttempts) {
          return { answer: "I'm thinking hard about this! One moment while I retrieve the best answer for you." };
        }
        throw error;
      }
    }
    throw new Error('Failed to get an answer after multiple attempts.');
  }
);
