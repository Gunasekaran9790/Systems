
import { z } from 'zod';
import Decimal from 'decimal.js';

// =========================================
// COMMON VALIDATORS
// =========================================

const positiveId = z.coerce.number().int().positive();

const dateSchema = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD')
  .refine((value) => {
    const date = new Date(`${value}T00:00:00Z`);

    return (
      !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value
    );
  }, 'Invalid calendar date');

const moneySchema = z.union([
  z.string().regex(/^\d{1,13}(\.\d{1,2})?$/),
  z.number().finite().positive(),
]).transform((value) => String(value));

// =========================================
// PAYMENT ID PARAMS
// =========================================

export const paymentIdParamsSchema = z.object({
  id: positiveId,
});

export const customerIdParamsSchema = z.object({
  customerId: positiveId,
});

// =========================================
// CREATE PAYMENT
// =========================================

export const createPaymentSchema = z.object({
  customer_id: positiveId,

  payment_date: dateSchema,

  amount: moneySchema,

  payment_method: z.enum([
    'CASH',
    'BANK',
    'UPI',
    'CARD',
    'CHEQUE',
    'OTHER',
  ]),

  reference_no: z.string()
    .max(100)
    .nullable()
    .optional(),

  notes: z.string()
    .max(2000)
    .nullable()
    .optional(),

  allocations: z.array(
    z.object({
      invoice_id: positiveId,
      amount: moneySchema,
    })
  ).default([]),
}).superRefine((data, ctx) => {
  const invoiceIds = data.allocations.map(
    (item) => item.invoice_id
  );

  // Check duplicate invoices
  if (new Set(invoiceIds).size !== invoiceIds.length) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Duplicate invoice allocations are not allowed',
      path: ['allocations'],
    });
  }

  try {
    const paymentAmount = new Decimal(data.amount);

    if (!paymentAmount.isFinite() || paymentAmount.lte(0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Payment amount must be greater than zero',
        path: ['amount'],
      });

      return;
    }

    const allocatedAmount = data.allocations.reduce(
      (sum, item) => sum.plus(new Decimal(item.amount)),
      new Decimal(0)
    );

    if (allocatedAmount.gt(paymentAmount)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Total allocations cannot exceed payment amount',
        path: ['allocations'],
      });
    }
  } catch {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Invalid payment amount',
      path: ['amount'],
    });
  }
});

// =========================================
// PENDING INVOICES QUERY
// =========================================

export const pendingInvoicesQuerySchema = z.object({
  customer_id: positiveId,

  page: z.coerce.number()
    .int()
    .min(1)
    .default(1),

  limit: z.coerce.number()
    .int()
    .min(1)
    .max(100)
    .default(20),

  search: z.string()
    .max(100)
    .optional(),

  from_date: dateSchema.optional(),

  to_date: dateSchema.optional(),
}).superRefine((data, ctx) => {
  if (
    data.from_date &&
    data.to_date &&
    data.from_date > data.to_date
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'From date cannot be after to date',
      path: ['from_date'],
    });
  }
});

// =========================================
// PAYMENT LIST QUERY
// =========================================

export const paymentListQuerySchema = z.object({
  page: z.coerce.number()
    .int()
    .min(1)
    .default(1),

  limit: z.coerce.number()
    .int()
    .min(1)
    .max(100)
    .default(20),

  customer_id: positiveId.optional(),

  search: z.string()
    .max(100)
    .optional(),

  from_date: dateSchema.optional(),

  to_date: dateSchema.optional(),
}).superRefine((data, ctx) => {
  if (
    data.from_date &&
    data.to_date &&
    data.from_date > data.to_date
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'From date cannot be after to date',
      path: ['from_date'],
    });
  }
});
