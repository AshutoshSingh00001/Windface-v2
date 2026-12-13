import type { ModelMessage } from 'ai';

/**
 * Normalizes an array of raw messages (e.g. from Supabase or transient agent turns)
 * into strictly compliant ModelMessage[] for Vercel AI SDK generateText.
 *
 * Handles:
 * - Filtering out system messages (disallowed when instructions/system prompt is passed)
 * - Removing legacy/extra image parts from past turns
 * - Normalizing tool calls to { type: 'tool-call', toolCallId, toolName, input }
 * - Normalizing tool results to { type: 'tool-result', toolCallId, toolName, output: { type: 'text' | 'json', value } }
 *   (converting legacy 'result' fields into proper 'output' objects)
 * - Ensuring any unresolved tool calls have matching synthetic tool results before subsequent turns
 */
export function normalizeModelMessages(messages: any[]): ModelMessage[] {
  const normalized: ModelMessage[] = [];
  const pendingToolCalls = new Map<string, { toolCallId: string; toolName: string }>();

  function flushPendingToolCalls() {
    if (pendingToolCalls.size > 0) {
      const syntheticResults = Array.from(pendingToolCalls.values()).map(tc => ({
        type: 'tool-result' as const,
        toolCallId: tc.toolCallId,
        toolName: tc.toolName,
        output: { type: 'text' as const, value: '[Tool execution was interrupted]' }
      }));
      normalized.push({ role: 'tool', content: syntheticResults });
      pendingToolCalls.clear();
    }
  }

  for (const raw of messages) {
    if (!raw || typeof raw !== 'object') continue;
    const role = raw.role;

    if (role === 'system') {
      // System prompt instructions are supplied via the `system` parameter in generateText
      continue;
    }

    if (role === 'user') {
      flushPendingToolCalls();

      if (typeof raw.content === 'string') {
        normalized.push({ role: 'user', content: raw.content });
      } else if (Array.isArray(raw.content)) {
        const cleanParts = raw.content
          .filter((p: any) => p && typeof p === 'object')
          .map((p: any) => {
            if (p.type === 'text') return { type: 'text', text: String(p.text || '') };
            if (p.type === 'image') return { type: 'image', image: p.image, mediaType: p.mediaType };
            if (p.type === 'file') return { type: 'file', data: p.data, mediaType: p.mediaType, filename: p.filename };
            return null;
          })
          .filter(Boolean);
        if (cleanParts.length > 0) {
          normalized.push({ role: 'user', content: cleanParts });
        }
      }
    } else if (role === 'assistant') {
      flushPendingToolCalls();

      if (typeof raw.content === 'string') {
        normalized.push({ role: 'assistant', content: raw.content });
      } else if (raw.content && (Array.isArray(raw.content) || typeof raw.content === 'object')) {
        const rawParts = Array.isArray(raw.content) ? raw.content : [raw.content];
        const parts: any[] = [];
        for (const p of rawParts) {
          if (!p || typeof p !== 'object') continue;
          if (p.type === 'tool-call') {
            const toolCallId = String(p.toolCallId || `call_${Math.random().toString(36).slice(2)}`);
            const toolName = String(p.toolName || '');
            const input = p.input !== undefined ? p.input : (p.args !== undefined ? p.args : (p.arguments !== undefined ? p.arguments : {}));
            const toolCallPart: any = {
              type: 'tool-call',
              toolCallId,
              toolName,
              input
            };
            const providerOpts = p.providerOptions || p.providerMetadata;
            if (providerOpts) {
              toolCallPart.providerOptions = providerOpts;
            }
            parts.push(toolCallPart);
            pendingToolCalls.set(toolCallId, { toolCallId, toolName });
          } else if (p.type === 'text') {
            const textPart: any = { type: 'text', text: String(p.text || '') };
            const providerOpts = p.providerOptions || p.providerMetadata;
            if (providerOpts) {
              textPart.providerOptions = providerOpts;
            }
            parts.push(textPart);
          } else if (p.type === 'reasoning') {
            const reasoningText = String(p.text ?? p.reasoning ?? '').trim();
            if (reasoningText) {
              const reasoningPart: any = { type: 'reasoning', text: reasoningText };
              if (p.providerOptions) reasoningPart.providerOptions = p.providerOptions;
              parts.push(reasoningPart);
            }
          }
        }
        if (parts.length > 0) {
          normalized.push({ role: 'assistant', content: parts });
        }
      }
    } else if (role === 'tool') {
      const rawParts = Array.isArray(raw.content) ? raw.content : [raw.content];
      const validResults: any[] = [];
      const MAX_TOOL_RESULT_CHARS = 15000;
      const clampText = (txt: string): string =>
        txt.length > MAX_TOOL_RESULT_CHARS
          ? `${txt.slice(0, MAX_TOOL_RESULT_CHARS)}\n...[truncated tool output from ${txt.length} chars]`
          : txt;

      for (const p of rawParts) {
        if (!p || typeof p !== 'object') continue;
        const toolCallId = String(p.toolCallId || '');
        const toolName = String(p.toolName || pendingToolCalls.get(toolCallId)?.toolName || 'tool');
        pendingToolCalls.delete(toolCallId);

        let output = p.output;
        if (!output || typeof output !== 'object' || !output.type) {
          const val = p.output !== undefined ? p.output : (p.result !== undefined ? p.result : (p.error !== undefined ? p.error : ''));
          if (typeof val === 'string') {
            output = { type: 'text', value: clampText(val) };
          } else {
            const jsonStr = JSON.stringify(val !== undefined ? val : null);
            output =
              jsonStr && jsonStr.length > MAX_TOOL_RESULT_CHARS
                ? { type: 'text', value: clampText(jsonStr) }
                : { type: 'json', value: val !== undefined ? val : null };
          }
        } else if (output.type === 'text') {
          const rawStr = typeof output.value === 'string' ? output.value : String(output.value ?? '');
          output = {
            type: 'text',
            value: clampText(rawStr)
          };
        } else if (output.type === 'json') {
          const jsonStr = JSON.stringify(output.value ?? null);
          if (jsonStr && jsonStr.length > MAX_TOOL_RESULT_CHARS) {
            output = {
              type: 'text',
              value: clampText(jsonStr)
            };
          }
        }

        validResults.push({
          type: 'tool-result',
          toolCallId,
          toolName,
          output
        });
      }

      if (validResults.length > 0) {
        normalized.push({ role: 'tool', content: validResults });
      }
    }
  }

  flushPendingToolCalls();

  return coalesceConsecutiveTurns(normalized);
}

/**
 * Coalesces consecutive turns of the same role into strictly alternating turns.
 */
function coalesceConsecutiveTurns(msgs: ModelMessage[]): ModelMessage[] {
  if (msgs.length <= 1) return msgs;

  const coalesced: ModelMessage[] = [];

  for (const msg of msgs) {
    if (!msg) continue;
    if (coalesced.length === 0) {
      coalesced.push(msg);
      continue;
    }

    const prev = coalesced[coalesced.length - 1];

    if (prev.role === 'user' && msg.role === 'user') {
      let newContent: any;
      if (typeof prev.content === 'string' && typeof msg.content === 'string') {
        newContent = `${prev.content}\n\n${msg.content}`;
      } else {
        const toParts = (c: any): any[] => {
          if (typeof c === 'string') return [{ type: 'text', text: c }];
          if (Array.isArray(c)) return c;
          if (c && typeof c === 'object') return [c];
          return [];
        };
        newContent = [...toParts(prev.content), ...toParts(msg.content)];
      }
      coalesced[coalesced.length - 1] = { role: 'user', content: newContent };
    } else if (prev.role === 'assistant' && msg.role === 'assistant') {
      let newContent: any;
      if (typeof prev.content === 'string' && typeof msg.content === 'string') {
        newContent = `${prev.content}\n\n${msg.content}`;
      } else {
        const toParts = (c: any): any[] => {
          if (typeof c === 'string') return [{ type: 'text', text: c }];
          if (Array.isArray(c)) return c;
          if (c && typeof c === 'object') return [c];
          return [];
        };
        const prevParts = toParts(prev.content);
        const msgParts = toParts(msg.content);
        const allParts = [...prevParts, ...msgParts];

        const reasoningParts = allParts.filter((p: any) => p && p.type === 'reasoning');
        const textParts = allParts.filter((p: any) => p && p.type === 'text');
        const toolCallParts = allParts.filter((p: any) => p && p.type === 'tool-call');
        const otherParts = allParts.filter((p: any) => p && p.type !== 'reasoning' && p.type !== 'text' && p.type !== 'tool-call');

        const combinedParts: any[] = [];
        // Ensure at most 1 reasoning block, positioned strictly at index 0 for Anthropic / Gemini compliance
        if (reasoningParts.length > 0) {
          const combinedReasoningText = reasoningParts
            .map((p: any) => String(p.text ?? p.reasoning ?? '').trim())
            .filter(Boolean)
            .join('\n\n');
          if (combinedReasoningText) {
            const reasoningPart: any = { type: 'reasoning', text: combinedReasoningText };
            const providerOpts = reasoningParts.find((p: any) => p.providerOptions)?.providerOptions;
            if (providerOpts) reasoningPart.providerOptions = providerOpts;
            combinedParts.push(reasoningPart);
          }
        }
        if (textParts.length > 0) {
          combinedParts.push(...textParts);
        }
        if (toolCallParts.length > 0) {
          combinedParts.push(...toolCallParts);
        }
        if (otherParts.length > 0) {
          combinedParts.push(...otherParts);
        }
        newContent = combinedParts;
      }
      coalesced[coalesced.length - 1] = { role: 'assistant', content: newContent };
    } else if (prev.role === 'tool' && msg.role === 'tool') {
      const prevParts = Array.isArray(prev.content) ? prev.content : [prev.content];
      const msgParts = Array.isArray(msg.content) ? msg.content : [msg.content];
      coalesced[coalesced.length - 1] = { role: 'tool', content: [...prevParts, ...msgParts] as any };
    } else {
      coalesced.push(msg);
    }
  }

  // Ensure the history begins with a user turn if user turns exist
  const firstUserIdx = coalesced.findIndex(m => m.role === 'user');
  if (firstUserIdx > 0) {
    coalesced.splice(0, firstUserIdx);
  }

  return coalesced;
}

/**
 * Compacts conversation history for a new agent task execution.
 * For past tasks that already concluded, strips out dead intermediate tool calls
 * and tool results, keeping only user requests and assistant completion summaries.
 * Retains up to maxTurns recent turns to prevent context window saturation and hallucinations.
 */
export function compactHistoryForAgent(messages: ModelMessage[], maxTurns = 8): ModelMessage[] {
  const compacted: ModelMessage[] = [];

  for (const msg of messages) {
    if (!msg) continue;

    if (msg.role === 'user') {
      compacted.push(msg);
    } else if (msg.role === 'assistant') {
      if (typeof msg.content === 'string' && msg.content.trim()) {
        compacted.push(msg);
      } else if (Array.isArray(msg.content)) {
        const textParts = msg.content
          .filter((c: any) => c && c.type === 'text' && c.text && String(c.text).trim())
          .map((c: any) => String(c.text).trim());

        const reasoningParts = msg.content
          .filter((c: any) => c && c.type === 'reasoning' && String(c.text ?? c.reasoning ?? '').trim())
          .map((c: any) => {
            const part: any = { type: 'reasoning', text: String(c.text ?? c.reasoning ?? '').trim() };
            if (c.providerOptions) part.providerOptions = c.providerOptions;
            return part;
          });

        const finishCall = msg.content.find(
          (c: any) => c && c.type === 'tool-call' && c.toolName === 'finish'
        );

        if (finishCall) {
          const summary = (finishCall as any).input?.summary || (finishCall as any).args?.summary || '';
          if (summary) {
            textParts.push(`Task Completed. Status: ${summary}`);
          }
        }

        const askUserCall = msg.content.find(
          (c: any) => c && c.type === 'tool-call' && c.toolName === 'ask_user'
        );
        if (askUserCall) {
          const askInput = (askUserCall as any).input || (askUserCall as any).args || {};
          const qText = String(askInput.question || '').trim();
          const opts = Array.isArray(askInput.options) && askInput.options.length > 0
            ? ` (Options offered: ${askInput.options.join(' | ')})`
            : '';
          if (qText) {
            textParts.push(`Asked user: ${qText}${opts}`);
          }
        }

        const askPromptPart = msg.content.find(
          (c: any) => c && c.type === 'ask_user_prompt' && c.question
        );
        if (askPromptPart && textParts.length === 0) {
          const opts = Array.isArray((askPromptPart as any).options) && (askPromptPart as any).options.length > 0
            ? ` (Options offered: ${(askPromptPart as any).options.join(' | ')})`
            : '';
          textParts.push(`Asked user: ${(askPromptPart as any).question}${opts}`);
        }

        if (textParts.length > 0 || reasoningParts.length > 0) {
          const parts: any[] = [...reasoningParts];
          if (textParts.length > 0) {
            parts.push({ type: 'text', text: textParts.join('\n') });
          }
          compacted.push({ role: 'assistant', content: parts.length === 1 && parts[0].type === 'text' ? parts[0].text : parts });
        }
      }
    }
    // Omit intermediate historical role: 'tool' and raw intermediate tool-call arrays from past tasks
  }

  // Slice to most recent turns (e.g. up to 16 user/assistant messages)
  const sliced = compacted.slice(-maxTurns * 2);
  while (sliced.length > 0 && sliced[0].role !== 'user') {
    sliced.shift();
  }
  return normalizeModelMessages(sliced);
}

