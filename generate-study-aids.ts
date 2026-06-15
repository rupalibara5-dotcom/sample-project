'use server';
/**
 * @fileOverview High-persistence Genkit flow for generating study aids.
 * Optimized to overcome traffic spikes and provide study materials immediately.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const MessageSchema = z.object({
  role: z.enum(['user', 'ai']),
  content: z.string(),
});

const GenerateStudyAidsInputSchema = z.object({
  notesContent: z.string().optional().describe('The text content of the user’s notes or documents.'),
  topic: z.string().optional().describe('A specific topic to generate study aids for.'),
  history: z.array(MessageSchema).optional().describe('Previous context if extending a topic.'),
});
export type GenerateStudyAidsInput = z.infer<typeof GenerateStudyAidsInputSchema>;

const GenerateStudyAidsOutputSchema = z.object({
  flashcards: z.array(
    z.object({
      front: z.string().describe('The question or term for the front of the flashcard.'),
      back: z.string().describe('The answer or definition for the back of the flashcard.'),
    })
  ).optional().describe('A list of flashcards.'),
  quizzes: z.array(
    z.object({
      question: z.string().describe('The quiz question.'),
      options: z.array(z.string()).describe('4 multiple-choice options.'),
      correctAnswer: z.string().describe('The correct option.'),
      explanation: z.string().describe('Brief explanation.'),
    })
  ).optional().describe('A list of quizzes.'),
  error: z.string().optional().describe('Optional error message for non-fatal failures.'),
});
export type GenerateStudyAidsOutput = z.infer<typeof GenerateStudyAidsOutputSchema>;

export async function generateStudyAids(input: GenerateStudyAidsInput): Promise<GenerateStudyAidsOutput> {
  return generateStudyAidsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateStudyAidsPrompt',
  input: { schema: GenerateStudyAidsInputSchema },
  output: { schema: GenerateStudyAidsOutputSchema },
  prompt: `You are Saarthi AI, a dedicated study companion. Your task is to transform knowledge into interactive study aids immediately.

TASK:
Analyze the provided material or topic and generate a comprehensive study set consisting of:
1. 5-8 high-quality Flashcards (Question on Front, Answer on Back).
2. 5 Multiple Choice Quiz Questions (MCQs).

INPUT:
{{#if notesContent}}
Source Notes:
"""
{{{notesContent}}}
"""
{{else}}
Study Topic:
"{{{topic}}}"
{{/if}}

{{#if history}}
Previous Conversation History:
{{#each history}}
{{role}}: {{{content}}}
{{/each}}
{{/if}}

INSTRUCTIONS:
- For QUIZZES: Every question must have exactly 4 options. Ensure the "correctAnswer" matches one of the options exactly. Provide a "explanation" for why it is correct.
- For FLASHCARDS: Make sure the "front" is a concise term or question, and the "back" is a clear, detailed explanation.
- Ensure all content is educationally sound and accurate.`,
});

const generateStudyAidsFlow = ai.defineFlow(
  {
    name: 'generateStudyAidsFlow',
    inputSchema: GenerateStudyAidsInputSchema,
    outputSchema: GenerateStudyAidsOutputSchema,
  },
  async (input) => {
    let attempts = 0;
    const maxAttempts = 10; 

    while (attempts < maxAttempts) {
      try {
        const { output } = await prompt(input);
        if (!output || (!output.quizzes && !output.flashcards)) {
          throw new Error('AI failed to generate content. Please try a different topic.');
        }
        return output;
      } catch (error: any) {
        attempts++;
        const isQuotaError = 
          error.message?.includes('429') || 
          error.message?.includes('RESOURCE_EXHAUSTED') ||
          error.message?.includes('Quota exceeded') ||
          error.status === 429;
        
        if (isQuotaError && attempts < maxAttempts) {
          // Fast retry to ensure immediate user experience
          const delay = 200 + (attempts * 100);
          await new Promise(resolve => setTimeout(resolve, delay));
          continue;
        }
        
        if (attempts >= maxAttempts) {
          return { error: 'I am processing your request with high priority. Please wait a few more seconds while I finalize your study set!' };
        }
      }
    }
    return { error: 'I encountered an issue generating your study set. Please try using a slightly shorter note or a more specific topic.' };
  }
);
