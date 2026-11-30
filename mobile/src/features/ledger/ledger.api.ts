import { gql } from '@apollo/client';

import { apolloClient, authContext } from '../../lib/apollo';

import type {
  AccountBalance,
  CreateTransactionInput,
  PaginatedTransactions,
  Transaction,
  TransactionsInput,
} from './ledger.types';

const TRANSACTION_FIELDS = gql`
  fragment TransactionFields on Transaction {
    id
    accountId
    amount
    type
    description
    createdAt
  }
`;

const CREATE_TRANSACTION = gql`
  mutation CreateTransaction($input: CreateTransactionInput!) {
    createTransaction(input: $input) {
      ...TransactionFields
    }
  }
  ${TRANSACTION_FIELDS}
`;

const TRANSACTIONS = gql`
  query Transactions($input: TransactionsInput!) {
    transactions(input: $input) {
      items {
        ...TransactionFields
      }
      total
      page
      limit
      totalPages
      hasNextPage
      hasPreviousPage
    }
  }
  ${TRANSACTION_FIELDS}
`;

const ACCOUNT_BALANCE = gql`
  query AccountBalance($accountId: ID!) {
    accountBalance(accountId: $accountId) {
      accountId
      balance
      totalCredits
      totalDebits
    }
  }
`;

export async function createTransaction(
  token: string,
  input: CreateTransactionInput,
): Promise<Transaction> {
  const { data } = await apolloClient.mutate<{
    createTransaction: Transaction;
  }>({
    mutation: CREATE_TRANSACTION,
    variables: { input },
    context: authContext(token),
  });

  if (!data?.createTransaction) {
    throw new Error('No se pudo confirmar la operación.');
  }

  return data.createTransaction;
}

export async function getTransactions(
  token: string,
  input: TransactionsInput,
): Promise<PaginatedTransactions> {
  const { data } = await apolloClient.query<{
    transactions: PaginatedTransactions;
  }>({
    query: TRANSACTIONS,
    variables: { input },
    context: authContext(token),
  });

  if (!data?.transactions) {
    throw new Error('No se pudieron cargar los movimientos.');
  }

  return data.transactions;
}

export async function getAccountBalance(
  token: string,
  accountId: string,
): Promise<AccountBalance> {
  const { data } = await apolloClient.query<{
    accountBalance: AccountBalance;
  }>({
    query: ACCOUNT_BALANCE,
    variables: { accountId },
    context: authContext(token),
  });

  if (!data?.accountBalance) {
    throw new Error('No se pudo consultar el balance.');
  }

  return data.accountBalance;
}
