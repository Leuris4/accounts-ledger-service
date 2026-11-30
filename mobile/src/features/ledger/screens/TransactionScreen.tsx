import { useRef, useState } from 'react';
import { Alert, Text, View } from 'react-native';

import { randomUUID } from 'expo-crypto';
import { CombinedGraphQLErrors } from '@apollo/client/errors';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { Button } from '../../../components/atoms/Button';
import { Input } from '../../../components/atoms/Input';
import { Screen } from '../../../components/molecules/Screen';

import { shared } from '../../../theme/shared.styles';
import { isValidMoney } from '../../../utils/money';
import { authenticatedRequest } from '../../../lib/authenticated-request';

import type { RootStackParamList } from '../../../navigation/navigation.types';
import type { CreateTransactionInput } from '../ledger.types';

import { createTransaction } from '../ledger.api';

type Props = NativeStackScreenProps<
  RootStackParamList,
  'Transaction'
>;

function isRejectedOperation(error: unknown): boolean {
  const messages = [
    'Insufficient balance',
    'Account balance limit exceeded',
    'Account is not active',
    'Account not found',
    'Invalid monetary amount',
  ];

  return (
    CombinedGraphQLErrors.is(error) &&
    error.errors.length > 0 &&
    error.errors.every((item) => messages.includes(item.message))
  );
}

export function TransactionScreen({ route, navigation }: Props) {
  const { accountId, type } = route.params;
  const isCredit = type === 'CREDIT';

  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [pending, setPending] =
    useState<CreateTransactionInput | null>(null);

  const submitting = useRef(false);

  async function handleSubmit() {
    if (submitting.current) return;

    setError('');

    const normalizedAmount = amount.trim().replace(',', '.');

    if (!pending && !isValidMoney(normalizedAmount)) {
      setError('Introduce un monto mayor que cero y hasta dos decimales.');
      return;
    }

    const input: CreateTransactionInput = pending ?? {
      accountId,
      type,
      amount: normalizedAmount,
      description: description.trim() || undefined,
      idempotencyKey: randomUUID(),
    };

    setPending(input);
    submitting.current = true;
    setLoading(true);

    try {
      await authenticatedRequest((token) =>
        createTransaction(token, input),
      );

      setPending(null);
      navigation.goBack();

      Alert.alert(
        'Operación exitosa',
        isCredit
          ? 'El depósito se realizó correctamente.'
          : 'El retiro se realizó correctamente.',
      );
    } catch (err) {
      if (!pending && isRejectedOperation(err)) {
        setPending(null);
      }

      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo confirmar la operación.',
      );
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  }

  function handleCancel() {
    if (!pending) {
      navigation.goBack();
      return;
    }

    Alert.alert(
      'Operación sin confirmar',
      'Revisa el historial antes de iniciar una nueva operación.',
      [
        { text: 'Continuar aquí', style: 'cancel' },
        {
          text: 'Salir',
          onPress: () => navigation.goBack(),
        },
      ],
    );
  }

  return (
    <Screen>
      <Text style={shared.heading}>
        {isCredit ? 'Depositar dinero' : 'Retirar dinero'}
      </Text>

      <View style={shared.card}>
        <Text style={shared.muted}>
          {isCredit
            ? 'El depósito incrementará el balance disponible.'
            : 'El retiro disminuirá el balance disponible.'}
        </Text>

        <Input
          label="Monto (RD$)"
          placeholder="0.00"
          value={amount}
          onChangeText={setAmount}
          keyboardType="decimal-pad"
          editable={!loading && !pending}
        />

        <Input
          label="Descripción (opcional)"
          placeholder="Concepto de la operación"
          value={description}
          onChangeText={setDescription}
          maxLength={255}
          editable={!loading && !pending}
        />

        {!!error && (
          <Text accessibilityRole="alert" style={shared.error}>
            {error}
          </Text>
        )}

        {pending && !loading && (
          <Text style={shared.muted}>
            No se ha confirmado el resultado. El reintento utilizará
            la misma clave de operación para evitar duplicados.
          </Text>
        )}

        <Button
          title={
            pending
              ? 'Reintentar operación'
              : isCredit
                ? 'Confirmar depósito'
                : 'Confirmar retiro'
          }
          loading={loading}
          onPress={() => void handleSubmit()}
        />

        <Button
          title="Cancelar"
          variant="secondary"
          disabled={loading}
          onPress={handleCancel}
        />
      </View>
    </Screen>
  );
}
