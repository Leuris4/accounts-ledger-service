import { Alert } from 'react-native';

import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';

import { CombinedGraphQLErrors } from '@apollo/client/errors';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { AccountsScreen } from '../src/features/accounts/screens/AccountsScreen';
import { CreateAccountScreen } from '../src/features/accounts/screens/CreateAccountScreen';
import { AccountDetailScreen } from '../src/features/accounts/screens/AccountDetailScreen';

import { TransactionScreen } from '../src/features/ledger/screens/TransactionScreen';
import { TransactionsScreen } from '../src/features/ledger/screens/TransactionsScreen';

import {
  createAccount,
  getAccount,
  getAccounts,
} from '../src/features/accounts/accounts.api';

import {
  createTransaction,
  getAccountBalance,
  getTransactions,
} from '../src/features/ledger/ledger.api';

import { me } from '../src/features/auth/auth.api';

import type { Account } from '../src/features/accounts/accounts.types';

import type {
  Transaction,
  PaginatedTransactions,
} from '../src/features/ledger/ledger.types';

import type { RootStackParamList } from '../src/navigation/navigation.types';

jest.mock('../src/features/accounts/accounts.api', () => ({
  createAccount: jest.fn(),
  getAccount: jest.fn(),
  getAccounts: jest.fn(),
}));

jest.mock('../src/features/ledger/ledger.api', () => ({
  createTransaction: jest.fn(),
  getAccountBalance: jest.fn(),
  getTransactions: jest.fn(),
}));

jest.mock('../src/features/auth/auth.api', () => ({
  me: jest.fn(),
  logout: jest.fn(),
}));

jest.mock('../src/features/auth/session.store', () => ({
  getSession: jest.fn(),
  sameSession: jest.fn(),
  setSession: jest.fn(),
}));

jest.mock('../src/lib/authenticated-request', () => ({
  authenticatedRequest: (
    operation: (token: string) => Promise<unknown>,
  ) => operation('test-token'),
}));

jest.mock('@react-navigation/native', () => ({
  useFocusEffect: (
    callback: () => void | (() => void),
  ) => require('react').useEffect(callback, [callback]),
}));

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: require('react-native').View,
}));

jest.mock('expo-crypto', () => ({
  randomUUID: () => '11111111-1111-4111-8111-111111111111',
}));

jest.mock('../src/components/atoms/DateInput', () => ({
  DateInput: ({
    label,
    value,
    onChange,
  }: {
    label: string;
    value: string;
    onChange: (value: string) => void;
  }) =>
    require('react').createElement(
      require('react-native').TextInput,
      {
        accessibilityLabel: label,
        value,
        onChangeText: onChange,
      },
    ),
}));

const mockCreateAccount = jest.mocked(createAccount);
const mockGetAccount = jest.mocked(getAccount);
const mockGetAccounts = jest.mocked(getAccounts);
const mockCreateTransaction = jest.mocked(createTransaction);
const mockGetBalance = jest.mocked(getAccountBalance);
const mockGetTransactions = jest.mocked(getTransactions);
const mockMe = jest.mocked(me);

const navigation = {
  navigate: jest.fn(),
  goBack: jest.fn(),
  replace: jest.fn(),
};

const accountId = 'account-test';

const account: Account = {
  id: accountId,
  accountNumber: '123456789012345678',
  balance: '1000.00',
  status: 'ACTIVE',
  createdAt: '2026-11-30T12:00:00Z',
  updatedAt: '2026-11-30T12:00:00Z',
};

const transaction: Transaction = {
  id: 'transaction-test',
  accountId,
  type: 'CREDIT',
  amount: '100.25',
  description: 'Test deposit',
  createdAt: '2026-11-30T12:00:00Z',
};

const transactionsPage: PaginatedTransactions = {
  items: [transaction],
  total: 1,
  page: 1,
  limit: 10,
  totalPages: 1,
  hasNextPage: false,
  hasPreviousPage: false,
};

function propsFor<T extends keyof RootStackParamList>(
  name: T,
  params: RootStackParamList[T],
): NativeStackScreenProps<RootStackParamList, T> {
  return {
    navigation,
    route: {
      key: name,
      name,
      params,
    },
  } as unknown as NativeStackScreenProps<
    RootStackParamList,
    T
  >;
}

beforeEach(() => {
  jest.resetAllMocks();

  jest.spyOn(Alert, 'alert').mockImplementation(() => {});

  mockMe.mockResolvedValue({
    id: 'user-test',
    firstName: 'Alex',
    lastName: 'Test',
    email: 'alex@example.com',
    birthDate: '1998-05-20',
  });

  mockGetAccounts.mockResolvedValue([account]);
  mockGetAccount.mockResolvedValue(account);
  mockCreateAccount.mockResolvedValue(account);

  mockGetBalance.mockResolvedValue({
    accountId,
    balance: '1000.00',
    totalCredits: '1500.00',
    totalDebits: '500.00',
  });

  mockCreateTransaction.mockResolvedValue(transaction);
  mockGetTransactions.mockResolvedValue(transactionsPage);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('AccountsScreen', () => {
  it('displays the authenticated user accounts', async () => {
    await render(
      <AccountsScreen
        {...propsFor('Accounts', undefined)}
      />,
    );

    expect(
      await screen.findByText('RD$ 1,000.00'),
    ).toBeTruthy();

    expect(screen.getByText('Hola, Alex')).toBeTruthy();

    expect(mockGetAccounts).toHaveBeenCalledWith(
      'test-token',
    );
  });

  it('displays an empty state when no accounts exist', async () => {
    mockGetAccounts.mockResolvedValue([]);

    await render(
      <AccountsScreen
        {...propsFor('Accounts', undefined)}
      />,
    );

    expect(
      await screen.findByText('Aún no tienes cuentas'),
    ).toBeTruthy();
  });
});

describe('CreateAccountScreen', () => {
  it('creates an account without an initial deposit', async () => {
    await render(
      <CreateAccountScreen
        {...propsFor('CreateAccount', undefined)}
      />,
    );

    await fireEvent.press(screen.getByText('Abrir cuenta'));

    await waitFor(() => {
      expect(mockCreateAccount).toHaveBeenCalledWith(
        'test-token',
        { initialDeposit: '0' },
      );

      expect(navigation.replace).toHaveBeenCalledWith(
        'AccountDetail',
        { accountId },
      );
    });
  });

  it('rejects an invalid initial deposit', async () => {
    await render(
      <CreateAccountScreen
        {...propsFor('CreateAccount', undefined)}
      />,
    );

    await fireEvent.changeText(
      screen.getByLabelText('Depósito inicial (opcional)'),
      '-100',
    );

    await fireEvent.press(screen.getByText('Abrir cuenta'));

    expect(
      screen.getByText(
        'Introduce un monto válido con hasta dos decimales.',
      ),
    ).toBeTruthy();

    expect(mockCreateAccount).not.toHaveBeenCalled();
  });
});

describe('AccountDetailScreen', () => {
  it('displays the balance and financial summary', async () => {
    await render(
      <AccountDetailScreen
        {...propsFor('AccountDetail', { accountId })}
      />,
    );

    expect(
      await screen.findByText('RD$ 1,000.00'),
    ).toBeTruthy();

    expect(screen.getByText('RD$ 1,500.00')).toBeTruthy();
    expect(screen.getByText('RD$ 500.00')).toBeTruthy();

    expect(mockGetBalance).toHaveBeenCalledWith(
      'test-token',
      accountId,
    );
  });
});

describe('TransactionScreen', () => {
  it('rejects a zero amount without calling the API', async () => {
    await render(
      <TransactionScreen
        {...propsFor('Transaction', {
          accountId,
          type: 'CREDIT',
        })}
      />,
    );

    await fireEvent.changeText(
      screen.getByLabelText('Monto (RD$)'),
      '0',
    );

    await fireEvent.press(
      screen.getByText('Confirmar depósito'),
    );

    expect(
      screen.getByText(
        'Introduce un monto mayor que cero y hasta dos decimales.',
      ),
    ).toBeTruthy();

    expect(mockCreateTransaction).not.toHaveBeenCalled();
  });

  it('submits a valid credit with an idempotency key', async () => {
    await render(
      <TransactionScreen
        {...propsFor('Transaction', {
          accountId,
          type: 'CREDIT',
        })}
      />,
    );

    await fireEvent.changeText(
      screen.getByLabelText('Monto (RD$)'),
      '100,25',
    );

    await fireEvent.press(
      screen.getByText('Confirmar depósito'),
    );

    await waitFor(() => {
      expect(mockCreateTransaction).toHaveBeenCalledWith(
        'test-token',
        {
          accountId,
          type: 'CREDIT',
          amount: '100.25',
          description: undefined,
          idempotencyKey: expect.any(String),
        },
      );

      expect(navigation.goBack).toHaveBeenCalledTimes(1);
    });
  });

  it('displays insufficient funds and allows correction', async () => {
    mockCreateTransaction.mockRejectedValue(
      new CombinedGraphQLErrors({
        errors: [{ message: 'Insufficient balance' }],
      }),
    );

    await render(
      <TransactionScreen
        {...propsFor('Transaction', {
          accountId,
          type: 'DEBIT',
        })}
      />,
    );

    await fireEvent.changeText(
      screen.getByLabelText('Monto (RD$)'),
      '2000',
    );

    await fireEvent.press(
      screen.getByText('Confirmar retiro'),
    );

    expect(
      await screen.findByText('Insufficient balance'),
    ).toBeTruthy();

    expect(
      screen.getByText('Confirmar retiro'),
    ).toBeTruthy();

    expect(navigation.goBack).not.toHaveBeenCalled();
  });

  it('retries an uncertain operation with the same payload', async () => {
    mockCreateTransaction
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce(transaction);

    await render(
      <TransactionScreen
        {...propsFor('Transaction', {
          accountId,
          type: 'CREDIT',
        })}
      />,
    );

    await fireEvent.changeText(
      screen.getByLabelText('Monto (RD$)'),
      '100.25',
    );

    await fireEvent.changeText(
      screen.getByLabelText('Descripción (opcional)'),
      'Test deposit',
    );

    await fireEvent.press(
      screen.getByText('Confirmar depósito'),
    );

    expect(
      await screen.findByText('Network error'),
    ).toBeTruthy();

    const firstInput =
      mockCreateTransaction.mock.calls[0][1];

    await fireEvent.press(
      screen.getByText('Reintentar operación'),
    );

    await waitFor(() => {
      expect(mockCreateTransaction).toHaveBeenCalledTimes(2);

      expect(
        mockCreateTransaction.mock.calls[1][1],
      ).toEqual(firstInput);

      expect(navigation.goBack).toHaveBeenCalledTimes(1);
    });
  });
});

describe('TransactionsScreen', () => {
  it('displays transaction history', async () => {
    await render(
      <TransactionsScreen
        {...propsFor('Transactions', { accountId })}
      />,
    );

    expect(
      await screen.findByText('Test deposit'),
    ).toBeTruthy();

    expect(
      screen.getByText('+RD$ 100.25'),
    ).toBeTruthy();
  });

  it('sends the selected transaction type and date filters', async () => {
    await render(
      <TransactionsScreen
        {...propsFor('Transactions', { accountId })}
      />,
    );

    await screen.findByText('Test deposit');

    await fireEvent.press(screen.getByText('Créditos'));

    await fireEvent.changeText(
      screen.getByLabelText('Desde'),
      '2026-11-01',
    );

    await fireEvent.changeText(
      screen.getByLabelText('Hasta'),
      '2026-11-30',
    );

    await fireEvent.press(screen.getByText('Aplicar filtros'));

    await waitFor(() => {
      expect(mockGetTransactions).toHaveBeenLastCalledWith(
        'test-token',
        {
          accountId,
          type: 'CREDIT',
          fromDate: new Date(2026, 10, 1).toISOString(),
          toDate: new Date(2026, 11, 1).toISOString(),
          page: 1,
          limit: 10,
        },
      );
    });
  });

  it('clears the filters', async () => {
    await render(
      <TransactionsScreen
        {...propsFor('Transactions', { accountId })}
      />,
    );

    await screen.findByText('Test deposit');

    await fireEvent.press(screen.getByText('Limpiar filtros'));

    await waitFor(() => {
      expect(mockGetTransactions).toHaveBeenLastCalledWith(
        'test-token',
        {
          accountId,
          page: 1,
          limit: 10,
        },
      );
    });
  });

  it('requests the next page of transactions', async () => {
    mockGetTransactions
      .mockResolvedValueOnce({
        ...transactionsPage,
        total: 11,
        totalPages: 2,
        hasNextPage: true,
      })
      .mockResolvedValue({
        ...transactionsPage,
        total: 11,
        page: 2,
        totalPages: 2,
        hasPreviousPage: true,
      });

    await render(
      <TransactionsScreen
        {...propsFor('Transactions', { accountId })}
      />,
    );

    await screen.findByText('1/2');

    await fireEvent.press(screen.getByText('Siguiente'));

    expect(await screen.findByText('2/2')).toBeTruthy();

    expect(mockGetTransactions).toHaveBeenLastCalledWith(
      'test-token',
      expect.objectContaining({
        accountId,
        page: 2,
        limit: 10,
      }),
    );
  });
});
