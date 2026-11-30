import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  Text,
  View,
} from 'react-native';

import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { Button } from '../../../components/atoms/Button';
import { Screen } from '../../../components/molecules/Screen';
import { shared } from '../../../theme/shared.styles';
import { colors } from '../../../theme/colors';
import { formatMoney } from '../../../utils/money';
import { authenticatedRequest } from '../../../lib/authenticated-request';

import { me, logout } from '../../auth/auth.api';
import {
  getSession,
  sameSession,
  setSession,
} from '../../auth/session.store';

import type { User } from '../../auth/auth.types';
import type { RootStackParamList } from '../../../navigation/navigation.types';

import { getAccounts } from '../accounts.api';
import type { Account } from '../accounts.types';

type Props = NativeStackScreenProps<RootStackParamList, 'Accounts'>;

export function AccountsScreen({ navigation }: Props) {
  const [user, setUser] = useState<User | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      setLoading(true);
      setError('');

      async function load() {
        try {
          const [profile, items] = await Promise.all([
            authenticatedRequest(me),
            authenticatedRequest(getAccounts),
          ]);

          if (active) {
            setUser(profile);
            setAccounts(items);
          }
        } catch (err) {
          if (active) {
            setError(
              err instanceof Error
                ? err.message
                : 'No se pudieron cargar las cuentas.',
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
    }, [revision]),
  );

  async function handleLogout() {
    setLoggingOut(true);

    const previous = getSession();

    try {
      await authenticatedRequest(logout);
    } catch {
      Alert.alert(
        'Sesión local',
        'No se pudo confirmar el cierre en el servidor.',
      );
    } finally {
      try {
        if (previous && sameSession(getSession(), previous)) {
          await setSession(null);
        }
      } catch {
        Alert.alert(
          'Error',
          'No se pudieron eliminar las credenciales guardadas.',
        );
      }

      setLoggingOut(false);
    }
  }

  return (
    <Screen>
      <Text style={shared.heading}>
        Hola{user ? `, ${user.firstName}` : ''}
      </Text>

      <Text style={shared.muted}>
        Administra tus cuentas bancarias.
      </Text>

      <Button
        title="Abrir nueva cuenta"
        disabled={loggingOut}
        onPress={() => navigation.navigate('CreateAccount')}
      />

      <View style={shared.row}>
        <Text style={shared.title}>Mis cuentas</Text>

        <Pressable
          accessibilityRole="button"
          disabled={loading}
          onPress={() => setRevision((value) => value + 1)}
        >
          <Text style={{ color: colors.primary }}>Actualizar</Text>
        </Pressable>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} />
      ) : error ? (
        <Text style={shared.error}>{error}</Text>
      ) : accounts.length === 0 ? (
        <View style={shared.card}>
          <Text style={shared.title}>Aún no tienes cuentas</Text>
          <Text style={shared.muted}>
            Abre tu primera cuenta para comenzar.
          </Text>
        </View>
      ) : (
        accounts.map((account) => (
          <Pressable
            key={account.id}
            accessibilityRole="button"
            disabled={loggingOut}
            style={shared.card}
            onPress={() =>
              navigation.navigate('AccountDetail', {
                accountId: account.id,
              })
            }
          >
            <Text style={shared.muted}>Cuenta de ahorro</Text>

            <Text style={shared.amount}>
              {formatMoney(account.balance)}
            </Text>

            <Text style={shared.muted}>
              •••• {account.accountNumber.slice(-4)}
            </Text>

            <Text style={shared.credit}>
              {account.status === 'ACTIVE' ? 'Activa' : account.status}
            </Text>
          </Pressable>
        ))
      )}

      <Button
        title="Cerrar sesión"
        variant="danger"
        loading={loggingOut}
        onPress={() => void handleLogout()}
      />
    </Screen>
  );
}
