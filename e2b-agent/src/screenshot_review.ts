import { generateText } from 'ai';
import { getLlmCandidateModels } from './llm_provider';

export interface ScreenshotReviewContext {
  task?: string;
  url?: string;
  source: 'browser' | 'desktop';
  mimeType?: 'image/jpeg' | 'image/png';
}

export interface ScreenshotReviewResult {
  approved: boolean;
  reason: string;
  retryableByWaiting: boolean;
  suggestedAction: string;
  skipped?: boolean;
}

/**
 * Uses the fast multimodal vision model to inspect a screenshot BEFORE delivering
 * it to the user, blocking blank, still-loading, broken, error, or raw desktop-frame
 * web captures so only clean, ready views reach the user.
 */
export async function reviewScreenshotBeforeDelivery(
  buffer: Buffer,
  context: ScreenshotReviewContext
): Promise<ScreenshotReviewResult> {
  if (!buffer || buffer.length < 1024) {
    return {
      approved: false,
      reason: 'Captured screenshot buffer is empty or corrupted.',
      retryableByWaiting: true,
      suggestedAction: 'Wait 2 seconds for the page to finish rendering, then call browser_screenshot again.',
    };
  }

  const mimeType = context.mimeType || (buffer[0] === 0xff && buffer[1] === 0xd8 ? 'image/jpeg' : 'image/png');
  const base64Image = buffer.toString('base64');
  const taskLine = context.task ? `User request: "${context.task.slice(0, 240)}"` : 'User requested a screenshot.';
  const urlLine = context.url ? `Current URL: ${context.url}` : '';
  const userExplicitlyAskedForError = /\b(?:error|blank|captcha|blocked|cloudflare|bug|broken|debug)\b/i.test(
    context.task || ''
  );

  const reviewPrompt = `You are a strict visual quality gate reviewing a screenshot BEFORE it is sent to the user.
${taskLine}
${urlLine}
Capture source: ${context.source === 'browser' ? 'Direct browser viewport' : 'Linux desktop'}

Decide whether this screenshot is CLEAN and READY to send to the user.

REJECT (approved: false) if ANY of these are true:
1. Blank white, blank black, or mostly empty screen with no real rendered content.
2. Still loading: visible browser tab loading spinner, blank page mid-redirect, "Loading..." spinner, or skeleton/shimmer placeholders only with no loaded text/images.
3. Error / block page: browser error (ERR_*, chrome-error, "This site can't be reached"), 404 Page Not Found, Cloudflare "Just a moment..." / "Verify you are human" / CAPTCHA / Access Denied wall${userExplicitlyAskedForError ? ' (UNLESS this matches what the user specifically asked to inspect)' : ''}.
4. Raw desktop browser frame for a web page request: shows Linux XFCE panel ("Applications"), Chrome address bar, or "--no-sandbox" banner while the page inside is blank/loading or cut off.
5. Blocking app-download modal or ultra-tall broken strip: a huge "Download the app" / "Open in app" / login interstitial covering and dimming the main screen (tell the agent to click the close X or "Continue on web" button first), OR a super-tall skinny strip with a giant empty white void / skeleton loaders filling the bottom half.

APPROVE (approved: true) if:
- Real, legible website/app UI, products, text, media, or render content is visibly painted and matches what the user asked to see (minor cookie bars or normal site popups are fine if the main page content is clearly visible).

Respond ONLY with valid JSON (no markdown fences):
{"approved":true|false,"reason":"brief 1-sentence reason","retryableByWaiting":true|false,"suggestedAction":"what to do next if rejected, or empty string if approved"}`;

  const rawCandidates = getLlmCandidateModels('router', 'low');
  if (!rawCandidates || rawCandidates.length === 0) {
    return {
      approved: true,
      reason: 'No vision model configured; skipping visual gate.',
      retryableByWaiting: false,
      suggestedAction: '',
      skipped: true,
    };
  }

  // Prefer fast lightweight non-thinking models first so screenshot review finishes in ~1-2s
  const fastScore = (id: string): number => {
    const lower = id.toLowerCase();
    if (lower.includes('flash-lite')) return 0;
    if (lower.includes('flash')) return 1;
    return 2;
  };
  const candidates = [...rawCandidates].sort((a, b) => fastScore(a.id) - fastScore(b.id));

  for (let i = 0; i < Math.min(candidates.length, 2); i++) {
    const candidate = candidates[i];
    try {
      const generateOpts: any = {
        model: candidate.instance,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: reviewPrompt },
              { type: 'image', image: base64Image, mediaType: mimeType },
            ],
          },
        ],
        maxOutputTokens: 256,
        maxRetries: 0,
        abortSignal: AbortSignal.timeout(5000),
      };
      if (candidate.providerOptions && !candidate.id.toLowerCase().includes('flash')) {
        generateOpts.providerOptions = candidate.providerOptions;
      }

      const res = await generateText(generateOpts);
      const rawText = String(res?.text || '').trim();
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        try {
          const parsed = JSON.parse(jsonMatch[0]);
          if (typeof parsed.approved === 'boolean') {
            return {
              approved: parsed.approved,
              reason: String(parsed.reason || (parsed.approved ? 'Clean rendered view.' : 'Unclean screenshot.')).trim(),
              retryableByWaiting: Boolean(parsed.retryableByWaiting),
              suggestedAction: String(parsed.suggestedAction || '').trim(),
            };
          }
        } catch {}
      }
      // Fallback parser if model output was truncated or slightly non-strict JSON
      const approvedMatch = rawText.match(/"approved"\s*:\s*(true|false)/i);
      const reasonMatch = rawText.match(/"reason"\s*:\s*"([^"]+)/i);
      const retryMatch = rawText.match(/"retryableByWaiting"\s*:\s*(true|false)/i);
      const actionMatch = rawText.match(/"suggestedAction"\s*:\s*"([^"]+)/i);
      if (approvedMatch) {
        const isApproved = approvedMatch[1].toLowerCase() === 'true';
        return {
          approved: isApproved,
          reason: (reasonMatch?.[1] || (isApproved ? 'Clean rendered view.' : 'Unclean screenshot.')).trim(),
          retryableByWaiting: retryMatch ? retryMatch[1].toLowerCase() === 'true' : !isApproved,
          suggestedAction: (actionMatch?.[1] || (isApproved ? '' : 'Wait for the page to finish loading or fix the page view, then call browser_screenshot again.')).trim(),
        };
      }
      const looksRejected = /\b(?:reject|blank|loading|empty|white\s+screen|spinner|blocked|404|error\s+page)\b/i.test(rawText) &&
        !/\bapproved\s*[:=]\s*true\b/i.test(rawText);
      return {
        approved: !looksRejected,
        reason: rawText.slice(0, 180) || 'Visual review completed.',
        retryableByWaiting: /\b(?:loading|spinner|blank|hydrat|wait)\b/i.test(rawText),
        suggestedAction: looksRejected ? 'Wait for the page to finish loading or reload the correct URL, then call browser_screenshot again.' : '',
      };
    } catch (err: any) {
      console.warn(`[ScreenshotReview] Vision gate attempt ${i + 1} failed (${candidate.id}):`, err?.message || err);
    }
  }

  // Fail-open if vision model is temporarily unreachable so screenshots don't hard-break
  return {
    approved: true,
    reason: 'Vision review timed out; proceeding with capture.',
    retryableByWaiting: false,
    suggestedAction: '',
    skipped: true,
  };
}
