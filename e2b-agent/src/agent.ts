import { generateText, tool, type ModelMessage } from 'ai';
import { createAnthropic } from '@ai-sdk/anthropic';
import { Sandbox } from '@e2b/desktop';
import { getComputerTools } from './tools/computer_use';
import { getBrowserTools } from './tools/browser_tools';
import { getAskUserTool } from './tools/ask_user_tool';
import { BrowserManager } from './browser';
import { Buffer } from 'node:buffer';
import process from 'node:process';
import fs from 'node:fs';
import path from 'node:path';
import { getMessages, saveMessage } from './supabase';
import { normalizeModelMessages, compactHistoryForAgent } from './messages';

process.env.AI_SDK_LOG_WARNINGS = 'false';

// Initialize the Anthropic provider pointing to the proxy
const anthropic = createAnthropic({
  baseURL: 'https://antigravity-claude-proxy-3.onrender.com/v1',
  apiKey: process.env.ANTHROPIC_API_KEY || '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',
});

// Using the correct model ID from the proxy
const model = anthropic('gemini-3.8-flash-tiered');

const BASE_SYSTEM_PROMPT = `You are an autonomous AI agent capable of controlling a virtual Linux desktop, generating files and 3D scenes, and directly controlling a web browser via Puppeteer-Core Direct CDP.
The browser and terminal run directly inside the Linux Sandbox VM alongside your workspace.
You have been given a task to complete.

Unified Automation Architecture:
- Web Tier (Puppeteer-Core Direct CDP & Macro Engine):
  - FIRST PRIORITY for websites, localhost servers ('http://localhost:<port>'), and local HTML files.
  - Ultra-fast, zero-wait DOM control over CDP with zero coordinate drift.
  - High-Speed Macro Tools: 'browser_batch_actions' (execute multi-step sequences in 1 turn) and 'browser_checkout_and_extract_qr' (autonomously advance checkout, select UPI/QR across iframes, and extract/send the QR code + payment link).
  - Atomic Tools: 'browser_navigate', 'browser_click', 'browser_type', 'browser_scroll', 'browser_get_content', 'browser_eval', 'browser_extract_qr_code', 'browser_screenshot'.
  - Do NOT use shell curl/wget or coordinate mouse clicking when browser tools can interact directly.
- Scriptable 3D / Creative Apps Tier (Native Python & CLI: bpy, PyUNO):
  - Execute headless Python/CLI scripts directly using 'run_bash'.
  - Native APIs: 'bpy' for Blender, PyUNO for LibreOffice, Python-fu for GIMP, Inkscape CLI, Pandoc, Graphviz/ImageMagick.
  - Direct headless rendering bypassing GUI layers.
- Virtual Desktop Fallback Tier (Coordinate Simulation):
  - OS mouse and keyboard simulation: 'mouse_move', 'left_click', 'type_text', 'press_key'.
  - ONLY used as a fallback when browser tools and CLI scripting are not applicable.

Headless Blender Studio Standards (Procedural 3D Modeling):
- To run Python scripts in Blender, ALWAYS use: 'blender -b -P <script.py>' in 'run_bash'.
- DO NOT run 'python3 <script.py>' for bpy because the 'bpy' library is only available inside the Blender binary.
- World Environment Lighting: Configure a soft daylight World background node:
  world = bpy.context.scene.world; world.use_nodes = True
  bg = world.node_tree.nodes.get('Background')
  bg.inputs['Strength'].default_value = 1.2
  bg.inputs['Color'].default_value = (0.85, 0.88, 0.92, 1.0)
- Camera Setup & Tracking:
  Assign active camera: scene.camera = cam_obj.
  Constrain camera to subject with a TRACK_TO constraint (target = model_obj, track_axis = 'TRACK_NEGATIVE_Z', up_axis = 'UP_Y').
- 3-Point Studio Lighting (Wattage >= 2000W):
  Key Light: Area/Point light, energy >= 2000W (2500W-3000W), 45° off-axis, elevated.
  Fill Light: Area light, energy >= 1000W (1200W-1500W), opposite key light.
  Rim / Back Light: Sun/Spot light, energy >= 1500W, positioned behind subject.
- Cycles CPU Rendering:
  scene.render.engine = 'CYCLES'; scene.cycles.device = 'CPU'; scene.cycles.samples = 32
  Resolution: 1280x960. Output to '/home/user/<name>.png'.
- Pre-Flight Luminance Quality Guard:
  Deliver render via 'send_sandbox_image(filePath: "/home/user/<name>.png")'.
  Renders with average luminance < 5.0 / 255 are rejected as pitch-black with diagnostic remediation.
- Finish Tool Validation Gating:
  On visual tasks, 'finish' will be REJECTED until visual proof is delivered via 'send_sandbox_image', 'desktop_screenshot', or 'browser_screenshot', unless summary indicates unrecoverable failure.

Available Tool Categories:
1. Direct Image Sharing:
   - Use 'send_sandbox_image' to send ANY image file (.png, .jpg, .webp) rendered or created in the sandbox directly to the user on Telegram!
   - ALWAYS PREFER 'send_sandbox_image' over opening images in a web browser.

2. Web Browser Tools (Puppeteer-Core Direct CDP - ULTRA-FAST & DIRECT):
   - The browser runs inside the active Linux sandbox environment.
   - ALWAYS PREFER BROWSER TOOLS for visiting websites, searching the internet, reading web pages, clicking buttons/links, and interacting with web applications.
   - Do NOT use 'run_bash' (e.g. curl, wget, or launching chrome via shell) when browser tools can perform the action directly.
   - ⚡ COMPOUND MACRO TOOL ('browser_batch_actions'): Whenever you need to perform 2 or more consecutive steps (e.g., navigate + click ADD + open cart + click Proceed to Pay, or type + click), use 'browser_batch_actions' to execute the entire sequence in ONE fast turn!
   - ⚡ AUTONOMOUS CHECKOUT & QR POLLER ('browser_checkout_and_extract_qr'): Whenever you are on a cart or checkout screen and need to generate/extract the UPI QR code and payment link, call 'browser_checkout_and_extract_qr'. It automatically advances through Cart -> Proceed to Pay -> Payment Iframe (zpaykit/Razorpay) -> UPI QR selection -> QR decoding & Telegram delivery in a single turn.
   - ⚡ DIRECT SEARCH URL SHORTCUTS: When searching for products on e-commerce sites, navigate directly to the search URL instead of clicking and typing into search bars:
     - Blinkit: 'https://blinkit.com/s/?q=<encoded_query>'
     - Amazon India: 'https://www.amazon.in/s?k=<encoded_query>'
     - Flipkart: 'https://www.flipkart.com/search?q=<encoded_query>'
   - ⚡ INSTANT DOM ACTIONS ('browser_eval'): Use 'browser_eval' freely whenever you need to fill multi-digit OTP inputs at once, click custom React/SPA containers (like CartButton or location suggestions), or read structured page state in one shot.
   - Use 'browser_get_content' only when the text in '[Current Browser Page State]' is insufficient.
   - Use 'browser_click' to click elements (supports text selectors like "text=Login", CSS selectors, or button roles).
   - Use 'browser_type' to type into search boxes or form fields.
   - Use 'browser_scroll' to scroll down/up (e.g. direction: "down", amount: 400) or scroll specific elements into view. Crucial for e-commerce search results!
   - Use 'browser_press_key' to press keys like "Enter" or "Escape" (e.g. to close autocomplete search overlays).
   - Use 'browser_screenshot' ONLY when the user explicitly asks for a screenshot, image, photo, or visual proof. Automatically delivers the screenshot to Telegram. DO NOT call this if the user only asked for text, prices, or actions without requesting a screenshot.

3. User Interaction & Roadblock Tool:
   - Use 'ask_user' when you need user assistance, credentials, OTP/2FA code, captcha resolution, or clarification. Can share a screenshot.

4. Virtual Desktop Tools (E2B Linux Sandbox):
   - Use 'run_bash' for executing Linux terminal commands, running scripts, compiling code, system diagnostics, or file manipulation in Linux.
   - Use 'mouse_move', 'left_click', 'type_text', 'press_key' for fallback coordinate interaction with native Linux GUI applications if needed.
   - Use 'desktop_screenshot' to capture the desktop when needed.
`;

export function getSystemPrompt(): string {
  const rulesPath = path.resolve(__dirname, '../rules.md');
  let rulesContent = '';
  try {
    if (fs.existsSync(rulesPath)) {
      rulesContent = fs.readFileSync(rulesPath, 'utf-8');
    }
  } catch (err) {
    console.warn('[Agent] Could not read rules.md:', err);
  }

  return `${BASE_SYSTEM_PROMPT}\n\n${rulesContent}`.trim();
}

export function isScreenshotRequested(task: string): boolean {
  const trimmed = task.trim();
  // Exclude purely informational/explanatory questions about rendering or screenshots
  if (/^(?:what\s+is|explain|why\s+is|tell\s+me\s+about|describe)\b/i.test(trimmed)) {
    return false;
  }
  if (/screenshot|screen\s*shot|screenshoot|capture|photo|picture|\bpic\b|\bimage\b|\bimg\b|\bqr\b|qr\s*code|barcode/i.test(trimmed)) {
    return true;
  }
  if (/\b(?:render|rendering)\b/i.test(trimmed)) {
    return true;
  }
  if (/show\s+(?:me\s+)?(?:the\s+)?(?:page|website|screen|browser|cart)/i.test(trimmed)) {
    return true;
  }
  if (/show\s+me\s+[^?.!]+on\s+[a-z0-9]+/i.test(trimmed) && !/price|cost|rate|cheap|how much|total|list|tell/i.test(trimmed)) {
    return true;
  }
  return false;
}

export async function runAgentStep(
  desktop: Sandbox,
  chatId: number,
  task: string,
  context: { stop: boolean },
  onProgress?: (msg: string) => void,
  browserManager?: BrowserManager,
  onSendImage?: (buffer: Buffer, caption?: string) => Promise<void> | void,
  onAskUser?: (question: string, shareScreenshot: boolean) => Promise<string>,
  modelOverride?: any,
  maxSteps?: number
) {
  const log = (msg: string) => {
    console.log(msg);
    if (onProgress) onProgress(msg);
  };

  log('[Agent] Starting task step.');
  
  const browser = browserManager || new BrowserManager({ desktop });
  browser.setDesktop(desktop);
  const shouldCloseBrowser = !browserManager;

  const requestsScreenshot = isScreenshotRequested(task);
  let screenshotDelivered = false;

  const computerTools = getComputerTools(desktop, onSendImage, { allowDelivery: requestsScreenshot });
  const browserTools = getBrowserTools(browser, { allowDelivery: requestsScreenshot });
  const askUserTool = getAskUserTool(async (question: string, shareScreenshot: boolean) => {
    if (onAskUser) {
      return await onAskUser(question, shareScreenshot);
    }
    return `User was asked: "${question}".`;
  });
  const tools = { ...computerTools, ...browserTools, ...askUserTool };
  
  // Use schema-only tools for generateText to prevent double execution
  // and guarantee responseMessages contains strictly assistant tool-call messages.
  const toolsForModel = Object.fromEntries(
    Object.entries(tools).map(([name, t]: [string, any]) => [
      name,
      tool({
        description: t.description,
        inputSchema: t.inputSchema,
      }),
    ])
  );

  const rawHistory: ModelMessage[] = await getMessages(chatId);
  const messages: ModelMessage[] = compactHistoryForAgent(rawHistory);

  const userTask: ModelMessage = { role: 'user', content: task };
  messages.push(userTask);
  await saveMessage(chatId, 'user', task);

  const isTest = process.env.NODE_ENV === 'test' || process.argv.some(arg => arg.includes('test'));
  const envMaxSteps = process.env.MAX_STEPS ? parseInt(process.env.MAX_STEPS, 10) : undefined;
  const MAX_STEPS = maxSteps ?? envMaxSteps ?? (isTest ? 40 : Infinity);
  let steps = 0;
  let consecutiveSilentTurns = 0;
  let consecutiveThinkingOnlyTurns = 0;
  let visualNudges = 0;
  let finishVisualRejections = 0;
  let initialThoughtPrompted = false;
  const recentActions: string[] = [];
  let loopReflectionInjected = false;
  let lastActionHadError = false;
  let consecutiveBrowserErrors = 0;
  let forceVisualInspection = false;
  let browserEvalCalls = 0;
  let lastBrowserDomSignature = '';

  // Detect if the task is purely a web browsing task so Step 1 can skip an unnecessary desktop screenshot
  const isPureWebStart =
    !requestsScreenshot &&
    /https?:\/\/|\.com\b|\.in\b|\.org\b|\.io\b|blinkit|zepto|swiggy|zomato|amazon|flipkart|google|youtube|github|fast\.com|news\.ycombinator/i.test(
      task
    ) &&
    !/blender|libreoffice|gimp|inkscape|gedit|calculator|terminal|bash/i.test(task);

  while (!context.stop) {
    if (Number.isFinite(MAX_STEPS) && steps >= MAX_STEPS) {
      log(`🛑 [Agent] Safety ceiling reached: stopped after ${MAX_STEPS} steps.`);
      if (shouldCloseBrowser) await browser.close().catch(() => {});
      return `Task stopped: Reached maximum execution safety limit of ${MAX_STEPS} steps.`;
    }

    if (context.stop) {
      log(`[Agent] Task stopped by user mid-execution.`);
      return "Task was manually stopped by the user.";
    }

    steps++;
    console.log(`\n--- Step ${steps} ---`);
    
    // Adaptive State Feeding: Fast Playwright DOM by default, Visual Screenshots ONLY as last resort / explicit request
    let currentTurnState: ModelMessage;
    const isBrowserActive = browser.isOpen();

    const needVisualScreenshot =
      (!isBrowserActive && !(steps === 1 && isPureWebStart)) ||
      lastActionHadError ||
      forceVisualInspection ||
      loopReflectionInjected ||
      (steps === 1 && requestsScreenshot);

    if (needVisualScreenshot) {
      const reason = !isBrowserActive
        ? 'browser not yet open'
        : lastActionHadError
        ? 'repeated action error/stuck (last-resort visual fallback)'
        : loopReflectionInjected
        ? 'loop repetition'
        : forceVisualInspection
        ? 'visual inspection requested'
        : 'screenshot requested by user';
      console.log(`[Agent] Taking visual screenshot (reason: ${reason})...`);

      let screenshotData: Uint8Array | Buffer;
      let screenshotDesc = 'Here is the current screenshot of the desktop.';

      if (isBrowserActive) {
        try {
          screenshotData = await browser.takeScreenshot(false, undefined, false);
          const interactiveHint = await browser.getInteractiveElementsSummary(25);
          screenshotDesc = lastActionHadError
            ? `Multiple browser actions had issues. Here is the last-resort visual screenshot of the web browser along with current DOM selectors to help diagnose and resolve (continue using Playwright tools, NOT desktop mouse clicks):\n${interactiveHint}`
            : 'Here is the current screenshot of the web browser.';
        } catch {
          screenshotData = await desktop.screenshot('bytes');
          screenshotDesc = lastActionHadError
            ? 'An action had an issue on the previous turn. Here is the visual screenshot of the desktop to help diagnose and resolve:'
            : 'Here is the current screenshot of the desktop.';
        }
      } else {
        screenshotData = await desktop.screenshot('bytes');
        screenshotDesc = lastActionHadError
          ? 'An action had an issue on the previous turn. Here is the visual screenshot of the desktop to help diagnose and resolve:'
          : 'Here is the current screenshot of the desktop.';
      }
      const base64Image = Buffer.from(screenshotData).toString('base64');

      currentTurnState = {
        role: 'user',
        content: [
          { type: 'text', text: screenshotDesc },
          { type: 'image', image: base64Image }
        ]
      };
      forceVisualInspection = false;
    } else if (!isBrowserActive && steps === 1 && isPureWebStart) {
      console.log('[Agent] Fast Playwright start: Skipping initial desktop screenshot for web task.');
      currentTurnState = {
        role: 'user',
        content: [
          {
            type: 'text',
            text: '[Browser State]: Browser is ready. Call browser_navigate first to open the target website directly via Playwright.'
          }
        ]
      };
    } else {
      // ⚡ Fast Playwright DOM path: Zero screenshot latency + interactive element selectors!
      console.log('[Agent] Fast Playwright path: Extracting DOM state & interactive selectors via CDP...');
      const stateSummary = await browser.getStateSummary();
      currentTurnState = {
        role: 'user',
        content: [{ type: 'text', text: stateSummary }]
      };
    }

    // Filter out previous image payloads from model input to keep context clean
    const messagesForLlm = normalizeModelMessages([
      ...messages.map((m: any) => {
        if (m.role === 'user' && Array.isArray(m.content)) {
          return {
            role: 'user',
            content: m.content.filter((c: any) => c.type !== 'image')
          };
        }
        return m;
      }),
      currentTurnState
    ]);

    console.log('[Agent] Reasoning next action...');
    
    // Call LLM with a 45s timeout and automatic retry so a stalled proxy connection can never freeze the task
    let response: any;
    for (let llmAttempt = 1; llmAttempt <= 2; llmAttempt++) {
      try {
        response = await generateText({
          model: modelOverride || model,
          system: getSystemPrompt(),
          messages: messagesForLlm,
          tools: toolsForModel,
          maxOutputTokens: 4096,
          abortSignal: AbortSignal.timeout(45000),
        });
        break;
      } catch (llmErr: any) {
        console.warn(`[Agent] LLM call issue on attempt ${llmAttempt}/2:`, llmErr?.message || llmErr);
        if (llmAttempt === 2 || context.stop) {
          throw llmErr;
        }
        await new Promise((r) => setTimeout(r, 1500));
      }
    }

    if (response.text) {
      console.log('[Agent] Model returned a planning update.');
    }

    if (response.toolCalls && response.toolCalls.length > 0) {
      consecutiveSilentTurns = 0;
      consecutiveThinkingOnlyTurns = 0;
      visualNudges = 0;
      // Add assistant message to history immediately
      messages.push(...response.responseMessages);
      for (const msg of response.responseMessages) {
        saveMessage(chatId, msg.role, msg.content).catch(() => {});
      }

      // Reuse already-extracted turn state signature instead of scanning all frames a second time over CDP
      let currentDomSig = '';
      if (Array.isArray(currentTurnState.content) && currentTurnState.content[0]?.type === 'text') {
        currentDomSig = String(currentTurnState.content[0].text || '').slice(0, 600);
      }
      const domProgressed = Boolean(currentDomSig && lastBrowserDomSignature && currentDomSig !== lastBrowserDomSignature);
      if (currentDomSig) {
        lastBrowserDomSignature = currentDomSig;
      }

      // Track action signature for loop / repetition detection
      const actionSignature = response.toolCalls
        .map((c: any) => `${c.toolName}:${JSON.stringify(c.input || c.args || {})}`)
        .join('|');
      
      // Progressive actions (like scrolling down a long product page) or single read-only page inspections after different actions are not stuck loops
      const isProgressiveScroll =
        response.toolCalls.every((c: any) => c.toolName === 'browser_scroll') && domProgressed;
      const isReadOnlyInspection =
        response.toolCalls.every((c: any) => c.toolName === 'browser_get_content');
      const prevAction = recentActions.length > 0 ? recentActions[recentActions.length - 1] : '';
      const skipReadOnlyTracking =
        isReadOnlyInspection && (domProgressed || (prevAction !== actionSignature));

      if (actionSignature && !isProgressiveScroll && !skipReadOnlyTracking) {
        recentActions.push(actionSignature);
      }

      // Detect 1-step exact repetition (3x identical action) OR 2-step alternating cycle (e.g. mouse_move -> left_click repeated)
      const isThreeIdentical =
        recentActions.length >= 3 &&
        recentActions.slice(-3).every(a => a === actionSignature && a.length > 0);

      const isAlternatingPairLoop =
        !isReadOnlyInspection &&
        recentActions.length >= 4 &&
        recentActions[recentActions.length - 1] === recentActions[recentActions.length - 3] &&
        recentActions[recentActions.length - 2] === recentActions[recentActions.length - 4] &&
        recentActions[recentActions.length - 1] !== recentActions[recentActions.length - 2];

      const isFiveIdentical =
        recentActions.length >= 5 &&
        recentActions.slice(-5).every(a => a === actionSignature && a.length > 0);

      const isSixAlternating =
        !isReadOnlyInspection &&
        recentActions.length >= 6 &&
        recentActions[recentActions.length - 1] === recentActions[recentActions.length - 3] &&
        recentActions[recentActions.length - 3] === recentActions[recentActions.length - 5] &&
        recentActions[recentActions.length - 2] === recentActions[recentActions.length - 4] &&
        recentActions[recentActions.length - 4] === recentActions[recentActions.length - 6];

      if (!loopReflectionInjected && (isThreeIdentical || isAlternatingPairLoop)) {
        loopReflectionInjected = true;
        console.warn('⚠️ [Agent] Repetition detected: Injecting self-reflection review nudge.');
        messages.push({
          role: 'user',
          content:
            '[System Reflection]: You have repeated the same action pattern multiple times without completing the goal. Review what you are doing carefully:\n1. If a webpage is open, use Playwright tools (browser_click, browser_type, browser_scroll, browser_get_content) with the exact selectors listed under "Interactive Elements" — do NOT loop on desktop mouse_move/left_click.\n2. If the page is still loading or needs a different selector, try an alternative selector or scroll the element into view.\n3. If you are blocked by a login screen, delivery location prompt, OTP, or captcha, call "ask_user" with shareScreenshot: true.\n4. If the site is permanently unreachable, call "finish" with a clear explanation.'
        });
      } else if (loopReflectionInjected && (isFiveIdentical || isSixAlternating)) {
        log('🛑 [Agent] Breaking stuck loop. The action has repeatedly failed.');
        const failureSummary = `I was unable to complete the task because the action "${response.toolCalls[0].toolName}" repeatedly failed without state change.`;
        if (shouldCloseBrowser) await browser.close().catch(() => {});
        return failureSummary;
      }

      const toolResults: any[] = [];
      let isFinish = false;
      let finishSummary = "";

      for (const call of response.toolCalls) {
        if (context.stop) {
          log(`[Agent] Task stopped by user mid-execution.`);
          return "Task was manually stopped by the user.";
        }

        const args = (call as any).input || (call as any).args || (call as any).arguments || {};
        
        // Tool arguments can contain credentials or private user data.
        console.log(`[Agent] Calling tool: ${call.toolName}`);
        
        if (call.toolName !== 'finish') {
          let humanAction = `🔧 Action: ${call.toolName}`;
          if (call.toolName === 'browser_navigate') humanAction = `🌐 Navigating to website`;
          else if (call.toolName === 'browser_batch_actions') humanAction = `⚡ Executing batched browser workflow...`;
          else if (call.toolName === 'browser_checkout_and_extract_qr') humanAction = `🔍 Advancing checkout & polling UPI QR code...`;
          else if (call.toolName === 'browser_click') humanAction = `🖱️ Clicking a browser element`;
          else if (call.toolName === 'browser_type' || call.toolName === 'type_text') humanAction = `⌨️ Entering text`;
          else if (call.toolName === 'browser_press_key') humanAction = `⌨️ Pressing a browser key`;
          else if (call.toolName === 'browser_scroll') humanAction = `📜 Scrolling the page`;
          else if (call.toolName === 'browser_get_content') humanAction = `📖 Reading page text...`;
          else if (call.toolName === 'browser_extract_qr_code') humanAction = `🔍 Extracting UPI QR code & payment link...`;
          else if (call.toolName === 'browser_screenshot') humanAction = `📸 Capturing page screenshot...`;
          else if (call.toolName === 'desktop_screenshot') humanAction = `📸 Capturing desktop screenshot...`;
          else if (call.toolName === 'send_sandbox_image') humanAction = `🖼️ Sending image...`;
          else if (call.toolName === 'ask_user') humanAction = `❓ Asking you for information...`;
          else if (call.toolName === 'browser_eval') humanAction = `⚡ Running browser script`;
          else if (call.toolName === 'run_bash') humanAction = `💻 Running a terminal command`;
          log(humanAction);
        }

        const targetTool = tools[call.toolName];
        let result: any;
        if (!targetTool) {
          result = `Error: Tool ${call.toolName} not found.`;
          console.error(`[Agent] ${result}`);
        } else if (
          browser.isOpen() &&
          (call.toolName === 'mouse_move' || call.toolName === 'left_click')
        ) {
          // Guard against abandoning browser tools for blind X11 coordinate clicks when a web page is open
          const interactiveSelectors = await browser.getInteractiveElementsSummary(20);
          result = `Error: Web browser is currently active. Do NOT use desktop coordinate tools (${call.toolName}) to click web page elements—X11 coordinate clicks miss the browser DOM and cause loops. Use "browser_click", "browser_batch_actions", "browser_type", "browser_scroll", or "browser_press_key" with one of the current page selectors instead:\n${interactiveSelectors || '(Call browser_get_content or browser_scroll to inspect more elements)'}`;
        } else {
          try {
            if (call.toolName === 'browser_eval') browserEvalCalls += 1;
            if (call.toolName === 'ask_user') {
              result = await targetTool.execute(args);
            } else {
              const isLongRunningTool =
                call.toolName === 'run_bash' ||
                call.toolName === 'browser_navigate' ||
                call.toolName === 'browser_batch_actions' ||
                call.toolName === 'browser_checkout_and_extract_qr';
              const toolTimeoutMs = isLongRunningTool ? 45000 : 18000;
              result = await Promise.race([
                targetTool.execute(args),
                new Promise<string>((_, reject) =>
                  setTimeout(() => reject(new Error(`Tool "${call.toolName}" timed out after ${Math.round(toolTimeoutMs / 1000)}s.`)), toolTimeoutMs)
                ),
              ]);
            }
            console.log(`[Tool] ${call.toolName} completed.`);
          } catch (err: any) {
            result = `Error executing tool: ${err.message || err}`;
            console.error(`[Tool] Error:`, err);
          }
        }

        const isToolError = typeof result === 'string' && (result.startsWith('Error') || result.includes('Failed'));
        const isBrowserTool = call.toolName.startsWith('browser_');

        if (isToolError) {
          if (isBrowserTool) {
            consecutiveBrowserErrors++;
            // Only escalate to slow visual screenshot if browser fails 2+ times consecutively
            if (consecutiveBrowserErrors >= 2) {
              lastActionHadError = true;
              console.warn(`⚠️ [Agent] Repeated issue in "${call.toolName}" (${consecutiveBrowserErrors}x). Enabling last-resort visual inspection for next turn.`);
            } else {
              lastActionHadError = false;
              console.log(`[Agent] Minor selector issue in "${call.toolName}" (1st attempt). Providing fast DOM selector hints without screenshot delay.`);
            }
          } else {
            lastActionHadError = true;
            console.warn(`⚠️ [Agent] Issue detected in "${call.toolName}". Enabling visual inspection for next turn.`);
          }
        } else {
          lastActionHadError = false;
          if (isBrowserTool) {
            consecutiveBrowserErrors = 0;
          }
        }

        const isQrOrPaymentLinkTask = /\bqr\b|qr\s*code|upi|payment\s*link|link.*pay|pay.*link/i.test(task);

        if (
          call.toolName === 'browser_extract_qr_code' ||
          call.toolName === 'browser_checkout_and_extract_qr' ||
          call.toolName === 'browser_batch_actions'
        ) {
          if (typeof result === 'string' && result.includes('Successfully extracted UPI payment link')) {
            screenshotDelivered = true;
          } else if (call.toolName !== 'browser_batch_actions') {
            // Enable visual inspection on the next turn so the agent can see if "Generate QR" or "UPI" needs to be clicked
            forceVisualInspection = true;
          }
        } else if (call.toolName === 'browser_screenshot') {
          if (typeof result === 'string' && result.includes('delivered to the user successfully')) {
            screenshotDelivered = true;
            if (requestsScreenshot && !isQrOrPaymentLinkTask) {
              isFinish = true;
              finishSummary = 'Captured and sent the requested browser screenshot.';
            }
          }
          forceVisualInspection = true;
        } else if (call.toolName === 'send_sandbox_image') {
          if (typeof result === 'string' && result.includes('Successfully delivered image')) {
            screenshotDelivered = true;
          }
          forceVisualInspection = true;
        } else if (call.toolName === 'desktop_screenshot') {
          if (typeof result === 'string' && result.includes('delivered to the user successfully')) {
            screenshotDelivered = true;
          }
          forceVisualInspection = true;
        }

        if (call.toolName === 'finish') {
          const summaryStr = String(args.summary || '');
          const upiMatch = summaryStr.match(/(upi:\/\/pay\?[^\s"'>)\]]+)/i);
          if (upiMatch?.[1] && !screenshotDelivered) {
            const delivered = await browser.deliverStandaloneQrForUri(upiMatch[1]);
            if (delivered) {
              screenshotDelivered = true;
            }
          }

          const isErrorSummary = /fail|error|unable|cannot|could not|crashed|aborted|segmentation fault|out of memory|killed/i.test(summaryStr);
          if (requestsScreenshot && !screenshotDelivered && !isErrorSummary && finishVisualRejections < 2) {
            finishVisualRejections++;
            console.warn(`[Agent] finish called, but user explicitly requested an image/QR/screenshot which has not been captured yet! (rejection ${finishVisualRejections}/2)`);
            isFinish = false;
            result = isQrOrPaymentLinkTask
              ? 'Error: The user requested a QR code or UPI payment link, and it has not been delivered yet! Call "browser_checkout_and_extract_qr" or "browser_extract_qr_code" before calling finish.'
              : 'Error: The user explicitly requested an image or screenshot. You have NOT delivered an image yet! You MUST call send_sandbox_image (for sandbox/Blender renders), desktop_screenshot (for desktop apps), or browser_screenshot (for web pages) before you can finish the task.';
          } else {
            isFinish = true;
            finishSummary = args.summary || (typeof result === 'string' ? result : JSON.stringify(result));
          }
        }

        const safeValue =
          typeof result === 'string'
            ? result
            : result === undefined
            ? 'undefined'
            : (JSON.stringify(result) ?? '');

        toolResults.push({
          type: 'tool-result',
          toolCallId: call.toolCallId,
          toolName: call.toolName,
          output: {
            type: 'text',
            value: safeValue
          }
        });
        if (isFinish) break;
      }

      const toolMsg: ModelMessage = {
        role: 'tool',
        content: toolResults
      };
      messages.push(toolMsg);
      saveMessage(chatId, 'tool', toolMsg.content).catch(() => {});

      if (isFinish) {
        console.log(`[Agent] Task finished! Summary: ${finishSummary}`);
        await browser.checkpointSessionBeforePause().catch(() => {});
        if (shouldCloseBrowser) {
          await browser.close().catch(() => {});
        }
        return finishSummary;
      }
    } else {
      const textTrim = (response.text || '').trim();
      const reasoningText = response.reasoningText || (response as any).reasoning || '';
      const reasoningTrim = typeof reasoningText === 'string' ? reasoningText.trim() : '';

      // If text is empty, check if reasoning content was generated
      if (!textTrim) {
        if (reasoningTrim) {
          consecutiveThinkingOnlyTurns++;
          console.log(`[Agent] Model returned reasoning block without text or tools on step ${steps} (${consecutiveThinkingOnlyTurns}/3). Preserving assistant turn.`);
          log(`💭 Thinking: ${reasoningTrim.slice(0, 150)}...`);

          const respReasoningPart = response.responseMessages
            ?.flatMap((m: any) => Array.isArray(m.content) ? m.content : [])
            ?.find((p: any) => p?.type === 'reasoning');
          const providerOptions = respReasoningPart?.providerOptions || (response as any).providerMetadata;

          const reasoningBlock: any = { type: 'reasoning', text: reasoningTrim };
          if (providerOptions) reasoningBlock.providerOptions = providerOptions;

          const assistantTurn: ModelMessage = {
            role: 'assistant',
            content: [reasoningBlock]
          };
          messages.push(assistantTurn);
          await saveMessage(chatId, 'assistant', assistantTurn.content);

          if (consecutiveThinkingOnlyTurns >= 3) {
            log('🛑 [Agent] Stopping task: model returned 3 thinking-only responses without acting.');
            if (shouldCloseBrowser) await browser.close().catch(() => {});
            return 'Task stopped: Model returned 3 consecutive thinking-only responses without taking action.';
          }

          consecutiveSilentTurns = 0;
          messages.push({
            role: 'user',
            content: '[System Note]: You have completed your reasoning/planning. You MUST now call a tool (run_bash, browser_navigate, browser_click, finish, etc.) to execute the action.'
          });
          continue;
        }


        // Neither text nor reasoning nor tools were produced: silent/empty turn
        consecutiveSilentTurns++;
        console.warn(`[Agent] Model returned empty response (silent turn ${consecutiveSilentTurns}/3) on step ${steps}.`);

        if (consecutiveSilentTurns >= 3) {
          log('🛑 [Agent] Stopping task: 3 consecutive silent/empty attempts detected without action.');
          if (shouldCloseBrowser) await browser.close().catch(() => {});
          return 'Task stopped: Model returned 3 consecutive empty responses without taking action.';
        }

        messages.push({
          role: 'user',
          content: '[System Note]: You did not call any tools or output any action. Please proceed with executing the task using the available web browser or desktop tools.'
        });
        continue;
      }

      // Valid text returned: reset consecutive counters
      consecutiveSilentTurns = 0;

      const assistantContent: any = reasoningTrim
        ? [{ type: 'reasoning', text: reasoningTrim }, { type: 'text', text: response.text }]
        : response.text;

      // If no actions have been executed yet and the user requested an action, do not conclude on pure speech:
      const isActionRequest = /navigate|open|go to|search|find|click|scroll|login|type|screenshot|screen\s*shot|blinkit|fast\.com|run|execute|install|render|create|build|generate|download|code|script|bash|terminal|blender/i.test(task);
      if (!initialThoughtPrompted && recentActions.length === 0 && isActionRequest) {
        console.log(`[Agent] Model generated thoughts without calling tools on action request. Prompting to execute.`);
        initialThoughtPrompted = true;
        messages.push({ role: 'assistant', content: assistantContent });
        messages.push({
          role: 'user',
          content: '[System Note]: You stated your thought, but you have not executed any tools yet. Please call the appropriate browser or desktop tool to perform the action.'
        });
        continue;
      }

      // If user requested a screenshot or image, prompt to deliver it (capped at 2 visual nudges to avoid runaway loops)
      if (requestsScreenshot && !screenshotDelivered) {
        visualNudges++;
        if (visualNudges <= 2) {
          console.log(`[Agent] Model replied text without screenshot on visual-request task (nudge ${visualNudges}/2). Prompting for screenshot/image.`);
          messages.push({ role: 'assistant', content: assistantContent });
          messages.push({
            role: 'user',
            content: '[System Note]: The user specifically asked for an image or screenshot. Please deliver the image using send_sandbox_image, desktop_screenshot, or browser_screenshot before finishing.'
          });
          continue;
        }
        console.log(`[Agent] Model replied text without screenshot after 2 visual nudges. Concluding with model response.`);
      }

      // If the model generated text and no further tool execution is needed, then it has truly answered
      console.log(`[Agent] Assistant replied without tools: "${response.text}"`);
      const msg: ModelMessage = { role: 'assistant', content: assistantContent };
      messages.push(msg);
      await saveMessage(chatId, 'assistant', assistantContent);
      await browser.checkpointSessionBeforePause().catch(() => {});
      if (shouldCloseBrowser) {
        await browser.close().catch(() => {});
      }
      return response.text || "Task completed.";
    }
  }

  await browser.checkpointSessionBeforePause().catch(() => {});
  if (shouldCloseBrowser) {
    await browser.close().catch(() => {});
  }
  return context.stop ? "Task was manually stopped by the user." : "Task completed.";
}
