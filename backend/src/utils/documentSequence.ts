
import type {
  PoolConnection,
  RowDataPacket,
} from 'mysql2/promise';

export type DocumentType = 'QT' | 'INV' | 'IN' | 'PAY';

interface SequenceRow extends RowDataPacket {
  last_number: number | string;
}

/**
 * Gets the Indian financial year from a YYYY-MM-DD date.
 *
 * April to March:
 * 2026-04-01 to 2027-03-31 = 26-27
 */
export const getFinancialYear = (date: string): string => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);

  if (!match) {
    throw new Error('Invalid document date');
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const parsedDate = new Date(
    Date.UTC(year, month - 1, day),
  );

  if (
    parsedDate.getUTCFullYear() !== year ||
    parsedDate.getUTCMonth() !== month - 1 ||
    parsedDate.getUTCDate() !== day
  ) {
    throw new Error('Invalid document date');
  }

  const startYear = month >= 4 ? year : year - 1;
  const endYear = startYear + 1;

  return (
    `${String(startYear).slice(-2)}-` +
    `${String(endYear).slice(-2)}`
  );
};

/**
 * Allocates the next number for a document type and
 * financial year.
 *
 * IMPORTANT:
 * Call this inside the same database transaction
 * used to insert the document.
 */
export const getNextDocumentNumber = async (
  connection: PoolConnection,
  documentType: DocumentType,
  documentDate: string,
): Promise<string> => {
  const financialYear = getFinancialYear(documentDate);

  // Create the sequence row if it does not exist.
  // The unique index prevents duplicate sequence rows.
  await connection.execute(
    `INSERT INTO document_sequences
      (document_type, financial_year, last_number)
     VALUES (?, ?, 0)
     ON DUPLICATE KEY UPDATE
       last_number = last_number`,
    [documentType, financialYear],
  );

  // Lock this particular document type/FY counter.
  const [rows] = await connection.execute<SequenceRow[]>(
    `SELECT last_number
     FROM document_sequences
     WHERE document_type = ?
       AND financial_year = ?
     FOR UPDATE`,
    [documentType, financialYear],
  );

  if (!rows.length) {
    throw new Error('Unable to allocate document number');
  }

  const nextNumber = Number(rows[0].last_number) + 1;

  await connection.execute(
    `UPDATE document_sequences
     SET last_number = ?
     WHERE document_type = ?
       AND financial_year = ?`,
    [nextNumber, documentType, financialYear],
  );

  return (
    `${documentType}-${financialYear}-` +
    String(nextNumber).padStart(5, '0')
  );
};
