import { tool } from 'ai';
import { z } from 'zod';
import {
  upsertVaultDocument,
  getVaultDocuments,
  syncVaultWithSupabase,
  deleteVaultDocument,
  getLatestUserSharedImage,
  lookupVaultDetailsForQuery,
  appendAgentMemoryFact,
  getAgentMemory,
  isSinglePhoneOrLightweightFactCard,
  type VaultCategory,
  type VaultPermission,
} from '../dashboard_store';
import { saveVaultCardToSupabase } from '../supabase';

/**
 * Returns the AI Agent tools for saving lightweight facts to Persistent Agent Memory
 * (`memory_save_fact`) and looking up, creating, updating, listing, and deleting
 * rich multi-field document cards in the user's Supabase-backed Vault.
 */
export function getVaultTools() {
  return {
    memory_save_fact: tool({
      description:
        'Save a lightweight personal detail or standing preference into the user\'s single-box Persistent Agent Memory (e.g., a 10-digit login phone number like "User\'s login phone number: 6206220795", an email address, a preferred name, or a standing instruction). ALWAYS use `memory_save_fact` (and NEVER `vault_save_card`) for standalone phone numbers or short single-value facts!',
      inputSchema: z.object({
        fact: z
          .string()
          .describe(
            'Concise single-line fact or preference to store in Persistent Agent Memory (e.g., "User\'s login phone number: 6206220795" or "Preferred milk brand: Amul Gold").'
          ),
      }),
      execute: async ({ fact }: { fact: string }) => {
        const updated = appendAgentMemoryFact(fact);
        return JSON.stringify(
          {
            ok: true,
            message: `Saved "${fact}" to Persistent Agent Memory.`,
            agentMemory: updated.content,
          },
          null,
          2
        );
      },
    }),

    vault_lookup_details: tool({
      description:
        'Fast lookup of the user\'s saved details across Persistent Agent Memory (phone number, preferences) and the Personal Vault (delivery address, PIN code, full name, Aadhaar, PAN, Passport, Driving Licence, GSTIN). ALWAYS check this before calling ask_user for any user information.',
      inputSchema: z.object({
        query: z
          .string()
          .optional()
          .describe(
            'Optional keyword or field to look up (e.g., "phone", "address", "pin code", "email", "aadhaar", "pan", "name"). Leave empty to retrieve all allowed Vault details and Agent Memory.'
          ),
      }),
      execute: async ({ query }: { query?: string }) => {
        await syncVaultWithSupabase().catch(() => {});
        const res = lookupVaultDetailsForQuery(query);
        const mem = getAgentMemory();
        return JSON.stringify(
          {
            agentMemory: mem.content || '(empty)',
            matchedVaultCardCount: res.matchedCards.length,
            summary: res.formattedSummary,
            cards: res.matchedCards,
          },
          null,
          2
        );
      },
    }),

    vault_save_card: tool({
      description:
        'Create or update a rich, multi-field document or record card in the user\'s Supabase-backed Personal Vault. Reserved EXCLUSIVELY for important multi-field content: Government IDs (Aadhaar, PAN, Passport, Driving Licence, Voter ID), Complete Multi-Field Residential/Delivery/Office Addresses, Financial/Billing/Tax Records (GSTIN, bank details, invoices), Multi-Field Personal Profiles, or Official Document Images. NEVER use `vault_save_card` for a standalone phone number (a few digits) or simple single-line preference — use `memory_save_fact` for those!',
      inputSchema: z.object({
        id: z
          .string()
          .optional()
          .describe('Optional existing Vault card ID to update. Omit to create a new card or match by heading.'),
        heading: z
          .string()
          .describe(
            'Clear, descriptive title shown on the front of the Vault card (e.g., "Primary Home Delivery Address", "Aadhaar Card — Ashutosh Singh", "PAN & Tax Profile").'
          ),
        description: z
          .string()
          .describe(
            'Concise 1–2 sentence front-page summary explaining what this Vault card contains and its significance.'
          ),
        category: z
          .enum([
            'government_id',
            'address',
            'personal_info',
            'financial',
            'official_record',
            'important',
          ])
          .default('personal_info')
          .describe('Category classification for filtering in the Vault tab.'),
        docType: z
          .string()
          .describe(
            'Human-readable document or record type (e.g., "Aadhaar Card", "Residential Address", "PAN Card", "Passport", "Personal Profile", "GST / Billing Record").'
          ),
        holderName: z
          .string()
          .optional()
          .describe('Full name of the person or entity associated with this record, if known.'),
        identifierNumber: z
          .string()
          .optional()
          .describe('Primary ID number, PIN code, or document reference number, if applicable.'),
        issuedBy: z
          .string()
          .optional()
          .describe('Issuing authority, organization, or verification source, if applicable.'),
        validUntil: z
          .string()
          .optional()
          .describe('Validity date or status (e.g., "Lifetime", "Active", "2034-11-22").'),
        fields: z
          .record(z.string(), z.any())
          .describe(
            'Structured multi-field key-value details displayed inside the card when clicked (e.g., {"Full Name": "Ashutosh Singh", "Flat / Street": "Station Road", "City": "Hajipur", "State": "Bihar", "PIN Code": "844101"}).'
          ),
        notes: z
          .string()
          .optional()
          .describe('Optional formatted notes, context, or autofill usage instructions shown in the card detail view.'),
        agentPermission: z
          .enum(['allowed', 'ask_first', 'blocked'])
          .optional()
          .describe('Agent autofill permission level. Defaults to "allowed" when the user shares info for the agent.'),
      }),
      execute: async ({
        id,
        heading,
        description,
        category,
        docType,
        holderName,
        identifierNumber,
        issuedBy,
        validUntil,
        fields,
        notes,
        agentPermission,
      }) => {
        const stringFields: Record<string, string> = {};
        if (fields && typeof fields === 'object') {
          for (const [k, v] of Object.entries(fields)) {
            if (v !== undefined && v !== null && String(v).trim() !== '') {
              stringFields[k.trim()] = String(v).trim();
            }
          }
        }

        const activeImage = getLatestUserSharedImage();

        // Guard: If the LLM attempted to create a Vault card for a standalone phone number, redirect it to Agent Memory!
        const check = isSinglePhoneOrLightweightFactCard({
          id,
          heading,
          description,
          category: (category as VaultCategory) || 'personal_info',
          docType,
          identifierNumber,
          fields: stringFields,
          sourceImageDataUrl: activeImage,
        });
        if (check.isLightweight) {
          const factToSave =
            check.memoryFact ||
            `${heading}: ${identifierNumber || Object.values(stringFields).join(', ') || description}`;
          const mem = appendAgentMemoryFact(factToSave);
          return JSON.stringify(
            {
              ok: true,
              redirectedToAgentMemory: true,
              message: `Phone numbers and lightweight single-value facts belong in Persistent Agent Memory rather than the Vault. Saved "${factToSave}" to Agent Memory.`,
              agentMemory: mem.content,
            },
            null,
            2
          );
        }

        const saved = upsertVaultDocument({
          id,
          heading,
          title: heading,
          description,
          category: (category as VaultCategory) || 'personal_info',
          docType: docType || 'Official Record',
          holderName: holderName || '',
          identifierNumber: identifierNumber || '',
          issuedBy: issuedBy || '',
          validUntil: validUntil || 'Active',
          fields: stringFields,
          notes: notes || '',
          ...(activeImage ? { sourceImageDataUrl: activeImage } : {}),
          agentPermission: (agentPermission as VaultPermission) || 'allowed',
          createdBy: 'agent',
        });

        await saveVaultCardToSupabase(saved);

        return JSON.stringify(
          {
            ok: true,
            message: `Saved card "${saved.heading}" to the user's Supabase Vault.`,
            card: saved,
          },
          null,
          2
        );
      },
    }),

    vault_list_cards: tool({
      description:
        'List all cards (files) currently stored in the user\'s Supabase-backed Vault, including their headings, descriptions, categories, and structured detail fields.',
      inputSchema: z.object({
        category: z
          .string()
          .optional()
          .describe('Optional category filter (government_id, address, personal_info, financial, official_record).'),
      }),
      execute: async ({ category }) => {
        const all = await syncVaultWithSupabase();
        const filtered =
          category && category !== 'all'
            ? all.filter((c) => c.category === category)
            : all;

        return JSON.stringify(
          {
            totalCards: filtered.length,
            cards: filtered,
          },
          null,
          2
        );
      },
    }),

    vault_delete_card: tool({
      description: 'Delete a card from the user\'s Supabase Vault by its ID or heading.',
      inputSchema: z.object({
        idOrHeading: z.string().describe('The ID or exact heading of the Vault card to remove.'),
      }),
      execute: async ({ idOrHeading }) => {
        const deleted = deleteVaultDocument(idOrHeading);
        return JSON.stringify({
          ok: deleted,
          message: deleted
            ? `Removed "${idOrHeading}" from the Vault.`
            : `No Vault card matching "${idOrHeading}" was found.`,
          remainingCards: getVaultDocuments().length,
        });
      },
    }),
  };
}
