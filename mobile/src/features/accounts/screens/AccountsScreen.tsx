import { useCallback, useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '../../../components/atoms/Button';
import { colors } from '../../../theme/colors';
import { authenticatedRequest } from '../../../lib/authenticated-request';

import { me, logout } from '../../auth/auth.api';
import { getSession, sameSession, setSession } from '../../auth/session.store';
import type { User } from '../../auth/auth.types';

export function AccountsScreen() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState('');

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const profile = await authenticatedRequest(me);

      setUser(profile);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo cargar el perfil.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  async function handleLogout(): Promise<void> {
    setLoggingOut(true);

    const previous = getSession();

    try {
      await authenticatedRequest(logout);
    } catch {
      Alert.alert(
        'Sesión local cerrada',
        'No se pudo confirmar el cierre de sesión en el servidor.',
      );
    } finally {
      try {
        if (previous && sameSession(getSession(), previous)) {
          await setSession(null);
        }
      } catch {
        Alert.alert(
          'Error de almacenamiento',
          'No se pudieron eliminar las credenciales guardadas.',
        );
      }

      setLoggingOut(false);
    }
  }

  return (
    <SafeAreaView edges={['bottom']} style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.greeting}>
          Hola{user ? `, ${user.firstName}` : ''}
        </Text>

        <Text style={styles.subtitle}>
          Bienvenido a tu espacio financiero.
        </Text>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Mi perfil</Text>

          {user && (
            <>
              <Text style={styles.name}>
                {user.firstName} {user.lastName}
              </Text>

              <Text style={styles.subtitle}>{user.email}</Text>
            </>
          )}

          {!!error && (
            <Text style={styles.error}>{error}</Text>
          )}

          <Button
            title="Actualizar perfil"
            variant="secondary"
            loading={loading}
            disabled={loggingOut}
            onPress={() => void loadProfile()}
          />
        </View>

        <Button
          title="Cerrar sesión"
          variant="danger"
          loading={loggingOut}
          onPress={() => void handleLogout()}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    padding: 24,
    gap: 16,
  },
  greeting: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.text,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 15,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    gap: 14,
  },
  cardTitle: {
    color: colors.muted,
    fontWeight: '600',
  },
  name: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
  },
  error: {
    color: colors.danger,
  },
});
