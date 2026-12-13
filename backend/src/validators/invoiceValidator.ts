
import { z } from 'zod';

export const createInvoiceSchema = z.object({
  quotation_id: z.number().int().positive(
    'Please select an accepted quotation',
  ),

  invoice_date: z.string().date(
    'Enter a valid invoice date',
  ),

  due_date: z.string()
    .date('Enter a valid due date')
    .nullable()
    .optional(),

  notes: z.string()
    .max(5000, 'Notes cannot exceed 5000 characters')
    .optional()
    .default(''),
}).superRefine((data, ctx) => {
  if (data.due_date && data.due_date < data.invoice_date) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['due_date'],
      message: 'Due date cannot be before invoice date',
    });
  }
});

export const invoiceIdParamsSchema = z.object({
  id: z.coerce.number().int().positive(
    'Invalid invoice ID',
  ),
});

// Direct Invoice Item Schema
const directInvoiceItemSchema = z.object({
  product_id: z.number().int().positive(
    'Please select a valid product',
  ),

  quantity: z.string()
    .regex(
      /^\d{1,10}(\.\d{1,3})?$/,
      'Enter a valid quantity (maximum 3 decimal places)',
    )
    .refine(
      (value) => Number.isFinite(Number(value)) && Number(value) > 0,
      'Quantity must be greater than zero',
    ),

  discount_amount: z.string()
    .regex(
      /^\d{1,13}(\.\d{1,2})?$/,
      'Enter a valid discount amount',
    ),
});

// Direct Invoice Schema
export const createDirectInvoiceSchema = z.object({
  customer_id: z.number().int().positive(
    'Please select a customer',
  ),

  invoice_date: z.string().date(
    'Enter a valid invoice date',
  ),

  due_date: z.string()
    .date('Enter a valid due date')
    .nullable()
    .optional(),

  notes: z.string()
    .max(5000, 'Notes cannot exceed 5000 characters')
    .optional()
    .default(''),

  // Invoice-level GST rates
  cgst_rate: z.number()
    .min(0, 'CGST rate cannot be negative')
    .max(100, 'CGST rate cannot exceed 100'),

  sgst_rate: z.number()
    .min(0, 'SGST rate cannot be negative')
    .max(100, 'SGST rate cannot exceed 100'),

  igst_rate: z.number()
    .min(0, 'IGST rate cannot be negative')
    .max(100, 'IGST rate cannot exceed 100'),

  items: z.array(directInvoiceItemSchema)
    .min(1, 'Add at least one product'),
}).superRefine((data, ctx) => {
  if (
    data.due_date &&
    data.due_date < data.invoice_date
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['due_date'],
      message: 'Due date cannot be before invoice date',
    });
  }

  const productIds = data.items.map(
    (item) => item.product_id,
  );

  if (new Set(productIds).size !== productIds.length) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['items'],
      message:
        'Duplicate products are not allowed. Update the existing product row instead.',
    });
  }
});
