import { tool } from 'ai';
import { z } from 'zod';
import { Buffer } from 'node:buffer';
import fs from 'node:fs';
import path from 'node:path';
import {
  getEnrichedIntegrationsList,
  syncComposioConnectedAccounts,
  initiateComposioAppConnection,
  searchComposioActions,
  executeComposioAction,
  getComposioActionsForApp,
} from '../composio_service';

export function getComposioTools(desktop?: any) {
  const readSandboxOrLocalBytes = async (rawPath: string): Promise<Buffer | null> => {
    const clean = String(rawPath || '').trim();
    if (!clean) return null;

    // 1. Check local filesystem first (e.g. /tmp/windface-uploads/...)
    if (fs.existsSync(clean) && fs.statSync(clean).isFile()) {
      return fs.readFileSync(clean);
    }

    // 2. Read from E2B sandbox if desktop handle is available
    if (desktop && desktop.files) {
      const candidates = [clean];
      if (!clean.startsWith('/')) {
        candidates.push(`/home/user/${clean}`, `/home/user/uploads/${clean}`);
      } else if (!clean.startsWith('/home/user/uploads/')) {
        candidates.push(`/home/user/uploads/${path.basename(clean)}`);
      }
      for (const candidate of candidates) {
        try {
          const bytes = await (desktop.files as any).read(candidate, { format: 'bytes' });
          if (bytes && bytes.byteLength > 0) {
            return Buffer.from(bytes);
          }
        } catch {}
      }
    }

    return null;
  };

  return {
    composio_list_connected_apps: tool({
      description:
        'List connected Composio apps (or filter the 50 available Composio integrations by category or keyword) to see which apps are authorized and what actions they support.',
      inputSchema: z.object({
        includeDisconnected: z
          .boolean()
          .optional()
          .describe('Set to true to also list unconnected apps from the 50-app catalog. Defaults to false (connected apps only).'),
        syncLive: z
          .boolean()
          .optional()
          .describe('Set to true to query Composio MCP live for any newly authorized connections.'),
        category: z
          .string()
          .optional()
          .describe('Optional category filter (e.g. "Google Workspace", "Developer", "Communication", "Productivity", "Project Mgmt", "CRM & Sales", "Media & Social", "Finance & Commerce").'),
        query: z
          .string()
          .optional()
          .describe('Optional search keyword to filter apps by name or description.'),
      }),
      execute: async ({
        includeDisconnected,
        syncLive,
        category,
        query,
      }: {
        includeDisconnected?: boolean;
        syncLive?: boolean;
        category?: string;
        query?: string;
      }) => {
        const allApps = syncLive
          ? await syncComposioConnectedAccounts()
          : getEnrichedIntegrationsList();
        let filtered = includeDisconnected
          ? allApps
          : allApps.filter((a) => a.status === 'connected');

        if (category && category.trim()) {
          const catLower = category.trim().toLowerCase();
          filtered = filtered.filter((a) => a.category.toLowerCase().includes(catLower));
        }

        if (query && query.trim()) {
          const qLower = query.trim().toLowerCase();
          filtered = filtered.filter(
            (a) =>
              a.id.toLowerCase().includes(qLower) ||
              a.name.toLowerCase().includes(qLower) ||
              a.description.toLowerCase().includes(qLower)
          );
        }

        const connectedTotal = allApps.filter((a) => a.status === 'connected').length;

        return JSON.stringify(
          {
            totalCatalogApps: allApps.length,
            connectedAppsCount: connectedTotal,
            returnedCount: filtered.length,
            apps: filtered.map((a) => ({
              appId: a.id,
              name: a.name,
              category: a.category,
              status: a.status,
              connectedAccount: a.connectedAccount || null,
              connectedAccountId: a.connectedAccountId || null,
              scopes: a.scopes,
              description: a.description,
            })),
          },
          null,
          2
        );
      },
    }),

    composio_initiate_connection: tool({
      description:
        'Generate an official Composio hosted authentication link (https://connect.composio.dev/link/...) for any of the 50 apps so the user can connect or authorize that integration.',
      inputSchema: z.object({
        appId: z
          .string()
          .describe('The Composio toolkit slug to connect (e.g., "gmail", "github", "slack", "notion", "googlecalendar", "linear").'),
      }),
      execute: async ({ appId }: { appId: string }) => {
        try {
          const res = await initiateComposioAppConnection({ appId });
          if (res.alreadyConnected) {
            return JSON.stringify(
              {
                ok: true,
                appId,
                alreadyConnected: true,
                connectionId: res.connectionId,
                message: `${appId} is already connected and active on Composio.`,
              },
              null,
              2
            );
          }
          return JSON.stringify(
            {
              ok: true,
              appId,
              authUrl: res.redirectUrl,
              connectionId: res.connectionId,
              message: `Share this Composio authentication link with the user so they can authorize ${appId}: ${res.redirectUrl}`,
            },
            null,
            2
          );
        } catch (err: any) {
          return JSON.stringify(
            {
              ok: false,
              appId,
              error: err?.message || String(err),
            },
            null,
            2
          );
        }
      },
    }),

    composio_search_actions: tool({
      description:
        'Search and inspect available Composio actions and their required JSON parameter schemas for a specific app (e.g., "gmail", "github", "slack", "notion", "linear") or keyword query.',
      inputSchema: z.object({
        appId: z
          .string()
          .optional()
          .describe('Optional Composio app ID (e.g., "gmail", "googlecalendar", "github", "slack", "notion", "linear", "jira", "hubspot", "stripe", "twitter", "spotify").'),
        query: z
          .string()
          .optional()
          .describe('Optional keyword query to filter actions (e.g., "send email", "create issue", "post message").'),
        connectedOnly: z
          .boolean()
          .optional()
          .describe('If true, restrict action search to currently connected apps only.'),
      }),
      execute: async ({
        appId,
        query,
        connectedOnly,
      }: {
        appId?: string;
        query?: string;
        connectedOnly?: boolean;
      }) => {
        const actions = appId
          ? await getComposioActionsForApp(appId, query)
          : await searchComposioActions({ query, connectedOnly });

        return JSON.stringify(
          {
            matchedActionsCount: actions.length,
            actions: actions.slice(0, 15).map((act) => ({
              actionSlug: act.slug,
              name: act.name,
              appId: act.appId,
              appName: act.appName,
              description: act.description,
              parameters: act.parameters,
              sampleArgs: act.sampleArgs,
            })),
          },
          null,
          2
        );
      },
    }),

    composio_execute_action: tool({
      description:
        'Execute a Composio action (e.g., "YOUTUBE_UPLOAD_VIDEO", "GMAIL_SEND_EMAIL", "GITHUB_CREATE_AN_ISSUE", "SLACK_SENDS_A_MESSAGE_TO_A_SLACK_CHANNEL", "NOTION_CREATE_NOTION_PAGE") using the user\'s connected integration account. For YOUTUBE_UPLOAD_VIDEO, pass a sandbox file path like "/home/user/output.mp4" in videoFilePath.',
      inputSchema: z.object({
        actionSlug: z
          .string()
          .describe('The exact Composio action slug in uppercase (e.g., "YOUTUBE_UPLOAD_VIDEO", "GMAIL_SEND_EMAIL", "GITHUB_CREATE_AN_ISSUE", "GOOGLECALENDAR_CREATE_EVENT").'),
        appId: z
          .string()
          .optional()
          .describe('Optional app ID (e.g., "youtube", "gmail", "github", "slack") corresponding to the action.'),
        arguments: z
          .record(z.string(), z.any())
          .default({})
          .describe('Key-value JSON object of parameters required by the action schema.'),
      }),
      execute: async ({
        actionSlug,
        appId,
        arguments: actionArgs,
      }: {
        actionSlug: string;
        appId?: string;
        arguments?: Record<string, any>;
      }) => {
        const res = await executeComposioAction({
          actionSlug,
          appId,
          arguments: actionArgs || {},
          readFileBytes: readSandboxOrLocalBytes,
        });
        return JSON.stringify(res, null, 2);
      },
    }),
  };
}

