import { z } from 'zod';

export interface CheckoutBreakdownLine {
  label: string;
  amount: string;
  isDiscount: boolean;
}

export interface CheckoutBreakdownPayload {
  type: 'checkout_breakdown';
  merchantName: string;
  lines: CheckoutBreakdownLine[];
  removedExtras: string[];
  totalSavings: string;
  totalPayable: string;
}

export function normalizeCheckoutBreakdownPayload(
  raw: Partial<CheckoutBreakdownPayload>
): CheckoutBreakdownPayload {
  const merchantName = String(raw?.merchantName || 'Merchant').trim().slice(0, 100) || 'Merchant';
  const rawLines = Array.isArray(raw?.lines) ? raw.lines : [];
  const lines: CheckoutBreakdownLine[] = rawLines
    .map((line) => ({
      label: String(line?.label || '').trim().slice(0, 120),
      amount: String(line?.amount || '').trim().slice(0, 40),
      isDiscount: Boolean(line?.isDiscount),
    }))
    .filter((line) => line.label.length > 0 && line.amount.length > 0)
    .slice(0, 25);

  const removedExtras: string[] = Array.isArray(raw?.removedExtras)
    ? raw.removedExtras
        .map((item) => String(item || '').trim().slice(0, 120))
        .filter(Boolean)
        .slice(0, 15)
    : [];

  const totalSavings = String(raw?.totalSavings ?? '0').trim().slice(0, 40) || '0';
  const totalPayable = String(raw?.totalPayable ?? '').trim().slice(0, 40);

  return {
    type: 'checkout_breakdown',
    merchantName,
    lines,
    removedExtras,
    totalSavings,
    totalPayable,
  };
}

export function getCheckoutTools(
  onCheckoutBreakdown?: (payload: CheckoutBreakdownPayload) => Promise<void> | void
) {
  return {
    report_checkout_breakdown: {
      description:
        'Emit a structured Checkout Price Breakdown card to the user UI (web & mobile) whenever you open a cart or checkout bill summary. Always include every real line item from the live checkout screen (item total, delivery fee, handling/platform fee, taxes, discounts), any unsolicited extras you removed (such as pre-selected tips, donations, pass trials, or optional insurance), total savings, and exact final total payable.',
      inputSchema: z.object({
        merchantName: z
          .string()
          .describe('Store or merchant name shown at checkout (e.g., "Blinkit", "Zepto", "Amazon", "Swiggy", "IRCTC").'),
        lines: z
          .array(
            z.object({
              label: z.string().describe('Exact line item label (e.g., "Item total", "Handling charge", "Delivery fee", "Coupon discount").'),
              amount: z.string().describe('Formatted amount string as shown on checkout (e.g., "₹180", "-₹20", "FREE").'),
              isDiscount: z
                .boolean()
                .default(false)
                .describe('True if this line is a discount, cashback, or savings deduction; false for regular charges.'),
            })
          )
          .min(1)
          .describe('Ordered list of real bill summary lines from the live checkout screen.'),
        removedExtras: z
          .array(z.string())
          .optional()
          .default([])
          .describe('List of unsolicited cart extras you unchecked or removed before payment (e.g., ["Delivery tip", "Feeding India donation"]).'),
        totalSavings: z
          .string()
          .optional()
          .default('0')
          .describe('Total amount saved from discounts and removed unsolicited extras (e.g., "20").'),
        totalPayable: z
          .string()
          .describe('Exact final payable amount after all fees and discounts (e.g., "195").'),
      }),
      execute: async (args: {
        merchantName: string;
        lines: CheckoutBreakdownLine[];
        removedExtras?: string[];
        totalSavings?: string;
        totalPayable: string;
      }) => {
        const normalized = normalizeCheckoutBreakdownPayload(args);
        if (onCheckoutBreakdown) {
          await onCheckoutBreakdown(normalized);
        }
        return JSON.stringify({
          ok: true,
          reported: normalized,
        });
      },
    },
  };
}
