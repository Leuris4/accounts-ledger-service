import { useCallback, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { Button } from '../../../components/atoms/Button';
import { Screen } from '../../../components/molecules/Screen';
import { shared } from '../../../theme/shared.styles';
import { colors } from '../../../theme/colors';

import { formatMoney } from '../../../utils/money';
import { formatDate } from '../../../utils/dates';
import { authenticatedRequest } from '../../../lib/authenticated-request';

import type { RootStackParamList } from '../../../navigation/navigation.types';
import type { AccountBalance } from '../../ledger/ledger.types';

import { getAccountBalance } from '../../ledger/ledger.api';
import { getAccount } from '../accounts.api';
import type { Account } from '../accounts.types';

type Props = NativeStackScreenProps<
  RootStackParamList,
  'AccountDetail'
>;

export function AccountDetailScreen({ route, navigation }: Props) {
  const { accountId } = route.params;

  const [account, setAccount] = useState<Account | null>(null);
  const [summary, setSummary] = useState<AccountBalance | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      setLoading(true);
      setError('');

      async function load() {
        try {
          const [details, balance] = await Promise.all([
            authenticatedRequest((token) =>
              getAccount(token, accountId),
            ),
            authenticatedRequest((token) =>
              getAccountBalance(token, accountId),
            ),
          ]);

          if (active) {
            setAccount(details);
            setSummary(balance);
          }
        } catch (err) {
          if (active) {
            setError(
              err instanceof Error
                ? err.message
                : 'No se pudo cargar la cuenta.',
            );
          }
        } finally {
          if (active) setLoading(false);
        }
      }

      void load();

      return () => {
        active = false;
      };
    }, [accountId, revision]),
  );

  const canOperate = account?.status === 'ACTIVE';

  return (
    <Screen>
      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} />
      ) : error ? (
        <Text style={shared.error}>{error}</Text>
      ) : account && summary ? (
        <>
          <View style={shared.card}>
            <Text style={shared.muted}>Balance disponible</Text>
            <Text style={shared.amount}>
              {formatMoney(summary.balance)}
            </Text>

            <Text style={shared.muted}>Número de cuenta</Text>
            <Text selectable style={shared.title}>
              {account.accountNumber}
            </Text>

            <Text style={shared.muted}>
              Estado: {account.status}
            </Text>

            <Text style={shared.muted}>
              Apertura: {formatDate(account.createdAt)}
            </Text>
          </View>

          <Text style={shared.title}>Resumen financiero</Text>

          <View style={shared.card}>
            <Text style={shared.muted}>Total de créditos</Text>
            <Text style={shared.credit}>
              {formatMoney(summary.totalCredits)}
            </Text>

            <Text style={shared.muted}>Total de débitos</Text>
            <Text style={shared.debit}>
              {formatMoney(summary.totalDebits)}
            </Text>
          </View>

          <Button
            title="Depositar dinero"
            disabled={!canOperate}
            onPress={() =>
              navigation.navigate('Transaction', {
                accountId,
                type: 'CREDIT',
              })
            }
          />

          <Button
            title="Retirar dinero"
            variant="secondary"
            disabled={!canOperate}
            onPress={() =>
              navigation.navigate('Transaction', {
                accountId,
                type: 'DEBIT',
              })
            }
          />

          <Button
            title="Ver movimientos"
            variant="secondary"
            onPress={() =>
              navigation.navigate('Transactions', { accountId })
            }
          />
        </>
      ) : null}

      <Button
        title="Actualizar información"
        variant="secondary"
        disabled={loading}
        onPress={() => setRevision((value) => value + 1)}
      />
    </Screen>
  );
}
