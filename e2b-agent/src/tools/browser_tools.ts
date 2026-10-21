import { z } from 'zod';
import { tool } from 'ai';
import { BrowserManager, type BatchActionStep } from '../browser';

export function getBrowserTools(browserManager: BrowserManager, options?: { allowDelivery?: boolean }) {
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
      description: 'Capture a screenshot of the current web browser page and send it to the user. Call this ONLY when the user explicitly asked for a screenshot, image, photo, or visual view. Do NOT call this if the user did not request a screenshot.',
      inputSchema: z.object({
        fullPage: z.boolean().optional().describe('Capture the entire scrollable page (defaults to true); set false for only the visible viewport.'),
        selector: z.string().optional().describe('Optional selector to capture a screenshot of a specific element or container instead of the whole page.')
      }),
      execute: async ({ fullPage, selector }: { fullPage?: boolean; selector?: string }) => {
        try {
          const deliver = options?.allowDelivery !== false;
          if (deliver && !browserManager.hasScreenshotDelivery()) {
            throw new Error('Screenshot delivery is not configured.');
          }
          const buffer = await browserManager.takeScreenshot(fullPage ?? true, selector, deliver);
          if (deliver) {
            return `Screenshot captured and delivered to the user successfully (${buffer.length} bytes).`;
          } else {
            return `Screenshot captured internally (${buffer.length} bytes). Note: The user did NOT request a screenshot for this task, so no photo was sent to the user. Please complete the task using text/finish without sending images.`;
          }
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
    })
  };
}
