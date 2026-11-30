import type { TransactionType } from '../features/ledger/ledger.types';

export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  Accounts: undefined;
  CreateAccount: undefined;
  AccountDetail: { accountId: string };
  Transaction: {
    accountId: string;
    type: TransactionType;
  };
  Transactions: { accountId: string };
};