import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  View,
} from 'react-native';

import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { LoginScreen } from '../features/auth/screens/LoginScreen';
import { RegisterScreen } from '../features/auth/screens/RegisterScreen';
import { AccountsScreen } from '../features/accounts/screens/AccountsScreen';
import { CreateAccountScreen } from '../features/accounts/screens/CreateAccountScreen';
import { AccountDetailScreen } from '../features/accounts/screens/AccountDetailScreen';
import { TransactionScreen } from '../features/ledger/screens/TransactionScreen';
import { TransactionsScreen } from '../features/ledger/screens/TransactionsScreen';

import {
  restoreSession,
  useSession,
} from '../features/auth/session.store';

import { colors } from '../theme/colors';
import type { RootStackParamList } from './navigation.types';

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  const session = useSession();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    restoreSession()
      .catch(() => {
        Alert.alert(
          'Error',
          'No se pudo recuperar la sesión guardada.',
        );
      })
      .finally(() => {
        setReady(true);
      });
  }, []);

  if (!ready) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator
          color={colors.primary}
          size="large"
        />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerTintColor: colors.primary,
          headerShadowVisible: false,
          headerStyle: {
            backgroundColor: colors.surface,
          },
          contentStyle: {
            backgroundColor: colors.background,
          },
        }}
      >
        {session ? (
          <Stack.Group navigationKey="private">
            <Stack.Screen
              name="Accounts"
              component={AccountsScreen}
              options={{ title: 'Mis cuentas' }}
            />

            <Stack.Screen
              name="CreateAccount"
              component={CreateAccountScreen}
              options={{ title: 'Abrir cuenta' }}
            />

            <Stack.Screen
              name="AccountDetail"
              component={AccountDetailScreen}
              options={{ title: 'Detalle de cuenta' }}
            />

            <Stack.Screen
              name="Transaction"
              component={TransactionScreen}
              options={({ route }) => ({
                title:
                  route.params.type === 'CREDIT'
                    ? 'Depósito'
                    : 'Retiro',
              })}
            />

            <Stack.Screen
              name="Transactions"
              component={TransactionsScreen}
              options={{ title: 'Historial' }}
            />
          </Stack.Group>

        ) : (
          <Stack.Group
            navigationKey="public"
            screenOptions={{ headerShown: false }}
          >
            <Stack.Screen
              name="Login"
              component={LoginScreen}
            />

            <Stack.Screen
              name="Register"
              component={RegisterScreen}
            />
          </Stack.Group>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
});
