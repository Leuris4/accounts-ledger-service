import { useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { Button } from '../../../components/atoms/Button';
import { Input } from '../../../components/atoms/Input';
import { colors } from '../../../theme/colors';
import { DateInput } from '../../../components/atoms/DateInput';

import type { RootStackParamList } from '../../../navigation/navigation.types';

import { AuthLayout } from '../components/AuthLayout';
import { register } from '../auth.api';

type RegisterScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'Register'
>;

export function RegisterScreen({ navigation }: RegisterScreenProps) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleRegister(): Promise<void> {
    setError('');

    if (
      !firstName.trim() ||
      !lastName.trim() ||
      !birthDate.trim() ||
      !email.trim() ||
      !password ||
      !confirmPassword
    ) {
      setError('Completa todos los campos obligatorios.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Introduce un correo electrónico válido.');
      return;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate.trim())) {
      setError('Utiliza el formato AAAA-MM-DD para la fecha.');
      return;
    }

    if (password.length < 12) {
      setError('La contraseña debe tener al menos 12 caracteres.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setLoading(true);

    try {
      await register({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        birthDate: birthDate.trim(),
        email: email.trim().toLowerCase(),
        password,
      });

      navigation.goBack();

      Alert.alert(
        'Registro exitoso',
        'Tu usuario ha sido creado. Ya puedes iniciar sesión.',
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo completar el registro.',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout title="Crear usuario">
      <Input
        label="Nombre"
        value={firstName}
        onChangeText={setFirstName}
        autoCapitalize="words"
        maxLength={100}
        editable={!loading}
      />

      <Input
        label="Apellido"
        value={lastName}
        onChangeText={setLastName}
        autoCapitalize="words"
        maxLength={100}
        editable={!loading}
      />

      <DateInput
        label="Fecha de nacimiento"
        value={birthDate}
        onChange={setBirthDate}
        maximumDate={new Date()}
        defaultDate={new Date(2000, 0, 1)}
        disabled={loading}
      />

      <Input
        label="Correo electrónico"
        placeholder="correo@example.com"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        maxLength={254}
        editable={!loading}
      />

      <Input
        label="Contraseña"
        placeholder="Mínimo 12 caracteres"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        maxLength={128}
        editable={!loading}
      />

      <Input
        label="Confirmar contraseña"
        placeholder="Repite tu contraseña"
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        secureTextEntry
        autoCapitalize="none"
        maxLength={128}
        editable={!loading}
      />

      {!!error && (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      )}

      <Button
        title="Registrarme"
        loading={loading}
        onPress={() => void handleRegister()}
      />

      <Button
        title="Ya tengo una cuenta"
        variant="secondary"
        disabled={loading}
        onPress={() => navigation.goBack()}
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
