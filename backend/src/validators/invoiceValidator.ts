import { z } from 'zod';

export const createInvoiceSchema = z.object({
  quotation_id: z.number().int().positive('Please select an accepted quotation'),

  invoice_date: z.string().date('Enter a valid invoice date'),

  due_date: z.string()
    .date('Enter a valid due date')
    .nullable()
    .optional(),

  notes: z.string().max(5000, 'Notes cannot exceed 5000 characters')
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
  id: z.coerce.number().int().positive('Invalid invoice ID'),
});