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
