import { tool } from 'ai';
import { z } from 'zod';
import {
  getAgentNudges,
  syncNudgesWithSupabase,
  upsertAgentNudge,
  toggleAgentNudgeStatus,
  recordAgentNudgeRun,
  deleteAgentNudge,
  getProactiveConfig,
  updateProactiveConfig,
  parseNaturalNudgeSchedule,
  formatWeeklyDaysLabel,
  formatFixedScheduleLabel,
} from '../dashboard_store';

/**
 * Returns AI Agent tools for creating, listing, updating, and deleting
 * daily & weekly repetitive tasks ("Nudges"), fixed-time one-off expiring tasks
 * ("Nudge Schedule"), and managing the 3x/day Proactive Agent Engine.
 */
export function getNudgeTools() {
  return {
    nudge_create_repetitive_task: tool({
      description:
        'Create or update a Daily/Weekly repetitive Nudge OR a Fixed-Time One-Off Expiring Task ("Nudge Schedule", e.g., "2 November at 9pm"). ALWAYS call this tool whenever the user sends a prompt in [NUDGES MODE] or asks you to schedule a daily, weekly, or fixed-date/time task (e.g., "check milk price daily at 8am", "check train availability every Friday at 10am", or "pay electricity bill on 2 November at 9pm"). Fixed-time Nudge Schedule tasks automatically expire and move to Completed Nudge Schedules once completed.',
      inputSchema: z.object({
        id: z
          .string()
          .optional()
          .describe('Optional existing Nudge ID to update.'),
        title: z
          .string()
          .describe(
            'Concise, user-friendly title for the task (e.g., "Morning Amul Milk Order Check", "Weekly Friday IRCTC Check", "Book Diwali Return Ticket").'
          ),
        instruction: z
          .string()
          .describe(
            'Complete, self-contained instruction telling the agent exactly what to do when this nudge or Nudge Schedule runs.'
          ),
        nudgeType: z
          .enum(['recurring', 'one_time'])
          .optional()
          .describe(
            '"recurring" for Daily/Weekly/Weekdays/3x_daily repetitive nudges, or "one_time" for a fixed date & time task ("Nudge Schedule") that expires once completed.'
          ),
        frequency: z
          .enum(['daily', 'weekly', '3x_daily', 'weekdays', 'once'])
          .default('daily')
          .describe(
            'Cadence: "daily" (every day), "weekly" (specific days of the week), "3x_daily" (morning, afternoon, evening), "weekdays" (Mon-Fri), or "once" (fixed date & time Nudge Schedule that expires after completion).'
          ),
        daysOfWeek: z
          .array(z.number().min(0).max(6))
          .optional()
          .describe(
            'For "weekly" nudges: array of weekday numbers where 0=Sun, 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat (e.g. [1, 5] for Mon & Fri).'
          ),
        scheduledAt: z
          .string()
          .optional()
          .describe(
            'For "once" / "one_time" Nudge Schedule tasks: either "YYYY-MM-DDTHH:mm" in IST (e.g., "2026-11-02T21:00") or natural text like "2 November at 9pm".'
          ),
        scheduledDateLabel: z
          .string()
          .optional()
          .describe(
            'Human-readable label for a fixed-time Nudge Schedule task (e.g., "2 Nov 2026 at 9:00 PM IST").'
          ),
        timesOfDay: z
          .array(z.string())
          .optional()
          .describe(
            'Array of 24-hour HH:MM time strings when this task should run (e.g., ["09:00"] for daily/weekly, or ["09:00", "14:00", "20:00"] for 3x_daily).'
          ),
        category: z
          .string()
          .optional()
          .describe(
            'Short category label for the Nudges page (e.g., "Shopping & Reorders", "Travel & IRCTC", "Workspace & Comms", "Nudge Schedule", "Daily Routine", "Weekly Routine").'
          ),
      }),
      execute: async ({
        id,
        title,
        instruction,
        nudgeType,
        frequency,
        daysOfWeek,
        scheduledAt,
        scheduledDateLabel,
        timesOfDay,
        category,
      }) => {
        await syncNudgesWithSupabase().catch(() => {});

        const parsedNatural = parseNaturalNudgeSchedule(`${scheduledAt || ''} ${instruction}`);
        const effectiveOneTime =
          nudgeType === 'one_time' ||
          frequency === 'once' ||
          Boolean(scheduledAt && scheduledAt.trim()) ||
          parsedNatural.nudgeType === 'one_time';

        let resolvedScheduledAt = scheduledAt?.trim();
        let resolvedDateLabel = scheduledDateLabel?.trim();
        if (effectiveOneTime) {
          if (resolvedScheduledAt && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(resolvedScheduledAt)) {
            const p = parseNaturalNudgeSchedule(resolvedScheduledAt);
            if (p.scheduledAt) {
              resolvedScheduledAt = p.scheduledAt;
              resolvedDateLabel = resolvedDateLabel || p.scheduledDateLabel;
            }
          }
          if (!resolvedScheduledAt && parsedNatural.scheduledAt) {
            resolvedScheduledAt = parsedNatural.scheduledAt;
            resolvedDateLabel = resolvedDateLabel || parsedNatural.scheduledDateLabel;
          }
          if (resolvedScheduledAt && !resolvedDateLabel) {
            resolvedDateLabel = formatFixedScheduleLabel(resolvedScheduledAt);
          }
        }

        const effectiveFreq = effectiveOneTime
          ? 'once'
          : frequency === 'weekly' || parsedNatural.frequency === 'weekly'
          ? 'weekly'
          : frequency || parsedNatural.frequency || 'daily';

        const effectiveDays =
          effectiveFreq === 'weekly'
            ? Array.isArray(daysOfWeek) && daysOfWeek.length > 0
              ? daysOfWeek
              : parsedNatural.daysOfWeek || [1]
            : undefined;

        const saved = upsertAgentNudge({
          id,
          title,
          instruction,
          nudgeType: effectiveOneTime ? 'one_time' : 'recurring',
          frequency: effectiveFreq,
          daysOfWeek: effectiveDays,
          scheduledAt: effectiveOneTime ? resolvedScheduledAt : undefined,
          scheduledDateLabel: effectiveOneTime ? resolvedDateLabel : undefined,
          timesOfDay:
            Array.isArray(timesOfDay) && timesOfDay.length > 0
              ? timesOfDay
              : parsedNatural.timesOfDay,
          category:
            category ||
            (effectiveOneTime
              ? 'Nudge Schedule'
              : effectiveFreq === 'weekly'
              ? 'Weekly Routine'
              : 'Daily Routine'),
          status: 'active',
          createdBy: 'agent',
        });

        const scheduleDesc =
          saved.nudgeType === 'one_time'
            ? `Nudge Schedule for ${saved.scheduledDateLabel || saved.scheduledAt || saved.timesOfDay.join(', ')} (expires & moves to Completed Nudge Schedules once done)`
            : saved.frequency === 'weekly'
            ? `weekly nudge (${formatWeeklyDaysLabel(saved.daysOfWeek)} at ${saved.timesOfDay.join(', ')} IST)`
            : `${saved.frequency} nudge at ${saved.timesOfDay.join(', ')} IST`;

        return JSON.stringify(
          {
            ok: true,
            message: `Scheduled ${scheduleDesc}: "${saved.title}". It is now visible on the Nudges page in the left sidebar.`,
            nudge: saved,
          },
          null,
          2
        );
      },
    }),

    nudge_list_tasks: tool({
      description:
        'List all scheduled Daily/Weekly repetitive Nudges, Fixed-Time One-Off Tasks ("Nudge Schedule"), Completed/Expired tasks ("Completed Nudge Schedules"), and the 3×/day Proactive Check-In configuration.',
      inputSchema: z.object({
        statusFilter: z
          .enum(['all', 'active', 'paused', 'completed'])
          .optional()
          .describe('Optional filter by status ("all", "active", "paused", or "completed").'),
      }),
      execute: async ({ statusFilter }) => {
        const all = await syncNudgesWithSupabase();
        const filtered =
          statusFilter && statusFilter !== 'all'
            ? all.filter((n) => n.status === statusFilter)
            : all;
        const proactive = getProactiveConfig();
        return JSON.stringify(
          {
            totalNudges: filtered.length,
            recurringCount: filtered.filter((n) => n.nudgeType !== 'one_time' && n.frequency !== 'once').length,
            activeNudgeSchedulesCount: filtered.filter(
              (n) => (n.nudgeType === 'one_time' || n.frequency === 'once') && n.status !== 'completed'
            ).length,
            completedNudgeSchedulesCount: filtered.filter((n) => n.status === 'completed').length,
            proactiveEngineEnabled: proactive.enabled,
            proactiveDailySlots: proactive.slots,
            nudges: filtered,
          },
          null,
          2
        );
      },
    }),

    nudge_update_or_delete_task: tool({
      description:
        'Pause, resume, complete (expire a fixed-time Nudge Schedule), delete, or toggle a Nudge task or the 3×/day Proactive Check-In mode.',
      inputSchema: z.object({
        action: z
          .enum(['pause', 'resume', 'complete', 'delete', 'enable_proactive', 'disable_proactive'])
          .describe('Action to perform on the nudge task or proactive engine.'),
        idOrTitle: z
          .string()
          .optional()
          .describe('The Nudge ID or title to pause, resume, complete, or delete.'),
      }),
      execute: async ({ action, idOrTitle }) => {
        await syncNudgesWithSupabase().catch(() => {});
        if (action === 'enable_proactive' || action === 'disable_proactive') {
          const updated = updateProactiveConfig({ enabled: action === 'enable_proactive' });
          return JSON.stringify({
            ok: true,
            message: `3×/day Proactive Check-In Engine is now ${updated.enabled ? 'ENABLED' : 'PAUSED'}.`,
            proactiveConfig: updated,
          });
        }

        const target = String(idOrTitle || '').trim();
        if (!target) {
          return JSON.stringify({
            ok: false,
            error: 'Please provide idOrTitle to pause, resume, complete, or delete a nudge.',
          });
        }

        if (action === 'delete') {
          const deleted = deleteAgentNudge(target);
          return JSON.stringify({
            ok: deleted,
            message: deleted
              ? `Deleted nudge "${target}".`
              : `No nudge matching "${target}" was found.`,
            remainingNudges: getAgentNudges().length,
          });
        }

        const all = getAgentNudges();
        const match = all.find(
          (n) =>
            n.id.toLowerCase() === target.toLowerCase() ||
            n.title.toLowerCase().includes(target.toLowerCase())
        );
        if (!match) {
          return JSON.stringify({
            ok: false,
            error: `No nudge matching "${target}" was found.`,
          });
        }

        if (action === 'complete') {
          const completed = recordAgentNudgeRun(
            match.id,
            'Completed and moved to Completed Nudge Schedules.',
            undefined,
            true
          );
          return JSON.stringify({
            ok: true,
            message: `Marked "${match.title}" as completed and moved it to Completed Nudge Schedules.`,
            nudge: completed,
          });
        }

        const updated = toggleAgentNudgeStatus(match.id, action === 'pause' ? 'paused' : 'active');
        return JSON.stringify({
          ok: true,
          message: `Updated nudge "${match.title}" status to ${updated?.status}.`,
          nudge: updated,
        });
      },
    }),
  };
}
