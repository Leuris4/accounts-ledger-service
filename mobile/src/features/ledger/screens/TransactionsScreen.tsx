import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
} from 'react-native';

import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { Button } from '../../../components/atoms/Button';
import { Input } from '../../../components/atoms/Input';
import { Screen } from '../../../components/molecules/Screen';
import { DateInput } from '../../../components/atoms/DateInput';

import { colors } from '../../../theme/colors';
import { shared } from '../../../theme/shared.styles';

import { formatMoney } from '../../../utils/money';
import {
  createDateRange,
  dateInputValue,
  formatDate,
} from '../../../utils/dates';

import { authenticatedRequest } from '../../../lib/authenticated-request';

import type { RootStackParamList } from '../../../navigation/navigation.types';

import type {
  PaginatedTransactions,
  TransactionType,
  TransactionsInput,
} from '../ledger.types';

import { getTransactions } from '../ledger.api';

type Props = NativeStackScreenProps<
  RootStackParamList,
  'Transactions'
>;

type FilterType = 'ALL' | TransactionType;

type AppliedFilters = Pick<
  TransactionsInput,
  'type' | 'fromDate' | 'toDate'
>;

function currentMonth() {
  const now = new Date();

  return {
    from: dateInputValue(
      new Date(now.getFullYear(), now.getMonth(), 1),
    ),
    to: dateInputValue(
      new Date(now.getFullYear(), now.getMonth() + 1, 0),
    ),
  };
}

export function TransactionsScreen({ route }: Props) {
  const { accountId } = route.params;

  const [from, setFrom] = useState(() => currentMonth().from);
  const [to, setTo] = useState(() => currentMonth().to);
  const [type, setType] = useState<FilterType>('ALL');

  const [filters, setFilters] = useState<AppliedFilters>(() => {
    const month = currentMonth();
    return createDateRange(month.from, month.to);
  });

  const [page, setPage] = useState(1);

  const [result, setResult] =
    useState<PaginatedTransactions | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterError, setFilterError] = useState('');
  const [revision, setRevision] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      setLoading(true);
      setError('');

      async function load() {
        try {
          const response = await authenticatedRequest((token) =>
            getTransactions(token, {
              accountId,
              ...filters,
              page,
              limit: 10,
            }),
          );

          if (active) setResult(response);
        } catch (err) {
          if (active) {
            setError(
              err instanceof Error
                ? err.message
                : 'No se pudieron cargar los movimientos.',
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
    }, [accountId, filters, page, revision]),
  );

  function applyFilters() {
    setFilterError('');

    try {
      const range = createDateRange(from.trim(), to.trim());

      setPage(1);

      setFilters({
        ...range,
        type: type === 'ALL' ? undefined : type,
      });
    } catch (err) {
      setFilterError(
        err instanceof Error ? err.message : 'Filtros inválidos.',
      );
    }
  }

  function clearFilters() {
    setFrom('');
    setTo('');
    setType('ALL');
    setPage(1);
    setFilterError('');
    setFilters({});
  }

  const types: { label: string; value: FilterType }[] = [
    { label: 'Todos', value: 'ALL' },
    { label: 'Créditos', value: 'CREDIT' },
    { label: 'Débitos', value: 'DEBIT' },
  ];

  return (
    <Screen>
      <Text style={shared.heading}>Movimientos</Text>

      <View style={shared.card}>
        <Text style={shared.title}>Filtros</Text>

        <View style={shared.row}>
          {types.map((item) => (
            <Pressable
              key={item.value}
              accessibilityRole="button"
              accessibilityState={{
                selected: type === item.value,
              }}
              onPress={() => setType(item.value)}
              style={{
                flex: 1,
                paddingVertical: 12,
                borderRadius: 8,
                backgroundColor:
                  type === item.value
                    ? colors.primary
                    : colors.primaryLight,
              }}
            >
              <Text
                style={{
                  textAlign: 'center',
                  color:
                    type === item.value
                      ? '#FFFFFF'
                      : colors.primary,
                  fontWeight: '600',
                }}
              >
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <DateInput
          label="Desde"
          value={from}
          onChange={setFrom}
          disabled={loading}
          clearable
        />

        <DateInput
          label="Hasta"
          value={to}
          onChange={setTo}
          disabled={loading}
          clearable
        />

        {!!filterError && (
          <Text style={shared.error}>{filterError}</Text>
        )}

        <Button
          title="Aplicar filtros"
          disabled={loading}
          onPress={applyFilters}
        />

        <Button
          title="Limpiar filtros"
          variant="secondary"
          disabled={loading}
          onPress={clearFilters}
        />
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} size="large" />
      ) : error ? (
        <>
          <Text style={shared.error}>{error}</Text>
          <Button
            title="Reintentar consulta"
            onPress={() => setRevision((value) => value + 1)}
          />
        </>
      ) : result ? (
        <>
          <Text style={shared.muted}>
            {result.total} movimientos encontrados
          </Text>

          {result.items.length === 0 && (
            <View style={shared.card}>
              <Text style={shared.muted}>
                No hay movimientos para los filtros seleccionados.
              </Text>
            </View>
          )}

          {result.items.map((transaction) => {
            const isCredit = transaction.type === 'CREDIT';

            return (
              <View key={transaction.id} style={shared.card}>
                <View style={shared.row}>
                  <Text style={shared.title}>
                    {isCredit ? 'Crédito' : 'Débito'}
                  </Text>

                  <Text
                    style={isCredit ? shared.credit : shared.debit}
                  >
                    {isCredit ? '+' : '-'}
                    {formatMoney(transaction.amount)}
                  </Text>
                </View>

                <Text style={shared.muted}>
                  {transaction.description || 'Sin descripción'}
                </Text>

                <Text style={shared.muted}>
                  {formatDate(transaction.createdAt)}
                </Text>
              </View>
            );
          })}

          <View style={shared.row}>
            <View style={{ flex: 1 }}>
              <Button
                title="Anterior"
                variant="secondary"
                disabled={!result.hasPreviousPage}
                onPress={() => setPage((value) => value - 1)}
              />
            </View>

            <Text style={shared.muted}>
              {result.totalPages === 0 ? '0/0' : `${page}/${result.totalPages}`}
            </Text>

            <View style={{ flex: 1 }}>
              <Button
                title="Siguiente"
                variant="secondary"
                disabled={!result.hasNextPage}
                onPress={() => setPage((value) => value + 1)}
              />
            </View>
          </View>
        </>
      ) : null}
    </Screen>
  );
}
