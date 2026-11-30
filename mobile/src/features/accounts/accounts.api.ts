import { gql } from '@apollo/client';

import { apolloClient, authContext } from '../../lib/apollo';
import type { Account, CreateAccountInput } from './accounts.types';

const ACCOUNT_FIELDS = gql`
  fragment AccountFields on Account {
    id
    accountNumber
    balance
    status
    createdAt
    updatedAt
  }
`;

const ACCOUNTS = gql`
  query Accounts {
    accounts {
      ...AccountFields
    }
  }
  ${ACCOUNT_FIELDS}
`;

const ACCOUNT = gql`
  query Account($accountId: ID!) {
    account(accountId: $accountId) {
      ...AccountFields
    }
  }
  ${ACCOUNT_FIELDS}
`;

const CREATE_ACCOUNT = gql`
  mutation CreateAccount($input: CreateAccountInput!) {
    createAccount(input: $input) {
      ...AccountFields
    }
  }
  ${ACCOUNT_FIELDS}
`;

export async function getAccounts(token: string): Promise<Account[]> {
  const { data } = await apolloClient.query<{ accounts: Account[] }>({
    query: ACCOUNTS,
    context: authContext(token),
  });

  if (!data) {
    throw new Error('No se pudieron cargar las cuentas.');
  }

  return data.accounts;
}

export async function getAccount(
  token: string,
  accountId: string,
): Promise<Account> {
  const { data } = await apolloClient.query<{ account: Account }>({
    query: ACCOUNT,
    variables: { accountId },
    context: authContext(token),
  });

  if (!data?.account) {
    throw new Error('No se pudo cargar la cuenta.');
  }

  return data.account;
}

export async function createAccount(
  token: string,
  input: CreateAccountInput,
): Promise<Account> {
  const { data } = await apolloClient.mutate<{
    createAccount: Account;
  }>({
    mutation: CREATE_ACCOUNT,
    variables: { input },
    context: authContext(token),
  });

  if (!data?.createAccount) {
    throw new Error('No se pudo confirmar la creación de la cuenta.');
  }

  return data.createAccount;
}
