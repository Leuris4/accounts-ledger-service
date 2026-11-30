import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { Button } from '../../../components/atoms/Button';
import { Input } from '../../../components/atoms/Input';
import { colors } from '../../../theme/colors';

import type { RootStackParamList } from '../../../navigation/navigation.types';

import { AuthLayout } from '../components/AuthLayout';
import { login } from '../auth.api';
import { setSession } from '../session.store';

type LoginScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'Login'
>;

export function LoginScreen({ navigation }: LoginScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleLogin(): Promise<void> {
    setError('');

    if (!email.trim() || !password) {
      setError('Completa todos los campos obligatorios.');
      return;
    }

    setLoading(true);

    try {
      const tokens = await login({
        email: email.trim().toLowerCase(),
        password,
      });

      await setSession(tokens);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo iniciar sesión.',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout title="Bienvenido">
      <Input
        label="Correo electrónico"
        placeholder="correo@example.com"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        editable={!loading}
      />

      <Input
        label="Contraseña"
        placeholder="Tu contraseña"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        maxLength={128}
        editable={!loading}
      />

      {!!error && (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      )}

      <Button
        title="Iniciar sesión"
        loading={loading}
        onPress={() => void handleLogin()}
      />

      <Button
        title="Crear un usuario"
        variant="secondary"
        disabled={loading}
        onPress={() => navigation.navigate('Register')}
      />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  error: {
    color: colors.danger,
    fontSize: 14,
  },
});
