'use server';
/**
 * @fileOverview This file defines a Genkit flow for the Voice Assistant.
 * It takes a text question, generates an AI answer, and converts that answer into speech audio (WAV format).
 * Includes robust retry logic and conversation history support.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';
import wav from 'wav';

const MessageSchema = z.object({
  role: z.enum(['user', 'ai']),
  content: z.string(),
});

const VoiceAssistantInputSchema = z.object({
  question: z.string().describe('The question asked by the student via voice or text.'),
  history: z.array(MessageSchema).optional().describe('Previous messages in the conversation for context.'),
});

const VoiceAssistantOutputSchema = z.object({
  answer: z.string().optional().describe('The text version of the AI answer.'),
  audioDataUri: z.string().optional().describe('The base64 encoded audio of the answer in WAV format.'),
  error: z.string().optional().describe('Error message if generation failed.'),
});

export type VoiceAssistantInput = z.infer<typeof VoiceAssistantInputSchema>;
export type VoiceAssistantOutput = z.infer<typeof VoiceAssistantOutputSchema>;

/**
 * Utility to convert PCM audio data to WAV format.
 */
async function toWav(
  pcmData: Buffer,
  channels = 1,
  rate = 24000,
  sampleWidth = 2
): Promise<string> {
  return new Promise((resolve, reject) => {
    const writer = new wav.Writer({
      channels,
      sampleRate: rate,
      bitDepth: sampleWidth * 8,
    });

    let bufs = [] as any[];
    writer.on('error', reject);
    writer.on('data', function (d) {
      bufs.push(d);
    });
    writer.on('end', function () {
      resolve(Buffer.concat(bufs).toString('base64'));
    });

    writer.write(pcmData);
    writer.end();
  });
}

export async function voiceAssistant(input: VoiceAssistantInput): Promise<VoiceAssistantOutput> {
  return voiceAssistantFlow(input);
}

const voiceAssistantFlow = ai.defineFlow(
  {
    name: 'voiceAssistantFlow',
    inputSchema: VoiceAssistantInputSchema,
    outputSchema: VoiceAssistantOutputSchema,
  },
  async (input) => {
    let attempts = 0;
    const maxAttempts = 4; // Audio flows are heavier, balanced for timeout

    while (attempts < maxAttempts) {
      try {
        // 1. Generate text answer with history
        const { text: answerText } = await ai.generate({
          prompt: `You are Saarthi AI, a friendly voice-based study companion. Give a concise, clear, and encouraging answer.
          
          {{#if history}}
          Context from previous conversation:
          {{#each history}}
          {{role}}: {{{content}}}
          {{/each}}
          {{/if}}

          Question: "${input.question}"`,
        });

        if (!answerText) throw new Error('AI failed to generate a text response.');

        // 2. Convert answer to speech
        const { media } = await ai.generate({
          model: googleAI.model('gemini-2.5-flash-preview-tts'),
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Algenib' },
              },
            },
          },
          prompt: answerText,
        });

        if (!media || !media.url) {
          throw new Error('No audio media returned from AI.');
        }

        const audioBuffer = Buffer.from(
          media.url.substring(media.url.indexOf(',') + 1),
          'base64'
        );

        const audioDataUri = 'data:audio/wav;base64,' + (await toWav(audioBuffer));

        return {
          answer: answerText,
          audioDataUri,
        };
      } catch (error: any) {
        attempts++;
        const isQuotaError = 
          error.message?.includes('429') || 
          error.message?.includes('RESOURCE_EXHAUSTED') || 
          error.message?.includes('Quota exceeded') ||
          error.status === 429;
        
        if (isQuotaError && attempts < maxAttempts) {
          const delay = Math.pow(2, attempts) * 1000 + Math.random() * 1000;
          await new Promise(resolve => setTimeout(resolve, delay));
          continue;
        }
        
        console.error('Voice Assistant Flow Error:', error);
        return {
          error: isQuotaError 
            ? 'The voice engine is a bit busy. I am retrying, but please wait a few seconds!' 
            : 'I encountered a small hiccup. Please try asking again.'
        };
      }
    }
    return { error: 'I am taking a quick break to recharge! Please try asking again in a minute.' };
  }
);
