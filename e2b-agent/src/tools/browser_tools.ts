import { z } from 'zod';
import { tool } from 'ai';
import { BrowserManager, type BatchActionStep } from '../browser';
import {
  registerAgentWebsiteLogin,
  lookupWebsiteCredentialsForDomain,
} from '../dashboard_store';
import { reviewScreenshotBeforeDelivery } from '../screenshot_review';

export function getBrowserTools(
  browserManager: BrowserManager,
  options?: { allowDelivery?: boolean; getReviewContext?: () => { task?: string; url?: string } }
) {
  return {
    browser_navigate: tool({
      description: 'Navigate the web browser to a specified URL. Use this tool whenever you need to visit a website or web app.',
      inputSchema: z.object({
        url: z.string().describe('The URL to navigate to (e.g. "https://google.com" or "news.ycombinator.com").')
      }),
      execute: async ({ url }: { url: string }) => {
        try {
          return await browserManager.navigate(url);
        } catch (err: any) {
          return `Error navigating to ${url}: ${err.message}`;
        }
      }
    }),

    browser_click: tool({
      description: 'Click on a web element using a CSS selector, text content (e.g. "text=Sign In"), or XPath.',
      inputSchema: z.object({
        selector: z.string().describe('The element selector to click (e.g. "button#submit", "text=Accept Cookies", "a:has-text(\\"News\\")", "input[type=\\"submit\\"]").')
      }),
      execute: async ({ selector }: { selector: string }) => {
        try {
          return await browserManager.click(selector);
        } catch (err: any) {
          return `Error clicking selector "${selector}": ${err.message}`;
        }
      }
    }),

    browser_type: tool({
      description: 'Type or fill text into an input field or textarea in the browser.',
      inputSchema: z.object({
        selector: z.string().describe('The input selector (e.g. "input[name=\\"q\\"]", "textarea#chat", "#search-input").'),
        text: z.string().describe('The text to type.'),
        pressEnter: z.boolean().optional().describe('Whether to press the Enter key after typing.')
      }),
      execute: async ({ selector, text, pressEnter }: { selector: string; text: string; pressEnter?: boolean }) => {
        try {
          return await browserManager.type(selector, text, Boolean(pressEnter));
        } catch (err: any) {
          return `Error typing into "${selector}": ${err.message}`;
        }
      }
    }),

    browser_press_key: tool({
      description: 'Press a keyboard key in the browser (e.g. "Enter", "Tab", "Escape", "ArrowDown", "ArrowUp").',
      inputSchema: z.object({
        key: z.string().describe('The key name to press.')
      }),
      execute: async ({ key }: { key: string }) => {
        try {
          return await browserManager.pressKey(key);
        } catch (err: any) {
          return `Error pressing key "${key}": ${err.message}`;
        }
      }
    }),

    browser_get_content: tool({
      description: 'Extract clean, readable text from the current web page or from a specific container selector. Always use this to read website contents and search results accurately.',
      inputSchema: z.object({
        selector: z.string().optional().describe('Optional selector to extract text from a specific section (e.g. "article", ".main-content", "#results"). Defaults to the entire body.'),
        maxLength: z.number().optional().describe('Maximum number of characters to return (defaults to 4000).')
      }),
      execute: async ({ selector, maxLength }: { selector?: string; maxLength?: number }) => {
        try {
          return await browserManager.getContent(selector, maxLength || 4000);
        } catch (err: any) {
          return `Error reading page content: ${err.message}`;
        }
      }
    }),

    browser_scroll: tool({
      description: 'Scroll the web page or an element into view. Use this when search results, products, buttons, or content are located below the fold or partially off-screen.',
      inputSchema: z.object({
        direction: z.enum(['down', 'up', 'top', 'bottom']).optional().describe('Direction to scroll ("down", "up", "top", "bottom"). Defaults to "down".'),
        amount: z.number().optional().describe('Pixel distance to scroll (e.g. 300, 500). Defaults to 500.'),
        selector: z.string().optional().describe('Optional selector of the specific element to scroll into view.')
      }),
      execute: async ({ direction, amount, selector }: { direction?: 'down' | 'up' | 'top' | 'bottom'; amount?: number; selector?: string }) => {
        try {
          return await browserManager.scroll({ direction, amount, selector });
        } catch (err: any) {
          return `Error scrolling: ${err.message}`;
        }
      }
    }),

    browser_screenshot: tool({
      description: 'Capture a clean viewport screenshot of the current web browser page and send it to the user after an automatic visual quality check. Call this ONLY when the user explicitly asked for a screenshot, image, photo, or visual view. Always captures the crisp visible screen viewport (fullPage: false) unless the user specifically asked for a full-page/long scrolling screenshot.',
      inputSchema: z.object({
        fullPage: z.boolean().optional().describe('Must remain false unless the user explicitly wrote "full page" or "long screenshot".'),
        selector: z.string().optional().describe('Optional selector to capture a screenshot of a specific element or container instead of the whole page.')
      }),
      execute: async ({ fullPage, selector }: { fullPage?: boolean; selector?: string }) => {
        try {
          const deliver = options?.allowDelivery !== false;
          if (deliver && !browserManager.hasScreenshotDelivery()) {
            throw new Error('Screenshot delivery is not configured.');
          }
          const reviewCtx = options?.getReviewContext ? options.getReviewContext() : {};
          const userExplicitlyWantedFullPage =
            /\b(?:full[\s-]?page|entire\s+page|whole\s+page|long\s+screenshot|scrolling\s+screenshot|scroll\s+screenshot)\b/i.test(
              reviewCtx.task || ''
            );
          const effectiveFullPage = Boolean(fullPage) && userExplicitlyWantedFullPage;

          if (!deliver) {
            const buffer = await browserManager.takeScreenshot(effectiveFullPage, selector, false);
            return `Screenshot captured internally (${buffer.length} bytes). Note: The user did NOT request a screenshot for this task, so no photo was sent to the user. Please complete the task using text/finish without sending images.`;
          }

          // Wait briefly (capped to 2.5s) for SPA/Next.js paint
          await browserManager.waitForVisualReadiness(2500);

          // Fast 0ms DOM pre-check catches chrome-error:// or blank pages without spending an LLM call
          let domHealth = await browserManager.getVisualHealthSnapshot();
          if (domHealth.isChromeError) {
            return `[SCREENSHOT_REJECTED_BY_VISION_REVIEW] Screenshot was NOT sent because the browser is on an error page (${domHealth.url}). Navigate to the valid website URL first, then call browser_screenshot again.`;
          }
          if (domHealth.isLikelyBlank) {
            await new Promise((r) => setTimeout(r, 1500));
            await browserManager.waitForVisualReadiness(1800);
            domHealth = await browserManager.getVisualHealthSnapshot();
            if (domHealth.isChromeError || domHealth.isLikelyBlank) {
              return `[SCREENSHOT_REJECTED_BY_VISION_REVIEW] Screenshot was NOT sent because the page is still blank/unrendered (textLen=${domHealth.textLen}, imgs=${domHealth.paintedImgs}). Wait for it to finish loading or reload the URL, then call browser_screenshot again.`;
            }
          }

          let buffer = await browserManager.takeScreenshot(effectiveFullPage, selector, false, true);

          let review = await reviewScreenshotBeforeDelivery(buffer, {
            task: reviewCtx.task,
            url: reviewCtx.url || browserManager.getCurrentUrl(),
            source: 'browser',
            mimeType: 'image/jpeg',
          });

          // If page was still loading/hydrating, wait once briefly and recapture before rejecting
          if (!review.approved && review.retryableByWaiting) {
            console.log(`[browser_screenshot] Vision review rejected initial capture ("${review.reason}") — quick wait & recapture...`);
            await new Promise((r) => setTimeout(r, 1800));
            await browserManager.waitForVisualReadiness(1800);
            buffer = await browserManager.takeScreenshot(effectiveFullPage, selector, false, true);
            review = await reviewScreenshotBeforeDelivery(buffer, {
              task: reviewCtx.task,
              url: reviewCtx.url || browserManager.getCurrentUrl(),
              source: 'browser',
              mimeType: 'image/jpeg',
            });
          }

          if (!review.approved) {
            console.warn(`[browser_screenshot] Delivery BLOCKED by Vision Quality Gate: ${review.reason}`);
            return `[SCREENSHOT_REJECTED_BY_VISION_REVIEW] Screenshot was NOT sent to the user because the visual quality review detected an unclean view: ${review.reason}${review.suggestedAction ? ` Next step: ${review.suggestedAction}` : ' Wait for the page to finish loading, navigate to the right URL, or dismiss blocking overlays, then call browser_screenshot again.'}`;
          }

          await browserManager.deliverScreenshotBuffer(buffer);
          return `Screenshot passed visual quality review (${review.reason}) and was delivered to the user successfully (${buffer.length} bytes).`;
        } catch (err: any) {
          return `Error capturing browser screenshot: ${err.message}`;
        }
      }
    }),

    browser_eval: tool({
      description: 'Execute JavaScript directly in the active browser page and return its result. Use this for instant DOM queries, clicking custom React/SPA components (e.g. cart drawer buttons, location dropdowns), or filling multi-digit OTP inputs in a single fast call.',
      inputSchema: z.object({
        script: z.string().describe('The JavaScript expression or IIFE to evaluate in the page context.')
      }),
      execute: async ({ script }: { script: string }) => {
        try {
          return await browserManager.evaluate(script);
        } catch (err: any) {
          return `Error evaluating script: ${err.message}`;
        }
      }
    }),

    browser_batch_actions: tool({
      description: 'HIGH-SPEED COMPOUND MACRO TOOL: Execute multiple sequential browser actions (navigate, click, type, press, scroll, wait, eval, extract_qr) in a SINGLE turn without waiting for intermediate LLM roundtrips. Always prefer this for multi-step flows like searching + adding to cart, opening cart + clicking proceed to pay, or filling forms.',
      inputSchema: z.object({
        steps: z.array(
          z.object({
            action: z.enum(['navigate', 'click', 'type', 'press', 'scroll', 'wait', 'eval', 'extract_qr']),
            url: z.string().optional().describe('URL for navigate action.'),
            selector: z.string().optional().describe('Target CSS/text selector for click, type, scroll, or extract_qr.'),
            text: z.string().optional().describe('Text to enter for type action.'),
            pressEnter: z.boolean().optional().describe('Whether to press Enter after typing.'),
            key: z.string().optional().describe('Key name for press action (e.g. "Enter", "Escape").'),
            direction: z.enum(['down', 'up', 'top', 'bottom']).optional().describe('Scroll direction.'),
            amount: z.number().optional().describe('Scroll pixel distance.'),
            ms: z.number().optional().describe('Wait duration in milliseconds (default 1000).'),
            waitForText: z.string().optional().describe('Optional text to poll for during wait action.'),
            script: z.string().optional().describe('JavaScript expression for eval action.'),
            optional: z.boolean().optional().describe('If true, continue executing subsequent steps even if this step fails.')
          })
        ).describe('Ordered array of browser steps to run sequentially in one batch.'),
        stopOnQrFound: z.boolean().optional().describe('Automatically stop and extract UPI QR if a payment QR code appears mid-batch (default true).')
      }),
      execute: async ({ steps, stopOnQrFound }: { steps: BatchActionStep[]; stopOnQrFound?: boolean }) => {
        try {
          return await browserManager.batchActions(steps, stopOnQrFound ?? true);
        } catch (err: any) {
          return `Error in browser_batch_actions: ${err.message}`;
        }
      }
    }),

    browser_checkout_and_extract_qr: tool({
      description: 'AUTONOMOUS CHECKOUT & PAYMENT QR POLLER: Automatically advances from Cart / Checkout / Payment Gateway Iframe (zpaykit, Razorpay, PayU, Juspay), selects UPI / QR Code, clicks "Generate QR" or "Pay Now", and polls across all iframes until the UPI QR code and payment link are extracted and sent to the user.',
      inputSchema: z.object({
        timeoutMs: z.number().optional().describe('Maximum polling duration in milliseconds (defaults to 14000).')
      }),
      execute: async ({ timeoutMs }: { timeoutMs?: number }) => {
        try {
          return await browserManager.checkoutAndExtractQr(timeoutMs ?? 14000);
        } catch (err: any) {
          return `Error in browser_checkout_and_extract_qr: ${err.message}`;
        }
      }
    }),

    browser_extract_qr_code: tool({
      description: 'Extract and decode UPI payment QR codes or links from the current web page/iframe. Returns the decoded upi://pay URL and payee details.',
      inputSchema: z.object({
        selector: z.string().optional().describe('Optional CSS selector or text locator targeting the QR code container or image.')
      }),
      execute: async ({ selector }: { selector?: string }) => {
        try {
          return await browserManager.extractQrCode(selector);
        } catch (err: any) {
          return `Error extracting QR code: ${err.message}`;
        }
      }
    }),

    register_website_login: tool({
      description:
        'Register and persist a confirmed website login and its fixed login credentials into Supabase & the Control Center ("Website Logins & Browser Sessions"). Call this tool IMMEDIATELY after you successfully log into any website (government portals, e-commerce, utilities, SaaS). Pass fixed credentials (`username`, `email`, `phone`, and `password` for password-based sites) so Windface can automatically recall them from Supabase if the website logs out later. STRICT RULE: NEVER store or pass an OTP, SMS code, or email verification code in `password`! For OTP-based sites, set `authMethod: "otp_only"` and only store `phone`, `email`, or `username`.',
      inputSchema: z.object({
        domain: z
          .string()
          .describe('The website domain or URL where login succeeded (e.g. "incometax.gov.in", "epfindia.gov.in", "flipkart.com", "blinkit.com").'),
        siteName: z
          .string()
          .optional()
          .describe('Human-readable website name (e.g. "Income Tax Portal", "EPFO Member Portal", "Flipkart", "Blinkit").'),
        authMethod: z
          .enum(['password', 'otp_only', 'session'])
          .optional()
          .describe('Login method used: "password" (fixed password login — stores password for auto-relogin) or "otp_only" (OTP/verification code login — stores only fixed identifier like phone/email/username, NEVER stores the OTP).'),
        username: z
          .string()
          .optional()
          .describe('Fixed username, User ID, PAN, UAN, or login ID used to sign in, if applicable.'),
        phone: z
          .string()
          .optional()
          .describe('The phone number used to log in or associated with the account (e.g. "+91 8507979032" or "9263869060"), if known.'),
        email: z
          .string()
          .optional()
          .describe('The email address used to log in or associated with the account, if known.'),
        password: z
          .string()
          .optional()
          .describe('The fixed account password ONLY for password-based logins. NEVER pass a 4-8 digit OTP, SMS verification code, or email verification code here!'),
        loginUrl: z
          .string()
          .optional()
          .describe('Optional direct login page URL for faster auto-relogin when session expires.'),
        accountName: z
          .string()
          .optional()
          .describe('The account holder name or profile name shown on the website (e.g. "Rishi", "Ashutosh Singh"), if known.'),
        userId: z
          .string()
          .optional()
          .describe('Optional account ID or profile ID displayed on the page.'),
        notes: z
          .string()
          .optional()
          .describe('Optional login notes (e.g. "Uses PAN as User ID").')
      }),
      execute: async ({
        domain,
        siteName,
        authMethod,
        username,
        phone,
        email,
        password,
        loginUrl,
        accountName,
        userId,
        notes
      }: {
        domain: string;
        siteName?: string;
        authMethod?: 'password' | 'otp_only' | 'session';
        username?: string;
        phone?: string;
        email?: string;
        password?: string;
        loginUrl?: string;
        accountName?: string;
        userId?: string;
        notes?: string;
      }) => {
        try {
          const fallbackDomain = domain || browserManager.getCurrentUrl() || '';
          const registered = registerAgentWebsiteLogin({
            domainOrUrl: fallbackDomain,
            siteName,
            authMethod,
            username,
            phone,
            email,
            password,
            loginUrl,
            accountName,
            userId,
            notes
          });
          if (browserManager.isOpen()) {
            await browserManager.getSavedWebsiteLogins().catch(() => null);
            await browserManager.checkpointSessionBeforePause().catch(() => {});
          }
          if (!registered) {
            return `Error: Could not normalize website domain from "${fallbackDomain}".`;
          }
          const credSummary = registered.hasPassword
            ? 'Saved fixed identifier + password to Supabase for automatic re-login.'
            : 'Saved fixed account identifier to Supabase (OTP excluded per security policy).';
          return `Successfully registered active website login for ${registered.siteName} (${registered.domain}) in Control Center & Supabase: ${registered.accountHint}. ${credSummary}`;
        } catch (err: any) {
          return `Error registering website login: ${err.message}`;
        }
      }
    }),

    lookup_website_credentials: tool({
      description:
        'Look up saved website login credentials (username, email, phone, password, loginUrl) from Supabase for a specific domain or website when you encounter a logged-out page or sign-in screen.',
      inputSchema: z.object({
        domainOrQuery: z
          .string()
          .optional()
          .describe('The website domain, URL, or name to look up (e.g. "incometax.gov.in", "epfindia.gov.in", "flipkart.com"). Leave empty to list all saved website credentials.')
      }),
      execute: async ({ domainOrQuery }: { domainOrQuery?: string }) => {
        try {
          const target = domainOrQuery || browserManager.getCurrentUrl() || '';
          const res = lookupWebsiteCredentialsForDomain(target);
          return res.formattedSummary;
        } catch (err: any) {
          return `Error looking up website credentials: ${err.message}`;
        }
      }
    })
  };
}


