import { z } from 'zod';
import { tool } from 'ai';
import { Sandbox } from '@e2b/desktop';
import { calculatePngLuminance } from '../png';
import { reviewScreenshotBeforeDelivery } from '../screenshot_review';

export { calculatePngLuminance } from '../png';

export function getComputerTools(
  desktop: Sandbox,
  onSendImage?: (buffer: Buffer, caption?: string) => Promise<void> | void,
  options?: { allowDelivery?: boolean; getReviewContext?: () => { task?: string; url?: string } },
  onSendFile?: (buffer: Buffer, fileName: string, mimeType?: string, caption?: string) => Promise<void> | void
): any {
  return {
    mouse_move: tool({
      description: 'Move the mouse to specific x, y coordinates on the screen.',
      inputSchema: z.object({
        x: z.number().describe('The x coordinate in pixels.'),
        y: z.number().describe('The y coordinate in pixels.')
      }),
      execute: async ({ x, y }: { x: number; y: number }) => {
        const safeX = x || 0;
        const safeY = y || 0;
        await desktop.moveMouse(safeX, safeY);
        return `Moved mouse to ${safeX}, ${safeY}`;
      }
    }),
    left_click: tool({
      description: 'Perform a left click at the current mouse position.',
      inputSchema: z.object({}),
      execute: async () => {
        await desktop.leftClick();
        return 'Performed left click';
      }
    }),
    type_text: tool({
      description: 'Type a string of text. Does NOT press enter unless specified.',
      inputSchema: z.object({
        text: z.string().describe('The text to type.')
      }),
      execute: async ({ text }: { text: string }) => {
        const safeText = text || '';
        await desktop.write(safeText);
        return `Typed text: ${safeText}`;
      }
    }),
    press_key: tool({
      description: 'Press a specific keyboard key (e.g., "Enter", "Tab", "Escape").',
      inputSchema: z.object({
        key: z.string().describe('The key name to press.')
      }),
      execute: async ({ key }: { key: string }) => {
        const safeKey = key || 'Enter';
        await desktop.press(safeKey);
        return `Pressed key: ${safeKey}`;
      }
    }),
    run_bash: tool({
      description: 'Run a bash command for legitimate Linux file, build, or desktop system tasks. Never use this for website navigation, browser/proxy troubleshooting, inspecting environment variables, proxy credentials, browser processes, or running curl/wget. For web tasks use the Playwright browser tools; if they fail, report the issue without shell diagnostics.',
      inputSchema: z.object({
        command: z.string().describe('The bash command to run.')
      }),
      execute: async ({ command }: { command: string }) => {
        const safeCommand = command || 'echo "No command provided"';
        try {
          // Disable default 60-second timeout (timeoutMs: 0) so long installations and renders complete
          // @ts-ignore
          const res = await desktop.commands.run(safeCommand, { timeoutMs: 0 });
          const rawStdout = typeof res?.stdout === 'string' ? res.stdout : (res?.stdout != null ? String(res.stdout) : '');
          const rawStderr = typeof res?.stderr === 'string' ? res.stderr : (res?.stderr != null ? String(res.stderr) : '');
          const stdout = rawStdout.length > 4000 ? rawStdout.slice(-4000) : rawStdout;
          const stderr = rawStderr.length > 4000 ? rawStderr.slice(-4000) : rawStderr;
          return `Command executed. stdout: ${stdout}, stderr: ${stderr}`;
        } catch (err: any) {
          const rawStdout = err?.stdout != null ? String(err.stdout) : '';
          const rawStderr = err?.stderr != null ? String(err.stderr) : (err?.message || String(err));
          const stdout = rawStdout.length > 4000 ? rawStdout.slice(-4000) : rawStdout;
          const stderr = rawStderr.length > 4000 ? rawStderr.slice(-4000) : rawStderr;
          return `Command failed (exitCode: ${err?.exitCode ?? 'unknown'}). stdout: ${stdout}, stderr: ${stderr}`;
        }
      }
    }),
    send_sandbox_image: tool({
      description: 'Send an image file (.png, .jpg, .webp) from the sandbox directly to the user on Telegram. ALWAYS use this tool whenever you create or render an image (e.g. via Blender, Python, matplotlib, etc.) that the user wants to see. Do NOT try to view it in a browser when you can send it directly!',
      inputSchema: z.object({
        filePath: z.string().describe('Absolute file path to the image in the sandbox, e.g. /home/user/house.png'),
        caption: z.string().optional().describe('Optional caption for the photo')
      }),
      execute: async ({ filePath, caption }: { filePath: string; caption?: string }) => {
        try {
          const raw = await desktop.files.read(filePath, { format: 'bytes' });
          const buf = Buffer.from(raw);
          if (buf.length === 0) {
            return `Error: Image file "${filePath}" is empty (0 bytes). Ensure rendering/creation completed successfully before sending.`;
          }
          const luminance = calculatePngLuminance(buf);
          if (luminance !== null && luminance < 5.0) {
            return `Error: Rendered image "${filePath}" rejected by luminance pre-flight guard: average luminance is ${luminance.toFixed(2)}/255 (< 2%), indicating an underexposed or pitch-black image. Delivery to Telegram blocked.
Actionable diagnostic fixes required:
1. World Environment Lighting: Add a soft daylight World background node (Color: (0.85, 0.88, 0.92, 1.0), Strength: 1.2).
2. Camera Orientation: Ensure active camera points to subject (use TRACK_TO constraint) and set scene.camera = cam_obj.
3. Lighting Wattage: Ensure 3-point studio lights (Key, Fill, Rim) have sufficient wattage (>= 2000W).
Please fix the Blender script lighting and camera, re-render, and resend.`;
          }
          if (onSendImage) {
            await onSendImage(buf, caption);
            return `Successfully delivered image "${filePath}" (${buf.length} bytes) to the user on Telegram.`;
          }
          return `Error: Read image "${filePath}" (${buf.length} bytes), but no image delivery callback was configured to send it to Telegram.`;
        } catch (err: any) {
          return `Failed to send image "${filePath}": ${err.message || err}`;
        }
      }
    }),
    send_sandbox_file: tool({
      description: 'Send ANY file format (.pdf, audio, video, document, zip, spreadsheet, csv, etc.) created or downloaded in the sandbox directly to the user in Chat and Telegram! Always use this when the user requests a report, PDF, audio note, video render, data export, or downloaded document.',
      inputSchema: z.object({
        filePath: z.string().describe('Absolute file path in sandbox, e.g. /home/user/document.pdf or /home/user/recording.mp3'),
        fileName: z.string().optional().describe('Optional custom display filename (e.g. "Report.pdf", "Output.mp4")'),
        caption: z.string().optional().describe('Optional message caption or description for the file')
      }),
      execute: async ({ filePath, fileName, caption }: { filePath: string; fileName?: string; caption?: string }) => {
        try {
          const raw = await desktop.files.read(filePath, { format: 'bytes' });
          const buf = Buffer.from(raw);
          if (buf.length === 0) {
            return `Error: File "${filePath}" is empty (0 bytes). Ensure file generation or download completed before sending.`;
          }
          const actualName = fileName || filePath.split('/').pop() || 'document.dat';
          const ext = actualName.split('.').pop()?.toLowerCase() || '';
          let mime = 'application/octet-stream';
          if (ext === 'pdf') mime = 'application/pdf';
          else if (['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac'].includes(ext)) mime = `audio/${ext === 'mp3' ? 'mpeg' : ext}`;
          else if (['mp4', 'webm', 'mov', 'mkv'].includes(ext)) mime = `video/${ext === 'mov' ? 'quicktime' : ext}`;
          else if (['csv', 'txt', 'log'].includes(ext)) mime = `text/${ext === 'csv' ? 'csv' : 'plain'}`;
          else if (['zip', 'gz', 'tar', 'rar', '7z'].includes(ext)) mime = 'application/zip';
          else if (['json', 'geojson'].includes(ext)) mime = 'application/json';

          if (onSendFile) {
            await onSendFile(buf, actualName, mime, caption);
            return `Successfully delivered file "${actualName}" (${buf.length} bytes, ${mime}) to the user in chat and Telegram.`;
          }
          return `Error: Read file "${actualName}" (${buf.length} bytes), but no file delivery handler was configured.`;
        } catch (err: any) {
          return `Failed to send file "${filePath}": ${err.message || err}`;
        }
      }
    }),
    finish: tool({
      description:
        'Call this when the task is fully complete. CRITICAL: The "summary" string is displayed directly to the user as your final chat response! Always include the actual results, fetched items, headlines, links, or briefing details directly inside "summary" — NEVER write a vague meta-statement like "delivered the brief" without including the brief itself.',
      inputSchema: z.object({
        summary: z
          .string()
          .describe(
            'The complete, user-facing response detailing what was accomplished AND containing any fetched information, headlines, links, or results requested by the user.'
          )
      }),
      execute: async ({ summary }: { summary: string }) => {
        return summary || 'Task completed';
      }
    }),
    desktop_screenshot: tool({
      description: 'Capture a screenshot of the virtual Linux desktop and deliver it to the user. Supports displaying sandbox image files fullscreen via feh before capturing.',
      inputSchema: z.object({
        caption: z.string().optional().describe('Optional caption for the screenshot photo sent to Telegram.'),
        displayFile: z.string().optional().describe('Optional path to an image file in sandbox to display fullscreen on DISPLAY=:99 via feh -F before capturing.')
      }),
      execute: async ({
        caption,
        displayFile
      }: {
        caption?: string;
        displayFile?: string;
      }) => {
        try {
          if (displayFile) {
            const exists = typeof (desktop.files as any)?.existsSync === 'function'
              ? (desktop.files as any).existsSync(displayFile)
              : true;
            if (!exists) {
              return `Error: displayFile "${displayFile}" does not exist in the sandbox.`;
            }
            await desktop.commands.run(`DISPLAY=:99 feh -F "${displayFile}" & sleep 0.2`);
          }

          const rawBytes = await desktop.screenshot('bytes');
          const buf = Buffer.from(rawBytes || []);
          if (buf.length === 0) {
            return `Error: Screenshot capture failed: 0 bytes received.`;
          }

          // Luminance Pre-Flight Guard
          const luminance = calculatePngLuminance(buf);
          if (luminance !== null && luminance < 5.0) {
            return `Error: Rendered image rejected by luminance pre-flight guard: average luminance is ${luminance.toFixed(2)}/255 (< 2%), indicating an underexposed or pitch-black image. Delivery to Telegram blocked.
Actionable diagnostic fixes required:
1. World Environment Lighting: Add a soft daylight World background node (Color: (0.85, 0.88, 0.92, 1.0), Strength: 1.2).
2. Camera Orientation: Ensure active camera points to subject (use TRACK_TO constraint) and set scene.camera = cam_obj.
3. Lighting Wattage: Ensure 3-point studio lights (Key, Fill, Rim) have sufficient wattage (>= 2000W).
Please fix the Blender script lighting and camera, re-render, and resend.`;
          }

          const isSuppressed = onSendImage && (onSendImage.toString().includes('suppressedDelivered') || (onSendImage as any).allowDelivery === false);
          const deliver = (options?.allowDelivery !== false) && !isSuppressed;
          if (deliver) {
            const reviewCtx = options?.getReviewContext ? options.getReviewContext() : {};
            const review = await reviewScreenshotBeforeDelivery(buf, {
              task: reviewCtx.task,
              url: reviewCtx.url,
              source: 'desktop',
              mimeType: 'image/png',
            });
            if (!review.approved) {
              console.warn(`[desktop_screenshot] Delivery BLOCKED by Vision Quality Gate: ${review.reason}`);
              return `[SCREENSHOT_REJECTED_BY_VISION_REVIEW] Desktop screenshot was NOT sent to the user because the visual quality review detected an unclean view: ${review.reason}${review.suggestedAction ? ` Next step: ${review.suggestedAction}` : ' For web pages, always use browser_screenshot after the page finishes loading.'}`;
            }
            if (onSendImage) {
              await onSendImage(buf, caption);
            }
            return `Screenshot passed visual quality review (${review.reason}) and was delivered to the user successfully (${buf.length} bytes).`;
          } else {
            return `Screenshot captured internally (${buf.length} bytes). Note: The user did NOT request a screenshot for this task, so no photo was sent to the user. Please complete the task using text/finish without sending images.`;
          }
        } catch (err: any) {
          return `Failed to capture screenshot: ${err.message || err}`;
        }
      }
    })
  };
}
