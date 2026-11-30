import { Alert } from 'react-native';
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';

import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { LoginScreen } from '../src/features/auth/screens/LoginScreen';
import { RegisterScreen } from '../src/features/auth/screens/RegisterScreen';

import { login, register } from '../src/features/auth/auth.api';
import { setSession } from '../src/features/auth/session.store';

import type { RootStackParamList } from '../src/navigation/navigation.types';

jest.mock('../src/features/auth/auth.api', () => ({
  login: jest.fn(),
  register: jest.fn(),
}));

jest.mock('../src/features/auth/session.store', () => ({
  setSession: jest.fn(),
}));

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: require('react-native').View,
}));

// Simulate the native date selector in the test environment.
jest.mock('../src/components/atoms/DateInput', () => ({
  DateInput: ({
    label,
    value,
    onChange,
  }: {
    label: string;
    value: string;
    onChange: (value: string) => void;
  }) =>
    require('react').createElement(
      require('react-native').TextInput,
      {
        accessibilityLabel: label,
        value,
        onChangeText: onChange,
      },
    ),
}));

const mockLogin = jest.mocked(login);
const mockRegister = jest.mocked(register);
const mockSetSession = jest.mocked(setSession);

const navigation = {
  navigate: jest.fn(),
  goBack: jest.fn(),
};

const loginProps = {
  navigation,
  route: {
    key: 'login',
    name: 'Login',
  },
} as unknown as NativeStackScreenProps<
  RootStackParamList,
  'Login'
>;

const registerProps = {
  navigation,
  route: {
    key: 'register',
    name: 'Register',
  },
} as unknown as NativeStackScreenProps<
  RootStackParamList,
  'Register'
>;

beforeEach(() => {
  jest.resetAllMocks();

  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

async function fillLogin() {
  await fireEvent.changeText(
    screen.getByLabelText('Correo electrónico'),
    'TEST@example.com',
  );

  await fireEvent.changeText(
    screen.getByLabelText('Contraseña'),
    'TestPassword2026!',
  );
}

async function fillRegister(
  confirmation = 'TestPassword2026!',
) {
  const fields = [
    ['Nombre', 'Alex'],
    ['Apellido', 'Test'],
    ['Fecha de nacimiento', '1998-05-20'],
    ['Correo electrónico', 'TEST@example.com'],
    ['Contraseña', 'TestPassword2026!'],
    ['Confirmar contraseña', confirmation],
  ];

  for (const [label, value] of fields) {
    await fireEvent.changeText(
      screen.getByLabelText(label),
      value,
    );
  }
}

describe('LoginScreen', () => {
  it('validates required fields before calling the API', async () => {
    await render(<LoginScreen {...loginProps} />);

    await fireEvent.press(
      screen.getByText('Iniciar sesión'),
    );

    expect(
      screen.getByText('Completa todos los campos obligatorios.'),
    ).toBeTruthy();

    expect(mockLogin).not.toHaveBeenCalled();
  });

  it('authenticates and stores the returned session', async () => {
    const tokens = {
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    };

    mockLogin.mockResolvedValue(tokens);
    mockSetSession.mockResolvedValue(undefined);

    await render(<LoginScreen {...loginProps} />);
    await fillLogin();

    await fireEvent.press(
      screen.getByText('Iniciar sesión'),
    );

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith({
        email: 'test@example.com',
        password: 'TestPassword2026!',
      });

      expect(mockSetSession).toHaveBeenCalledWith(tokens);
    });
  });

  it('displays an authentication error', async () => {
    mockLogin.mockRejectedValue(
      new Error('Invalid credentials'),
    );

    await render(<LoginScreen {...loginProps} />);
    await fillLogin();

    await fireEvent.press(
      screen.getByText('Iniciar sesión'),
    );

    expect(
      await screen.findByText('Invalid credentials'),
    ).toBeTruthy();

    expect(mockSetSession).not.toHaveBeenCalled();
  });

  it('navigates to the independent registration screen', async () => {
    await render(<LoginScreen {...loginProps} />);

    await fireEvent.press(
      screen.getByText('Crear un usuario'),
    );

    expect(navigation.navigate).toHaveBeenCalledWith(
      'Register',
    );
  });
});

describe('RegisterScreen', () => {
  it('rejects mismatched passwords', async () => {
    await render(<RegisterScreen {...registerProps} />);

    await fillRegister('DifferentPassword2026!');

    await fireEvent.press(
      screen.getByText('Registrarme'),
    );

    expect(
      screen.getByText('Las contraseñas no coinciden.'),
    ).toBeTruthy();

    expect(mockRegister).not.toHaveBeenCalled();
  });

  it('registers a user with the correct payload', async () => {
    mockRegister.mockResolvedValue(undefined);

    await render(<RegisterScreen {...registerProps} />);
    await fillRegister();

    await fireEvent.press(
      screen.getByText('Registrarme'),
    );

    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalledWith({
        firstName: 'Alex',
        lastName: 'Test',
        birthDate: '1998-05-20',
        email: 'test@example.com',
        password: 'TestPassword2026!',
      });

      expect(navigation.goBack).toHaveBeenCalledTimes(1);
    });
  });

  it('displays registration errors', async () => {
    mockRegister.mockRejectedValue(
      new Error('Email already registered'),
    );

    await render(<RegisterScreen {...registerProps} />);
    await fillRegister();

    await fireEvent.press(
      screen.getByText('Registrarme'),
    );

    expect(
      await screen.findByText('Email already registered'),
    ).toBeTruthy();

    expect(navigation.goBack).not.toHaveBeenCalled();
  });
});
