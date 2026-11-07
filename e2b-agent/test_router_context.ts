import 'dotenv/config';
process.env.AI_SDK_LOG_WARNINGS = 'false';
import { generateText, type ModelMessage } from 'ai';
import { createAnthropic } from '@ai-sdk/anthropic';
import { normalizeModelMessages } from './src/messages';

const anthropic = createAnthropic({
  baseURL: 'https://antigravity-claude-proxy-3.onrender.com/v1',
  apiKey: process.env.ANTHROPIC_API_KEY || 'dummy-key',
});
const routerModel = anthropic('gemini-3.8-flash-tiered');

function formatRecentHistory(messages: ModelMessage[], limit = 10): string {
  const recent = messages.slice(-limit);
  return recent
    .map((m) => {
      if (m.role === 'user') {
        const text =
          typeof m.content === 'string'
            ? m.content
            : Array.isArray(m.content)
            ? m.content
                .filter((c: any) => c.type === 'text')
                .map((c: any) => c.text)
                .join(' ')
            : '';
        return `User: ${text}`;
      } else if (m.role === 'assistant') {
        if (typeof m.content === 'string') {
          return `Assistant: ${m.content}`;
        }
        if (Array.isArray(m.content)) {
          const parts: string[] = [];
          for (const c of m.content) {
            if (c.type === 'text' && c.text) {
              parts.push(c.text);
            } else if (c.type === 'tool-call') {
              const input = c.input || (c as any).args || {};
              if (c.toolName === 'finish') {
                parts.push(`[Completed task: ${input.summary || ''}]`);
              } else if (c.toolName === 'browser_navigate') {
                parts.push(`[Navigated to: ${input.url || ''}]`);
              } else {
                parts.push(`[Action: ${c.toolName} ${JSON.stringify(input)}]`);
              }
            }
          }
          return `Assistant: ${parts.join(' ')}`;
        }
        return '';
      } else if (m.role === 'tool') {
        if (Array.isArray(m.content)) {
          const summaries = m.content.map((c: any) => {
            const val = c.output?.value ?? c.output ?? '';
            const strVal = typeof val === 'string' ? val : JSON.stringify(val);
            const preview = strVal.length > 250 ? strVal.slice(0, 250) + '...' : strVal;
            return `[Result of ${c.toolName || 'action'}: ${preview}]`;
          });
          return summaries.join('\n');
        }
        return '';
      }
      return '';
    })
    .filter(Boolean)
    .join('\n');
}

async function routeMessage(text: string, messages: ModelMessage[]) {
  const recentHistoryText = formatRecentHistory(messages, 10);

  const routerPrompt = `You are the intelligent reasoning and routing engine for Windface AI.
You have two capabilities:
1. CONVERSATION: Chatting with the user, answering questions, or reasoning over facts/products/prices/results already discovered and stored in the Recent Conversation Context.
2. TASK: Controlling a virtual Linux desktop and Playwright web browser to execute physical actions (navigate to new URLs, click buttons, add to cart, fill forms, run bash commands).

Incoming User Message: "${text}"

Recent Conversation Context:
${recentHistoryText || '(No previous messages in this conversation)'}

Decision guidelines:
- If the user's message can be completely answered using information, products, prices, or details already present in the Recent Conversation Context (e.g. asking which product or milk was cheapest among those previously searched, asking for details, summaries, greetings, or clarifications):
  -> Classify as "CONVERSATION", and provide the full, friendly, accurate answer in "reply".
- If the user's message requires actively taking action in the computer or browser (e.g. "open blinkit", "add to cart", "click checkout", "take a screenshot", or if the requested details are not in context and require checking a live webpage):
  -> Classify as "TASK", and leave "reply" as "".

Respond in strict JSON format:
{
  "type": "CONVERSATION" | "TASK",
  "reasoning": "brief explanation",
  "reply": "string (only if CONVERSATION)"
}`;

  const routerResponse = await generateText({
    model: routerModel,
    prompt: routerPrompt,
    maxOutputTokens: 4096,
  });

  let routerDecision: { type: 'CONVERSATION' | 'TASK'; reasoning?: string; reply?: string } = {
    type: 'TASK',
  };

  try {
    const cleanJson = routerResponse.text
      .replace(/```(?:json)?/gi, '')
      .replace(/```/g, '')
      .trim();
    const match = cleanJson.match(/\{[\s\S]*\}/);
    if (match) {
      routerDecision = JSON.parse(match[0]);
    } else if (cleanJson.includes('CONVERSATION')) {
      routerDecision = { type: 'CONVERSATION', reply: '' };
    }
  } catch {
    if (routerResponse.text.includes('CONVERSATION')) {
      routerDecision = { type: 'CONVERSATION', reply: '' };
    }
  }

  return routerDecision;
}

async function main() {
  console.log('Testing History-Aware Router...');

  // Setup simulated conversation history from previous Blinkit task
  const simulatedHistory: ModelMessage[] = [
    { role: 'user', content: 'Open blinkit and search for milk' },
    {
      role: 'assistant',
      content:
        'I opened Blinkit and searched for milk. Here are the top items found:\n1. Nandini Toned Milk (500ml) - ₹24\n2. Mother Dairy Cow Milk (500ml) - ₹30\n3. Amul Taaza Homogenised Toned Milk (1L) - ₹72\n4. Amul Gold Full Cream Milk (500ml) - ₹34',
    },
    {
      role: 'assistant',
      content: 'Task Completed. Status: Navigated to Blinkit, searched for milk, and retrieved prices.',
    },
  ];

  console.log('\n--- Scenario 1: Follow-up question answerable from context ---');
  const q1 = 'Show me the milk which is cheapest among them ?';
  console.log(`User asks: "${q1}"`);
  const res1 = await routeMessage(q1, simulatedHistory);
  console.log('Router Decision:', JSON.stringify(res1, null, 2));

  if (res1.type === 'CONVERSATION' && res1.reply) {
    console.log('✅ PASS: Correctly classified as CONVERSATION and answered directly without booting sandbox!');
  } else {
    console.error('❌ FAIL: Expected CONVERSATION with reply, got:', res1);
    process.exit(1);
  }

  console.log('\n--- Scenario 2: Action command requiring live browser interaction ---');
  const q2 = 'Click on Nandini milk and add it to cart';
  console.log(`User asks: "${q2}"`);
  const res2 = await routeMessage(q2, simulatedHistory);
  console.log('Router Decision:', JSON.stringify(res2, null, 2));

  if (res2.type === 'TASK') {
    console.log('✅ PASS: Correctly classified as TASK requiring computer control!');
  } else {
    console.error('❌ FAIL: Expected TASK, got:', res2);
    process.exit(1);
  }

  console.log('\n🎉 ALL ROUTER CONTEXT TESTS PASSED!');
}

main().catch((err) => {
  console.error('Test execution error:', err);
  process.exit(1);
});
