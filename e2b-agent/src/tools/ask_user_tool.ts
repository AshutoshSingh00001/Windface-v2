import { z } from 'zod';

export interface AskUserArgs {
  question: string;
  shareScreenshot?: boolean;
}

export function getAskUserTool(
  onAskUser?: (question: string, shareScreenshot: boolean) => Promise<string>
) {
  return {
    ask_user: {
      description:
        'Ask the user for help, credentials, OTP/2FA verification code, captcha assistance, or clarification when stuck at a login screen, security challenge, or ambiguous requirement. Can optionally share a screenshot of the current page with the user.',
      inputSchema: z.object({
        question: z
          .string()
          .describe('A clear, conversational question or explanation for the user detailing what is needed to proceed.'),
        shareScreenshot: z
          .boolean()
          .default(true)
          .describe('Whether to capture and send a live screenshot of the current screen/browser to the user on Telegram.'),
      }),
      execute: async (args: AskUserArgs) => {
        if (!onAskUser) {
          return `User interaction requested: "${args.question}". (Interactive input not configured in this context)`;
        }
        return await onAskUser(args.question, args.shareScreenshot ?? true);
      },
    },
  };
}
