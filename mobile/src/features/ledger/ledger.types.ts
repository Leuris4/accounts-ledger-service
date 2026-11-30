export type TransactionType = 'CREDIT' | 'DEBIT';

export interface Transaction {
  id: string;
  accountId: string;
  amount: string;
  type: TransactionType;
  description: string | null;
  createdAt: string;
}

export interface CreateTransactionInput {
  accountId: string;
  amount: string;
  type: TransactionType;
  description?: string;
  idempotencyKey: string;
}

export interface TransactionsInput {
  accountId: string;
  type?: TransactionType;
  fromDate?: string;
  toDate?: string;
  page?: number;
  limit?: number;
}

export interface PaginatedTransactions {
  items: Transaction[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface AccountBalance {
  accountId: string;
  balance: string;
  totalCredits: string;
  totalDebits: string;
}