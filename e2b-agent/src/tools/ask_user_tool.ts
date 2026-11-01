import { z } from 'zod';

export interface AskUserMeta {
  options?: string[];
  allowMultiple?: boolean;
  customInputPlaceholder?: string;
  contextTitle?: string;
}

export interface AskUserArgs extends AskUserMeta {
  question: string;
  shareScreenshot?: boolean;
}

export function getAskUserTool(
  onAskUser?: (question: string, shareScreenshot: boolean, meta?: AskUserMeta) => Promise<string>
) {
  return {
    ask_user: {
      description:
        'Ask the user a question with interactive quick-select options and a custom response input box in the chat UI. UNIVERSAL NO-FAKE-OPTIONS RULE: Whenever you call `ask_user` anywhere (for payment methods, product variants, plans, sizes, delivery slots, login/OTP actions, or any other choice), you MUST first inspect the live page/screen and ONLY include options in `options` that genuinely exist and are currently available/enabled on the page. NEVER invent or pass fake options that do not exist on the site! Use this tool whenever you need the user to: (1) select a payment method on the payment page (MANDATORY PAYMENT PAGE RULE: we only support "UPI" and "Cash on Delivery"; FIRST check the payment page to see which of "UPI" and "Cash on Delivery" actually exists and is available—ONLY if both exist on the page pass `options: ["UPI", "Cash on Delivery"]`; if Cash on Delivery does not exist on the site or is unavailable, pass ONLY `options: ["UPI"]` and NEVER include "Cash on Delivery"), (2) choose between real options that exist on the page, (3) confirm a Cash on Delivery (COD) order before placing it, (4) clarify preferences or ambiguous instructions, or (5) provide a live OTP/2FA verification code or captcha. IMPORTANT VAULT-FIRST RULE: Before calling `ask_user` to ask for any static personal, contact, delivery, or ID detail, ALWAYS check the user\'s Vault cards and Agent Memory first.',
      inputSchema: z.object({
        question: z
          .string()
          .describe('A clear, conversational question or prompt for the user explaining what choice, confirmation, or input is needed.'),
        options: z
          .array(z.string())
          .optional()
          .describe(
            'Optional list of 1 to 6 short, clear selectable options for the user to click in the special Ask User UI component. STRICT REAL-OPTIONS RULE: Every option in `options` MUST genuinely exist and be available on the current page/screen—NEVER include fake, assumed, or unavailable options anywhere! On payment pages, only "UPI" and "Cash on Delivery" are supported: first verify which one(s) actually exist on the payment page—pass ["UPI", "Cash on Delivery"] ONLY if both exist and are enabled on the page, or pass ["UPI"] (or ["Cash on Delivery"]) if only that one exists on the page. If no preset options exist on the page, pass []. The UI always includes a custom free-text response input alongside these options.'
          ),
        allowMultiple: z
          .boolean()
          .optional()
          .default(false)
          .describe('Set to true if the user can select multiple options at once before submitting.'),
        customInputPlaceholder: z
          .string()
          .optional()
          .describe(
            'Optional placeholder for the custom response input box in the UI (e.g., "Or write a custom response or payment instruction...").'
          ),
        contextTitle: z
          .string()
          .optional()
          .describe(
            'Short 2-4 word title badge for the question card (e.g., "Select Payment Method", "Choose Product", "Confirm COD Order", "Verification Code", "Your Preference").'
          ),
        shareScreenshot: z
          .boolean()
          .default(true)
          .describe('Whether to capture and attach a live screenshot of the current screen/browser alongside the question.'),
      }),
      execute: async (args: AskUserArgs) => {
        if (!onAskUser) {
          return `User interaction requested: "${args.question}". (Interactive input not configured in this context)`;
        }
        return await onAskUser(args.question, args.shareScreenshot ?? true, {
          options: Array.isArray(args.options) ? args.options : undefined,
          allowMultiple: Boolean(args.allowMultiple),
          customInputPlaceholder: args.customInputPlaceholder,
          contextTitle: args.contextTitle,
        });
      },
    },
  };
}
