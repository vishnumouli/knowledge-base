/**
 * Tiny briefing agent — lesson 5.
 *
 * Algorithm (the agent loop):
 *   while not done:
 *     ask the model what to do next
 *     if it answers in text → stop
 *     if it names a tool → look that tool up in a hash map and run it
 *
 * The `tools` object is that hash map: name → { description, schema, execute }.
 * Lookup is O(1). The model chooses the key; your code runs the function.
 */

import { openai } from '@ai-sdk/openai';
import { ToolLoopAgent, tool, isStepCount } from 'ai';
import { z } from 'zod';
import { appendFile } from 'node:fs/promises';

const weather = tool({
  description: 'Get the current weather for a city. Use this before writing a briefing.',
  inputSchema: z.object({
    city: z.string().describe('City name, for example Hyderabad'),
  }),
  execute: async ({ city }) => {
    // Fake weather so you can learn the loop without a second API.
    const temps: Record<string, number> = {
      hyderabad: 31,
      london: 14,
      tokyo: 22,
    };
    const temperatureC = temps[city.toLowerCase()] ?? 20;
    return { city, temperatureC, unit: 'C' };
  },
});

const writeNote = tool({
  description: 'Append one line to the local notes.md file. Use after you have the weather.',
  inputSchema: z.object({
    line: z.string().describe('A single briefing line to save'),
  }),
  execute: async ({ line }) => {
    await appendFile('notes.md', line + '\n', 'utf8');
    return { saved: true, file: 'notes.md' };
  },
});

const agent = new ToolLoopAgent({
  model: openai('gpt-4o-mini'),
  instructions:
    'You are a concise briefing assistant. Look up weather, then save one short line with writeNote, then reply in one sentence.',
  tools: { weather, writeNote },
  stopWhen: isStepCount(6),
});

const result = await agent.generate({
  prompt: 'What is the weather in Hyderabad? Save a one-line briefing.',
});

console.log('\nFinal answer:\n' + result.text);
console.log('\nSteps the model took:');
for (const [i, step] of result.steps.entries()) {
  const toolsUsed = step.toolCalls?.map((c) => c.toolName).join(', ') || '(answered in text)';
  console.log(`  ${i + 1}. ${toolsUsed}`);
}
