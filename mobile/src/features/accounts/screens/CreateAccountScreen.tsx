import { useRef, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { Button } from '../../../components/atoms/Button';
import { Input } from '../../../components/atoms/Input';
import { Screen } from '../../../components/molecules/Screen';

import { authenticatedRequest } from '../../../lib/authenticated-request';
import { shared } from '../../../theme/shared.styles';
import { isValidMoney } from '../../../utils/money';

import type { RootStackParamList } from '../../../navigation/navigation.types';
import { createAccount } from '../accounts.api';

type Props = NativeStackScreenProps<
  RootStackParamList,
  'CreateAccount'
>;

export function CreateAccountScreen({ navigation }: Props) {
  const [deposit, setDeposit] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const submitting = useRef(false);

  async function handleCreate() {
    if (submitting.current) return;

    setError('');

    const initialDeposit = deposit.trim().replace(',', '.') || '0';

    if (!isValidMoney(initialDeposit, true)) {
      setError('Introduce un monto válido con hasta dos decimales.');
      return;
    }

    submitting.current = true;
    setLoading(true);

    try {
      const account = await authenticatedRequest((token) =>
        createAccount(token, { initialDeposit }),
      );

      navigation.replace('AccountDetail', {
        accountId: account.id,
      });

      Alert.alert(
        'Cuenta creada',
        'Tu nueva cuenta está disponible.',
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo confirmar la apertura.',
      );
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  }

  return (
    <Screen>
      <Text style={shared.heading}>Nueva cuenta</Text>

      <View style={shared.card}>
        <Text style={shared.title}>Cuenta de ahorro</Text>
        <Text style={shared.muted}>Moneda: DOP</Text>

        <Input
          label="Depósito inicial (opcional)"
          placeholder="0.00"
          value={deposit}
          onChangeText={setDeposit}
          keyboardType="decimal-pad"
          editable={!loading}
        />

        <Text style={shared.muted}>
          Puedes abrir una cuenta sin realizar un depósito inicial.
        </Text>

        {!!error && (
          <>
            <Text style={shared.error}>{error}</Text>
            <Text style={shared.muted}>
              Si hubo un fallo de conexión, revisa tus cuentas antes de
              volver a intentar la apertura.
            </Text>
          </>
        )}

        <Button
          title="Abrir cuenta"
          loading={loading}
          onPress={() => void handleCreate()}
        />

        <Button
          title="Cancelar"
          variant="secondary"
          disabled={loading}
          onPress={() => navigation.goBack()}
        />
      </View>
    </Screen>
  );
}
