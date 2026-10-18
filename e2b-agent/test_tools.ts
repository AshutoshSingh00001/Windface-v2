import { generateText, tool } from 'ai';
import { createAnthropic } from '@ai-sdk/anthropic';
import { z } from 'zod';

const anthropic = createAnthropic({
  baseURL: 'https://antigravity-claude-proxy-3.onrender.com/v1',
  apiKey: 'dummy-key',
});

const model = anthropic('gemini-3.8-flash-tiered');

async function testTools() {
  console.log('Testing tool calling...');
  const res = await generateText({
    model,
    messages: [{ role: 'user', content: 'Run ls -la in the terminal' }],
    tools: {
      run_bash: tool({
        description: 'Run a bash command',
        parameters: z.object({
          command: z.string().describe('The command to run')
        }),
        execute: async (args) => {
          return `Executed: ${args.command}`;
        }
      })
    }
  });

  console.log('Tool calls:', JSON.stringify(res.toolCalls, null, 2));
}

testTools();
