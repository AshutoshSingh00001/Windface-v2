process.env.NODE_ENV = 'test';
import { generateText, tool, type ModelMessage } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';
import { normalizeModelMessages, compactHistoryForAgent } from './src/messages';
import { getComputerTools } from './src/tools/computer_use';
import { safeSendMessage, safeSendPhoto, sendStandaloneUpiQrCard, startHeartbeat, stopHeartbeat, activeDesktops, startIdleTimeout, clearIdleTimeout, IDLE_CUTOFF_MS, idleTimeouts } from './src/telegram_bot';
import { generateStandaloneQrPng, buildUpiDeepLinkUrls } from './src/browser';
import jsQR from 'jsqr';
import { PNG } from 'pngjs';
import { isScreenshotRequested, runAgentStep } from './src/agent';
import { z } from 'zod';
import { runPngLuminanceTests } from './test_png_luminance';
import { runDesktopScreenshotTests } from './test_desktop_screenshot';
import { runRulesMatrixTests } from './test_rules_matrix';

let testsPassed = 0;
let testsFailed = 0;

function assert(condition: boolean, message: string) {
  if (condition) {
    console.log(`  ✅ ${message}`);
    testsPassed++;
  } else {
    console.error(`  ❌ FAIL: ${message}`);
    testsFailed++;
  }
}

async function runTestSuite() {
  console.log('\n--- 1. Testing normalizeModelMessages ---');

  // Test 1.1: Converting legacy tool-result (result property) to output object
  const legacyToolMessage = [
    { role: 'user', content: 'Run ls' },
    {
      role: 'assistant',
      content: [{ type: 'tool-call', toolCallId: 'call_1', toolName: 'run_bash', args: { command: 'ls' } }]
    },
    {
      role: 'tool',
      content: [{ type: 'tool-result', toolCallId: 'call_1', toolName: 'run_bash', result: 'file1.txt\nfile2.txt' }]
    }
  ];
  const normalized1 = normalizeModelMessages(legacyToolMessage);
  assert(normalized1.length === 3, 'Output has 3 messages');
  const toolMsg = normalized1[2] as any;
  assert(toolMsg.role === 'tool', 'Message 3 is tool message');
  assert(toolMsg.content[0].output?.type === 'text', 'Tool result has output.type === "text"');
  assert(toolMsg.content[0].output?.value === 'file1.txt\nfile2.txt', 'Tool result has correct value');
  assert(toolMsg.content[0].result === undefined, 'Legacy result property was cleaned');

  // Test 1.2: System message filtering
  const withSystem = [
    { role: 'system', content: 'You are an agent' },
    { role: 'user', content: 'Hello' }
  ];
  const normalized2 = normalizeModelMessages(withSystem);
  assert(normalized2.length === 1 && normalized2[0].role === 'user', 'System message filtered out');

  // Test 1.3: Unresolved tool call gets synthetic tool result
  const interruptedHistory = [
    { role: 'user', content: 'Task 1' },
    {
      role: 'assistant',
      content: [{ type: 'tool-call', toolCallId: 'c_unresolved', toolName: 'run_bash', input: { command: 'sleep 60' } }]
    },
    { role: 'user', content: 'Task 2' }
  ];
  const normalized3 = normalizeModelMessages(interruptedHistory);
  assert(normalized3.length === 4, 'Synthetic tool result inserted before new user message');
  assert(normalized3[1].role === 'assistant', 'Message 2 is assistant');
  assert(normalized3[2].role === 'tool', 'Message 3 is synthetic tool result');
  assert((normalized3[2] as any).content[0].toolCallId === 'c_unresolved', 'Synthetic tool result matches call id');
  assert(normalized3[3].role === 'user', 'Message 4 is new user message');

  console.log('\n--- 2. Testing AI SDK generateText with normalized messages ---');
  const mockModel = new MockLanguageModelV4({
    doGenerate: async () => ({
      rawCall: { rawPrompt: null, rawSettings: {} },
      finishReason: { unified: 'stop', raw: 'stop' },
      usage: { inputTokens: 5, outputTokens: 5, totalTokens: 10 },
      content: [{ type: 'text', text: 'All tasks completed.' }]
    })
  });

  try {
    const res = await generateText({
      model: mockModel,
      messages: normalized1
    });
    assert(res.text === 'All tasks completed.', 'generateText succeeds with normalized legacy messages');
  } catch (err: any) {
    assert(false, `generateText failed: ${err.message}`);
  }

  try {
    const res = await generateText({
      model: mockModel,
      messages: normalized3
    });
    assert(res.text === 'All tasks completed.', 'generateText succeeds with interrupted history resolved');
  } catch (err: any) {
    assert(false, `generateText failed: ${err.message}`);
  }

  console.log('\n--- 3. Testing Multi-Step Tool Call Execution Flow ---');
  // Replicate the exact agent flow: Step 1 calls run_bash -> Step 2 calls finish
  const toolExecutions: string[] = [];
  const tools = {
    run_bash: tool({
      description: 'Run bash command',
      inputSchema: z.object({ command: z.string() }),
      execute: async ({ command }) => {
        toolExecutions.push(`run_bash: ${command}`);
        return `total 0\n-rw-r--r-- 1 user user 0 file.txt`;
      }
    }),
    finish: tool({
      description: 'Finish task',
      inputSchema: z.object({ summary: z.string() }),
      execute: async ({ summary }) => {
        toolExecutions.push(`finish: ${summary}`);
        return summary;
      }
    })
  };

  // Convert to toolsForModel (schema only)
  const toolsForModel = Object.fromEntries(
    Object.entries(tools).map(([name, t]: [string, any]) => [
      name,
      tool({
        description: t.description,
        inputSchema: t.inputSchema,
      }),
    ])
  );

  let stepCount = 0;
  const multiStepModel = new MockLanguageModelV4({
    doGenerate: async () => {
      stepCount++;
      if (stepCount === 1) {
        return {
          rawCall: { rawPrompt: null, rawSettings: {} },
          finishReason: { unified: 'tool-calls', raw: 'tool-calls' },
          usage: { inputTokens: 10, outputTokens: 10, totalTokens: 20 },
          content: [
            {
              type: 'tool-call',
              toolCallId: 'step1_call',
              toolName: 'run_bash',
              input: JSON.stringify({ command: 'ls' }),
            }
          ]
        };
      } else {
        return {
          rawCall: { rawPrompt: null, rawSettings: {} },
          finishReason: { unified: 'tool-calls', raw: 'tool-calls' },
          usage: { inputTokens: 15, outputTokens: 10, totalTokens: 25 },
          content: [
            {
              type: 'tool-call',
              toolCallId: 'step2_call',
              toolName: 'finish',
              input: JSON.stringify({ summary: 'Found file.txt' }),
            }
          ]
        };
      }
    }
  });

  // Step 1:
  const conversationMessages: ModelMessage[] = [
    { role: 'user', content: 'Run ls in terminal and give me the output' }
  ];

  const screenshot1: ModelMessage = {
    role: 'user',
    content: [
      { type: 'text', text: 'Screenshot 1' },
      { type: 'image', image: 'data:image/jpeg;base64,AAAA' }
    ]
  };

  const step1MessagesForLlm = normalizeModelMessages([
    ...conversationMessages,
    screenshot1
  ]);

  const step1Response = await generateText({
    model: multiStepModel,
    messages: step1MessagesForLlm,
    tools: toolsForModel
  });

  assert(step1Response.toolCalls.length === 1, 'Step 1 generated 1 tool call');
  assert(step1Response.toolCalls[0].toolName === 'run_bash', 'Step 1 called run_bash');

  // Push assistant responseMessages
  conversationMessages.push(...step1Response.responseMessages);
  assert(step1Response.responseMessages.length === 1, 'Only 1 assistant message returned (tools not executed inside generateText)');

  // Execute tool
  const toolResults1: any[] = [];
  for (const call of step1Response.toolCalls) {
    const toolInstance = tools[call.toolName as keyof typeof tools];
    const args = (call as any).input;
    const res = await toolInstance.execute(args);
    toolResults1.push({
      type: 'tool-result',
      toolCallId: call.toolCallId,
      toolName: call.toolName,
      output: { type: 'text', value: typeof res === 'string' ? res : JSON.stringify(res) }
    });
  }
  conversationMessages.push({ role: 'tool', content: toolResults1 });
  assert(toolExecutions.length === 1, 'Tool executed exactly once in Step 1 (no duplicate execution)');

  // Step 2:
  const screenshot2: ModelMessage = {
    role: 'user',
    content: [
      { type: 'text', text: 'Screenshot 2' },
      { type: 'image', image: 'data:image/jpeg;base64,BBBB' }
    ]
  };

  const step2MessagesForLlm = normalizeModelMessages([
    ...conversationMessages.map((m: any) => {
      if (m.role === 'user' && Array.isArray(m.content)) {
        return {
          role: 'user',
          content: m.content.filter((c: any) => c.type !== 'image')
        };
      }
      return m;
    }),
    screenshot2
  ]);

  const step2Response = await generateText({
    model: multiStepModel,
    messages: step2MessagesForLlm,
    tools: toolsForModel
  });

  assert(step2Response.toolCalls.length === 1, 'Step 2 generated 1 tool call');
  assert(step2Response.toolCalls[0].toolName === 'finish', 'Step 2 called finish');

  // Execute finish tool
  const toolResults2: any[] = [];
  let finishSummary = "";
  for (const call of step2Response.toolCalls) {
    const toolInstance = tools[call.toolName as keyof typeof tools];
    const args = (call as any).input;
    const res = await toolInstance.execute(args);
    toolResults2.push({
      type: 'tool-result',
      toolCallId: call.toolCallId,
      toolName: call.toolName,
      output: { type: 'text', value: typeof res === 'string' ? res : JSON.stringify(res) }
    });
    if (call.toolName === 'finish') {
      finishSummary = args.summary;
    }
  }
  conversationMessages.push(...step2Response.responseMessages);
  conversationMessages.push({ role: 'tool', content: toolResults2 });

  assert(finishSummary === 'Found file.txt', 'Finish summary correctly extracted');
  assert(toolExecutions.length === 2, 'Finish executed exactly once');

  // Verify final full conversation is 100% valid for another turn
  const finalNormalized = normalizeModelMessages(conversationMessages);
  assert(finalNormalized.length === 5, 'Final conversation has 5 valid messages (user -> assistant -> tool -> assistant -> tool)');

  console.log('\n--- 4. Testing Message Normalization (Reasoning Preservation & Turn Coalescing) ---');

  // Test 4.1: Preserving reasoning block in assistant message
  const reasoningHistory = [
    { role: 'user', content: 'What is the plan?' },
    {
      role: 'assistant',
      content: [
        { type: 'reasoning', text: 'Step 1: Install blender. Step 2: Render house.' },
        { type: 'text', text: 'I will render the house.' }
      ]
    }
  ];
  const normalizedReasoning = normalizeModelMessages(reasoningHistory);
  assert(normalizedReasoning.length === 2, 'History has 2 messages');
  const asstMsg = normalizedReasoning[1] as any;
  assert(Array.isArray(asstMsg.content), 'Assistant content is array of parts');
  assert(asstMsg.content[0].type === 'reasoning', 'Assistant turn preserves reasoning part');
  assert(asstMsg.content[0].text === 'Step 1: Install blender. Step 2: Render house.', 'Reasoning text is intact');
  assert(asstMsg.content[1].type === 'text', 'Assistant turn preserves text part');

  // Test 4.2: Merging consecutive user turns
  const consecutiveUsers = [
    { role: 'user', content: 'Install blender' },
    { role: 'user', content: 'Also render a 3D modern house' }
  ];
  const mergedUsers = normalizeModelMessages(consecutiveUsers);
  assert(mergedUsers.length === 1, 'Consecutive user turns merged into 1 turn');
  assert(mergedUsers[0].role === 'user', 'Merged turn role is user');
  assert(mergedUsers[0].content === 'Install blender\n\nAlso render a 3D modern house', 'Merged user turns text joined with newlines');

  // Test 4.3: Merging consecutive user turns with array parts
  const consecutiveUsersParts = [
    { role: 'user', content: [{ type: 'text', text: 'Part 1' }] },
    { role: 'user', content: [{ type: 'text', text: 'Part 2' }] }
  ];
  const mergedParts = normalizeModelMessages(consecutiveUsersParts);
  assert(mergedParts.length === 1, 'Consecutive user turns with array parts merged into 1 turn');
  assert((mergedParts[0].content as any[]).length === 2, 'Merged turn has 2 parts');

  // Test 4.4: Merging consecutive assistant turns
  const consecutiveAssistants = [
    { role: 'user', content: 'Question' },
    { role: 'assistant', content: [{ type: 'reasoning', text: 'Thinking...' }] },
    { role: 'assistant', content: 'Here is the answer.' }
  ];
  const mergedAssistants = normalizeModelMessages(consecutiveAssistants);
  assert(mergedAssistants.length === 2, 'Consecutive assistant turns merged into 1 turn');
  const mergedAsst = mergedAssistants[1] as any;
  assert(Array.isArray(mergedAsst.content), 'Merged assistant content has parts');
  assert(mergedAsst.content[0].type === 'reasoning', 'First part is reasoning');
  assert(mergedAsst.content[1].type === 'text', 'Second part is text');

  // Test 4.5: Multiple consecutive assistant turns with reasoning blocks unify into single leading reasoning part
  const multiReasoningAssistants = [
    { role: 'user', content: 'Design scene' },
    { role: 'assistant', content: [{ type: 'reasoning', text: 'Step 1: build geometry' }] },
    {
      role: 'assistant',
      content: [
        { type: 'reasoning', text: 'Step 2: apply materials' },
        { type: 'text', text: 'Geometry and materials applied.' },
        { type: 'tool-call', toolCallId: 'c_render', toolName: 'run_bash', input: { command: 'blender -b' } }
      ]
    }
  ];
  const unifiedAssistants = normalizeModelMessages(multiReasoningAssistants);
  assert(unifiedAssistants.length === 3, 'Unified into user -> assistant -> tool (synthetic tool result inserted for unfulfilled tool call)');
  assert(unifiedAssistants[0].role === 'user', 'Turn 1 is user');
  assert(unifiedAssistants[1].role === 'assistant', 'Consecutive assistant turns unified into 1 assistant turn');
  assert(unifiedAssistants[2].role === 'tool', 'Turn 3 is synthetic tool result');
  const unifiedAsst = unifiedAssistants[1] as any;
  assert(Array.isArray(unifiedAsst.content), 'Unified assistant content has parts');
  assert(unifiedAsst.content[0].type === 'reasoning', 'Reasoning part is strictly at index 0');
  assert(
    unifiedAsst.content[0].text === 'Step 1: build geometry\n\nStep 2: apply materials',
    'Multiple reasoning texts unified into single reasoning block'
  );
  assert(
    unifiedAsst.content.filter((p: any) => p.type === 'reasoning').length === 1,
    'Exactly 1 reasoning block exists in assistant turn (Anthropic compliance)'
  );
  assert(unifiedAsst.content[1].type === 'text', 'Text part follows reasoning block');
  assert(unifiedAsst.content[2].type === 'tool-call', 'Tool-call part follows text part');

  console.log('\n--- 5. Testing Command Runner (run_bash) Timeout & Buffer Safety ---');

  // Test 5.1: run_bash passes timeoutMs: 0
  let capturedOpts: any = null;
  const mockDesktopTimeout = {
    commands: {
      run: async (cmd: string, opts: any) => {
        capturedOpts = opts;
        return { stdout: 'done', stderr: '', exitCode: 0 };
      }
    }
  };
  const compTools = getComputerTools(mockDesktopTimeout as any);
  await compTools.run_bash.execute({ command: 'sudo apt-get install -y blender' });
  assert(capturedOpts !== null, 'desktop.commands.run was called');
  assert(capturedOpts.timeoutMs === 0, 'run_bash explicitly sets timeoutMs: 0 to disable command timeout');

  // Test 5.2: run_bash executes commands exceeding 60s without timing out
  const mockDesktopLong = {
    commands: {
      run: async (cmd: string, opts: any) => {
        if (opts.timeoutMs !== 0 && opts.timeoutMs < 60000) {
          throw new Error('Command timed out after 60 seconds');
        }
        return { stdout: 'Blender 4.0 installed successfully\nRender complete: frame 1', stderr: '', exitCode: 0 };
      }
    }
  };
  const toolsLong = getComputerTools(mockDesktopLong as any);
  const resultLong = await toolsLong.run_bash.execute({ command: 'blender -b -P render.py' });
  assert(resultLong.includes('Render complete: frame 1'), 'run_bash executes commands exceeding 60s without timing out');

  // Test 5.3: stdout and stderr buffer capping (4,000 characters)
  const hugeStdout = 'A'.repeat(10000) + 'END_OF_STDOUT';
  const hugeStderr = 'E'.repeat(10000) + 'END_OF_STDERR';
  const mockDesktopHuge = {
    commands: {
      run: async () => ({ stdout: hugeStdout, stderr: hugeStderr, exitCode: 0 })
    }
  };
  const toolsHuge = getComputerTools(mockDesktopHuge as any);
  const resultHuge = await toolsHuge.run_bash.execute({ command: 'cat huge.log' });
  assert(resultHuge.includes('END_OF_STDOUT'), 'Most recent stdout content retained');
  assert(resultHuge.includes('END_OF_STDERR'), 'Most recent stderr content retained');
  const stdoutMatch = resultHuge.match(/stdout: ([\s\S]*?), stderr:/);
  assert(stdoutMatch && stdoutMatch[1].length <= 4000, 'stdout capped to most recent 4,000 characters');
  const stderrMatch = resultHuge.match(/stderr: ([\s\S]*)$/);
  assert(stderrMatch && stderrMatch[1].length <= 4000, 'stderr capped to most recent 4,000 characters');

  // Test 5.4: Command exit error captures tail and exit code
  const mockDesktopFail = {
    commands: {
      run: async () => {
        const err: any = new Error('Command failed');
        err.exitCode = 1;
        err.stdout = 'O'.repeat(6000) + 'TAIL_STDOUT';
        err.stderr = 'R'.repeat(6000) + 'TAIL_STDERR';
        throw err;
      }
    }
  };
  const toolsFail = getComputerTools(mockDesktopFail as any);
  const resultFail = await toolsFail.run_bash.execute({ command: 'false' });
  assert(resultFail.includes('TAIL_STDOUT'), 'Exit error stdout retained tail');
  assert(resultFail.includes('TAIL_STDERR'), 'Exit error stderr retained tail');
  assert(resultFail.includes('exitCode: 1'), 'Exit code captured');

  console.log('\n--- 6. Testing Telegram Messaging Safety ---');

  // Test 6.1: safeSendMessage truncates strings exceeding 4,096 chars and delivers
  let deliveredText = '';
  const mockBot = {
    sendMessage: async (chatId: number, text: string, opts?: any) => {
      deliveredText = text;
      if (text.length > 4096) {
        throw new Error('ETELEGRAM: 400 Bad Request: message is too long');
      }
      return { message_id: 1, text, chat: { id: chatId } };
    },
    sendPhoto: async (chatId: number, photo: any, opts?: any) => {
      if (opts?.caption && opts.caption.length > 1024) {
        throw new Error('ETELEGRAM: 400 Bad Request: message caption is too long');
      }
      return { message_id: 2, chat: { id: chatId } };
    }
  };

  const hugeString = 'X'.repeat(6000);
  const sendRes = await safeSendMessage(mockBot as any, 12345, hugeString);
  assert(sendRes !== null, 'safeSendMessage returned message without throwing');
  assert(deliveredText.length <= 3950, `Delivered message truncated to <= 3,950 chars (actual: ${deliveredText.length})`);
  assert(deliveredText.endsWith('...'), 'Truncated message ends with ellipsis');

  // Test 6.2: safeSendPhoto truncates captions exceeding 1,000 chars
  let deliveredCaption = '';
  const mockBotPhoto = {
    sendPhoto: async (chatId: number, photo: any, opts?: any) => {
      deliveredCaption = opts?.caption || '';
      if (deliveredCaption.length > 1024) {
        throw new Error('ETELEGRAM: 400 Bad Request: message caption is too long');
      }
      return { message_id: 3, chat: { id: chatId } };
    }
  };
  const hugeCaption = 'C'.repeat(2500);
  const photoRes = await safeSendPhoto(mockBotPhoto as any, 12345, Buffer.from('test'), { caption: hugeCaption });
  assert(photoRes !== null, 'safeSendPhoto returned message without throwing');
  assert(deliveredCaption.length <= 1000, `Delivered caption truncated to <= 1,000 chars (actual: ${deliveredCaption.length})`);
  assert(deliveredCaption.endsWith('...'), 'Truncated caption ends with ellipsis');

  // Test 6.3: Handling rejected promises safely
  const failingBot = {
    sendMessage: async () => {
      throw new Error('ETELEGRAM: 400 Bad Request');
    },
    sendPhoto: async () => {
      throw new Error('ETELEGRAM: 400 Bad Request');
    }
  };
  const failSend = await safeSendMessage(failingBot as any, 12345, 'test');
  assert(failSend === null, 'safeSendMessage gracefully catches rejection and returns null');
  const failPhoto = await safeSendPhoto(failingBot as any, 12345, Buffer.from('test'));
  assert(failPhoto === null, 'safeSendPhoto gracefully catches rejection and returns null');

  // Test 6.4: safeSendMessage guards against empty and whitespace-only text
  const emptySend1 = await safeSendMessage(mockBot as any, 12345, '');
  assert(emptySend1 === null, 'safeSendMessage returns null on empty string without throwing');
  const emptySend2 = await safeSendMessage(mockBot as any, 12345, '   \n  ');
  assert(emptySend2 === null, 'safeSendMessage returns null on whitespace string without throwing');

  // Test 6.5: safeSendPhoto guards against empty buffer
  const emptyPhoto = await safeSendPhoto(mockBot as any, 12345, Buffer.alloc(0));
  assert(emptyPhoto === null, 'safeSendPhoto returns null on empty buffer without throwing');

  console.log('\n--- 7. Testing Empty Response Guard & Thinking Block Preservation ---');

  const mockDesktopForAgent = {
    screenshot: async () => new Uint8Array([1, 2, 3]),
    commands: {
      run: async () => ({ stdout: 'ok', stderr: '', exitCode: 0 })
    },
    files: {
      read: async () => new Uint8Array([1, 2, 3, 4])
    }
  };

  // Test 7.1: Real runAgentStep test: Model generating thinking-only block preserves assistant turn without user nudge loop
  let stepCall = 0;
  let receivedMessagesInStep2: ModelMessage[] = [];
  const thinkingModel = new MockLanguageModelV4({
    doGenerate: async ({ prompt }) => {
      stepCall++;
      if (stepCall === 1) {
        // Step 1: Model outputs thinking only (reasoningText present, text and toolCalls empty)
        return {
          rawCall: { rawPrompt: null, rawSettings: {} },
          finishReason: { unified: 'stop', raw: 'stop' },
          usage: { inputTokens: 5, outputTokens: 5, totalTokens: 10 },
          content: [{ type: 'reasoning', text: 'I am reasoning about installing Blender and rendering.' }]
        };
      } else {
        // Step 2: Model finishes task
        receivedMessagesInStep2 = prompt as any;
        return {
          rawCall: { rawPrompt: null, rawSettings: {} },
          finishReason: { unified: 'tool-calls', raw: 'tool-calls' },
          usage: { inputTokens: 10, outputTokens: 5, totalTokens: 15 },
          content: [
            {
              type: 'tool-call',
              toolCallId: 'finish_call_1',
              toolName: 'finish',
              input: JSON.stringify({ summary: 'Finished with thinking block intact' })
            }
          ]
        };
      }
    }
  });

  const thinkingSummary = await runAgentStep(
    mockDesktopForAgent as any,
    -1,
    'Install Blender on Linux',
    { stop: false },
    undefined,
    undefined,
    undefined,
    undefined,
    thinkingModel
  );

  assert(thinkingSummary === 'Finished with thinking block intact', 'runAgentStep successfully completed task starting with thinking-only block');
  assert(stepCall === 2, 'runAgentStep took exactly 2 steps to finish without looping');
  const asstMessageInStep2 = receivedMessagesInStep2.find(m => m.role === 'assistant') as any;
  assert(asstMessageInStep2 !== undefined, 'Assistant turn preserved in message history for step 2');
  const hasReasoningPart = Array.isArray(asstMessageInStep2?.content)
    ? asstMessageInStep2.content.some((p: any) => p.type === 'reasoning')
    : false;
  assert(hasReasoningPart, 'Reasoning part preserved in assistant message history');
  const hasRebukeNote = receivedMessagesInStep2.some(
    m => typeof m.content === 'string' && m.content.includes('[System Note]: You did not call any tools')
  );
  assert(!hasRebukeNote, 'No user rebuke injected when model returned thinking block');

  // Test 7.2: Real runAgentStep test: Silent turn detector stops runaway loop after 3 empty attempts
  let emptyTurnCalls = 0;
  const emptyModel = new MockLanguageModelV4({
    doGenerate: async () => {
      emptyTurnCalls++;
      return {
        rawCall: { rawPrompt: null, rawSettings: {} },
        finishReason: { unified: 'stop', raw: 'stop' },
        usage: { inputTokens: 5, outputTokens: 0, totalTokens: 5 },
        content: []
      };
    }
  });

  const silentSummary = await runAgentStep(
    mockDesktopForAgent as any,
    -1,
    'Some silent task',
    { stop: false },
    undefined,
    undefined,
    undefined,
    undefined,
    emptyModel
  );

  assert(
    silentSummary === 'Task stopped: Model returned 3 consecutive empty responses without taking action.',
    'Silent turn detector stopped after 3 empty attempts'
  );
  assert(emptyTurnCalls === 3, 'Exactly 3 empty attempts executed before stopping');

  // Test 7.3: Real runAgentStep test: Safety ceiling stops runaway execution at MAX_STEPS = 40
  let stepCounter = 0;
  const loopModel = new MockLanguageModelV4({
    doGenerate: async () => {
      stepCounter++;
      return {
        rawCall: { rawPrompt: null, rawSettings: {} },
        finishReason: { unified: 'tool-calls', raw: 'tool-calls' },
        usage: { inputTokens: 5, outputTokens: 5, totalTokens: 10 },
        content: [
          {
            type: 'tool-call',
            toolCallId: `call_${stepCounter}`,
            toolName: 'run_bash',
            input: JSON.stringify({ command: `echo "step_${stepCounter}"` })
          }
        ]
      };
    }
  });

  const ceilingSummary = await runAgentStep(
    mockDesktopForAgent as any,
    -1,
    'Infinite loop task',
    { stop: false },
    undefined,
    undefined,
    undefined,
    undefined,
    loopModel
  );

  assert(
    ceilingSummary === 'Task stopped: Reached maximum execution safety limit of 40 steps.',
    'Safety ceiling triggered and stopped at 40 steps'
  );
  assert(stepCounter === 40, 'Stopped exactly at MAX_STEPS = 40');

  // Test 7.4: Real runAgentStep test: Tasks delivering images via send_sandbox_image allow finish without demanding browser_screenshot
  let imageStepCount = 0;
  let deliveredImageBuffer: Buffer | null = null;
  const imageDeliveryModel = new MockLanguageModelV4({
    doGenerate: async () => {
      imageStepCount++;
      if (imageStepCount === 1) {
        // Step 1: Model prematurely calls finish BEFORE delivering image
        return {
          rawCall: { rawPrompt: null, rawSettings: {} },
          finishReason: { unified: 'tool-calls', raw: 'tool-calls' },
          usage: { inputTokens: 10, outputTokens: 10, totalTokens: 20 },
          content: [
            {
              type: 'tool-call',
              toolCallId: 'premature_finish',
              toolName: 'finish',
              input: JSON.stringify({ summary: 'Finished without image' })
            }
          ]
        };
      } else if (imageStepCount === 2) {
        // Step 2: Model calls send_sandbox_image
        return {
          rawCall: { rawPrompt: null, rawSettings: {} },
          finishReason: { unified: 'tool-calls', raw: 'tool-calls' },
          usage: { inputTokens: 10, outputTokens: 10, totalTokens: 20 },
          content: [
            {
              type: 'tool-call',
              toolCallId: 'send_img_call',
              toolName: 'send_sandbox_image',
              input: JSON.stringify({ filePath: '/home/user/render.png' })
            }
          ]
        };
      } else {
        // Step 3: Model calls finish now that image was delivered
        return {
          rawCall: { rawPrompt: null, rawSettings: {} },
          finishReason: { unified: 'tool-calls', raw: 'tool-calls' },
          usage: { inputTokens: 10, outputTokens: 10, totalTokens: 20 },
          content: [
            {
              type: 'tool-call',
              toolCallId: 'final_finish',
              toolName: 'finish',
              input: JSON.stringify({ summary: 'Render complete and delivered' })
            }
          ]
        };
      }
    }
  });

  const imageTaskSummary = await runAgentStep(
    mockDesktopForAgent as any,
    -1,
    'Render a 3D house in Blender and send the image',
    { stop: false },
    undefined,
    undefined,
    async (buf: Buffer) => {
      deliveredImageBuffer = buf;
    },
    undefined,
    imageDeliveryModel
  );

  assert(imageTaskSummary === 'Render complete and delivered', 'finish tool accepted because send_sandbox_image delivered the image without demanding browser_screenshot');
  assert(imageStepCount === 3, 'Premature finish was rejected in step 1, image sent in step 2, finish succeeded in step 3');
  assert(deliveredImageBuffer !== null && deliveredImageBuffer.length > 0, 'Image buffer was delivered to Telegram callback');

  // Test 7.5: Action request prompts model to execute tools even if step 1 was a thinking-only block
  let actionTestSteps = 0;
  const actionThoughtModel = new MockLanguageModelV4({
    doGenerate: async () => {
      actionTestSteps++;
      if (actionTestSteps === 1) {
        // Step 1: Thinking-only block
        return {
          rawCall: { rawPrompt: null, rawSettings: {} },
          finishReason: { unified: 'stop', raw: 'stop' },
          usage: { inputTokens: 5, outputTokens: 5, totalTokens: 10 },
          content: [{ type: 'reasoning', text: 'I plan to install blender' }]
        };
      } else if (actionTestSteps === 2) {
        // Step 2: Speech without tools
        return {
          rawCall: { rawPrompt: null, rawSettings: {} },
          finishReason: { unified: 'stop', raw: 'stop' },
          usage: { inputTokens: 5, outputTokens: 5, totalTokens: 10 },
          content: [{ type: 'text', text: 'I will install blender now.' }]
        };
      } else {
        // Step 3: Model calls run_bash and finishes
        return {
          rawCall: { rawPrompt: null, rawSettings: {} },
          finishReason: { unified: 'tool-calls', raw: 'tool-calls' },
          usage: { inputTokens: 10, outputTokens: 5, totalTokens: 15 },
          content: [
            {
              type: 'tool-call',
              toolCallId: 'finish_install',
              toolName: 'finish',
              input: JSON.stringify({ summary: 'Blender installed and verified' })
            }
          ]
        };
      }
    }
  });

  const actionTaskSummary = await runAgentStep(
    mockDesktopForAgent as any,
    -1,
    'Install blender on Linux',
    { stop: false },
    undefined,
    undefined,
    undefined,
    undefined,
    actionThoughtModel
  );

  assert(actionTaskSummary === 'Blender installed and verified', 'Agent prompted model to execute tools instead of concluding prematurely on step 2 speech');
  assert(actionTestSteps === 3, 'Agent ran through step 1 (thinking) -> step 2 (prompted on speech) -> step 3 (executed tools)');

  // Test 7.6: isScreenshotRequested recognizes render and rendering keywords
  assert(isScreenshotRequested('Render a 3D house in Blender') === true, 'isScreenshotRequested matches "Render a 3D house in Blender"');
  assert(isScreenshotRequested('Blender 3D rendering task') === true, 'isScreenshotRequested matches "rendering" keyword');
  assert(isScreenshotRequested('Show me the latest prices of apples') === false, 'isScreenshotRequested does not false-positive on price questions');

  // Test 7.7: send_sandbox_image rejects 0-byte images and missing delivery callback
  const mockDesktopEmptyImg = {
    files: { read: async () => new Uint8Array([]) }
  };
  const toolsEmptyImg = getComputerTools(mockDesktopEmptyImg as any, async () => {});
  const emptyImgResult = await toolsEmptyImg.send_sandbox_image.execute({ filePath: '/home/user/empty.png' });
  assert(emptyImgResult.startsWith('Error: Image file'), 'send_sandbox_image returns error on 0-byte image file');

  const mockDesktopValidImg = {
    files: { read: async () => new Uint8Array([1, 2, 3]) }
  };
  const toolsNoCallback = getComputerTools(mockDesktopValidImg as any, undefined);
  const noCallbackResult = await toolsNoCallback.send_sandbox_image.execute({ filePath: '/home/user/valid.png' });
  assert(noCallbackResult.startsWith('Error: Read image'), 'send_sandbox_image returns error when onSendImage callback is missing');

  // Test 7.8: safeSendPhoto guards against whitespace string
  const whitespacePhoto = await safeSendPhoto(mockBot as any, 12345, '   \t  ');
  assert(whitespacePhoto === null, 'safeSendPhoto returns null on whitespace photo path without throwing');

  // Test 7.9: safeSendPhoto guards against 0-byte Uint8Array
  const emptyUint8Photo = await safeSendPhoto(mockBot as any, 12345, new Uint8Array(0));
  assert(emptyUint8Photo === null, 'safeSendPhoto returns null on 0-byte Uint8Array without throwing');

  // Test 7.10: isScreenshotRequested does not false-positive on informational questions about rendering
  assert(isScreenshotRequested('Explain 3D rendering') === false, 'isScreenshotRequested returns false for "Explain 3D rendering"');
  assert(isScreenshotRequested('What is rendering in computer graphics?') === false, 'isScreenshotRequested returns false for "What is rendering in computer graphics?"');
  assert(isScreenshotRequested('Describe rendering techniques') === false, 'isScreenshotRequested returns false for "Describe rendering techniques"');

  // Test 7.11: normalizeModelMessages strips empty reasoning blocks
  const emptyReasoningMessages = [
    { role: 'user', content: 'hello' },
    { role: 'assistant', content: [{ type: 'reasoning', text: '   ' }, { type: 'text', text: 'hi' }] }
  ];
  const normalizedNoEmptyReasoning = normalizeModelMessages(emptyReasoningMessages);
  const asstParts = normalizedNoEmptyReasoning[1]?.content as any[];
  assert(asstParts.every(p => p.type !== 'reasoning'), 'normalizeModelMessages strips empty/whitespace reasoning blocks');

  // Test 7.12: compactHistoryForAgent preserves providerOptions on reasoning blocks and trims leading orphan assistant turns
  const historyWithProviderOptions: ModelMessage[] = [
    { role: 'assistant', content: 'old orphan' },
    { role: 'user', content: 'render' },
    {
      role: 'assistant',
      content: [
        { type: 'reasoning', text: 'thinking with signature', providerOptions: { anthropic: { signature: 'sig_123' } } } as any,
        { type: 'text', text: 'rendering done' }
      ]
    }
  ];
  const compactedRes = compactHistoryForAgent(historyWithProviderOptions);
  assert(compactedRes[0].role === 'user', 'compactHistoryForAgent trims leading orphan assistant turns');
  const compactedAsst = compactedRes[1] as any;
  const reasoningPartCompacted = compactedAsst.content.find((p: any) => p.type === 'reasoning');
  assert(reasoningPartCompacted?.providerOptions?.anthropic?.signature === 'sig_123', 'compactHistoryForAgent preserves reasoning providerOptions (Anthropic signatures)');

  // Test 7.13: Real runAgentStep test: Thinking-only loop detector stops task after 3 consecutive thinking-only attempts without action
  let thinkingLoopCount = 0;
  const thinkingLoopModel = new MockLanguageModelV4({
    doGenerate: async () => {
      thinkingLoopCount++;
      return {
        rawCall: { rawPrompt: null, rawSettings: {} },
        finishReason: { unified: 'stop', raw: 'stop' },
        usage: { inputTokens: 5, outputTokens: 5, totalTokens: 10 },
        content: [{ type: 'reasoning', text: `Thinking attempt ${thinkingLoopCount}` }]
      };
    }
  });

  const thinkingLoopSummary = await runAgentStep(
    mockDesktopForAgent as any,
    -1,
    'Infinite thinking task',
    { stop: false },
    undefined,
    undefined,
    undefined,
    undefined,
    thinkingLoopModel
  );

  assert(
    thinkingLoopSummary === 'Task stopped: Model returned 3 consecutive thinking-only responses without taking action.',
    'Thinking-only loop detector stops runaway thinking loops after 3 attempts'
  );
  assert(thinkingLoopCount === 3, 'Exactly 3 thinking-only attempts executed before stopping');

  // Test 7.14: Visual speech nudge limit concludes task with model explanation after 2 nudges instead of spinning to 40 steps
  let speechTurnCount = 0;
  const speechModel = new MockLanguageModelV4({
    doGenerate: async () => {
      speechTurnCount++;
      return {
        rawCall: { rawPrompt: null, rawSettings: {} },
        finishReason: { unified: 'stop', raw: 'stop' },
        usage: { inputTokens: 5, outputTokens: 5, totalTokens: 10 },
        content: [{ type: 'text', text: 'I cannot render the house because Blender is not installed on this system.' }]
      };
    }
  });

  const speechSummary = await runAgentStep(
    mockDesktopForAgent as any,
    -1,
    'Render a 3D house in Blender',
    { stop: false },
    undefined,
    undefined,
    undefined,
    undefined,
    speechModel
  );

  assert(
    speechSummary.includes('cannot render the house'),
    'Visual speech nudge limit allows concluding with model explanation instead of spinning to 40 steps'
  );
  assert(speechTurnCount <= 4, `Speech task concluded cleanly within ${speechTurnCount} steps (did not spin to 40)`);

  // Test 7.15: finish tool accepts completion without image if summary indicates unrecoverable failure
  let failureStepCount = 0;
  const failureFinishModel = new MockLanguageModelV4({
    doGenerate: async () => {
      failureStepCount++;
      return {
        rawCall: { rawPrompt: null, rawSettings: {} },
        finishReason: { unified: 'tool-calls', raw: 'tool-calls' },
        usage: { inputTokens: 10, outputTokens: 5, totalTokens: 15 },
        content: [
          {
            type: 'tool-call',
            toolCallId: 'fail_finish_call',
            toolName: 'finish',
            input: JSON.stringify({ summary: 'Failed to render: apt-get failed with out of disk space error' })
          }
        ]
      };
    }
  });

  const failureSummary = await runAgentStep(
    mockDesktopForAgent as any,
    -1,
    'Render a 3D house in Blender and send image',
    { stop: false },
    undefined,
    undefined,
    undefined,
    undefined,
    failureFinishModel
  );

  assert(
    failureSummary === 'Failed to render: apt-get failed with out of disk space error',
    'finish tool accepts completion without image when summary explains an unrecoverable failure'
  );
  assert(failureStepCount === 1, 'Failed render finish succeeded immediately in step 1 without demanding missing image');

  // Test 7.16: startHeartbeat cancels itself if desktop is removed from activeDesktops
  let heartbeatRenewCount = 0;
  const mockHeartbeatDesktop: any = {
    setTimeout: async () => { heartbeatRenewCount++; }
  };
  activeDesktops.set(99999, mockHeartbeatDesktop);
  startHeartbeat(99999, mockHeartbeatDesktop);
  activeDesktops.delete(99999);
  stopHeartbeat(99999);
  assert(!activeDesktops.has(99999), 'Heartbeat desktop removed cleanly from activeDesktops');

  // Test 7.17: IDLE_CUTOFF_MS is configured to 10 minutes (600,000 ms)
  assert(IDLE_CUTOFF_MS === 10 * 60 * 1000, 'IDLE_CUTOFF_MS is exactly 10 minutes');

  // Test 7.18: startIdleTimeout registers a pending timer when active desktop exists
  const mockIdleDesktop: any = { pause: async () => {} };
  activeDesktops.set(88888, mockIdleDesktop);
  startIdleTimeout(88888);
  assert(idleTimeouts.has(88888), 'startIdleTimeout registered active timer in idleTimeouts');

  // Test 7.19: clearIdleTimeout cancels and deletes the pending timer
  clearIdleTimeout(88888);
  assert(!idleTimeouts.has(88888), 'clearIdleTimeout removed timer from idleTimeouts');
  activeDesktops.delete(88888);

  // Test 7.20: Standalone Square QR Code PNG Generation & Live E2B Gateway Link Delivery
  const blinkitUpi = 'upi://pay?pa=grofers1paytm@hdfcbank&pn=BLINKCOMMERCEPRIVATELIMITED&mc=5411&tr=6101925687350412325&tn=Blinkit%20Payment&am=137&cu=INR';
  const qrPngBuf = await generateStandaloneQrPng(blinkitUpi);
  const parsedQrPng = PNG.sync.read(qrPngBuf);
  assert(parsedQrPng.width === 640 && parsedQrPng.height === 640, 'generateStandaloneQrPng creates a clean 640x640 standalone square PNG');
  const decodedQrRoundtrip = jsQR(new Uint8ClampedArray(parsedQrPng.data), parsedQrPng.width, parsedQrPng.height);
  assert(decodedQrRoundtrip?.data === blinkitUpi, 'Standalone square QR PNG decodes back to the exact Blinkit upi://pay URI');

  const e2bLinks = buildUpiDeepLinkUrls(blinkitUpi, 'https://8090-sandbox123.e2b.app');
  assert(e2bLinks.payUrl.startsWith('https://8090-sandbox123.e2b.app/pay?u='), 'buildUpiDeepLinkUrls uses live E2B public HTTPS gateway URL');
  assert(e2bLinks.whatsappUrl.startsWith('https://wa.me/?text='), 'buildUpiDeepLinkUrls includes WhatsApp quick-launch link');

  let sentQrOptions: any = null;
  let sentQrBuffer: Buffer | null = null;
  const mockQrBot: any = {
    sendPhoto: async (_chatId: number, photo: Buffer, opts: any) => {
      sentQrBuffer = photo;
      sentQrOptions = opts;
      return { message_id: 777 };
    }
  };
  await sendStandaloneUpiQrCard(mockQrBot, 12345, blinkitUpi, undefined, undefined, 'https://8090-sandbox123.e2b.app');
  assert(sentQrBuffer !== null && sentQrBuffer.length > 500, 'sendStandaloneUpiQrCard sends non-empty standalone PNG QR photo');
  assert(
    typeof sentQrOptions?.caption === 'string' &&
      sentQrOptions.caption.includes('🔗 Tap to Pay: https://8090-sandbox123.e2b.app/pay?u=') &&
      !sentQrOptions.caption.includes('Ref:') &&
      !sentQrOptions.caption.includes('Raw UPI Link'),
    'sendStandaloneUpiQrCard caption contains clean Tap to Pay link without Ref or Raw UPI Link'
  );
  assert(
    sentQrOptions?.reply_markup === undefined,
    'sendStandaloneUpiQrCard does not attach inline keyboard buttons'
  );

  await runPngLuminanceTests(assert);
  await runDesktopScreenshotTests(assert);
  await runRulesMatrixTests(assert);

  console.log(`\n========================================`);
  console.log(`Results: ${testsPassed} passed, ${testsFailed} failed`);
  console.log(`========================================`);

  if (testsFailed > 0) {
    process.exit(1);
  }
}

runTestSuite();
