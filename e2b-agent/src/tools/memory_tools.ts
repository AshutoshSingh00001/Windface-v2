import { tool } from 'ai';
import { z } from 'zod';
import { appendAgentMemoryFact, getAgentMemory } from '../dashboard_store';

export function getMemoryTools() {
  return {
    memory_save_fact: tool({
      description:
        "Save or update a persistent fact in the user's Agent Memory (editable in Dashboard -> Memory & data). Use this whenever the user shares their personal profile details, residential or delivery address, phone/mobile number, email address, or standing preferences/rules so Windface remembers them across future chats without re-asking.",
      inputSchema: z.object({
        fact: z
          .string()
          .min(2)
          .describe(
            'A concise single-line memory entry (e.g., "Delivery address: 12B MG Road, Bengaluru, Karnataka 560001", "Personal profile: Ashutosh Singh (Male); Residential address: ...", or "User\'s login phone number: 9876543210").'
          ),
      }),
      execute: async ({ fact }) => {
        const cleaned = String(fact || '').trim();
        if (!cleaned) {
          return 'Skipped saving empty memory entry.';
        }
        const updated = appendAgentMemoryFact(cleaned);
        return `Saved to Persistent Agent Memory: "${cleaned}". Total memory length: ${updated.content.length} chars.`;
      },
    }),

    memory_read: tool({
      description:
        "Read the user's current Persistent Agent Memory (containing saved personal profile, delivery/residential addresses, phone numbers, email addresses, and standing preferences).",
      inputSchema: z.object({}),
      execute: async () => {
        const mem = getAgentMemory();
        const trimmed = (mem.content || '').trim();
        if (!trimmed) {
          return 'Persistent Agent Memory is currently empty.';
        }
        return `Current Persistent Agent Memory:\n${trimmed}`;
      },
    }),
  };
}
