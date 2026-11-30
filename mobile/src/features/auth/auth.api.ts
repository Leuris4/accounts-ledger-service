import { gql } from '@apollo/client';
import { CombinedGraphQLErrors } from '@apollo/client/errors';

import { apolloClient, authContext } from '../../lib/apollo';
import type { LoginInput, RegisterInput, Tokens, User } from './auth.types';

const LOGIN = gql`
  mutation Login($input: LoginInput!) {
    login(input: $input) {
      accessToken
      refreshToken
    }
  }
`;

const REGISTER = gql`
  mutation Register($input: RegisterInput!) {
    register(input: $input) {
      id
      email
    }
  }
`;

const REFRESH = gql`
  mutation Refresh($token: String!) {
    refreshToken(refreshToken: $token) {
      accessToken
      refreshToken
    }
  }
`;

const LOGOUT = gql`
  mutation Logout {
    logout
  }
`;

const ME = gql`
  query Me {
    me {
      id
      firstName
      lastName
      email
      birthDate
    }
  }
`;

export async function login(input: LoginInput): Promise<Tokens> {
  const { data } = await apolloClient.mutate<{ login: Tokens }>({
    mutation: LOGIN,
    variables: { input },
  });

  if (!data?.login) {
    throw new Error('Login failed');
  }

  return data.login;
}

export async function register(input: RegisterInput): Promise<void> {
  const { data } = await apolloClient.mutate<{
    register: { id: string; email: string };
  }>({
    mutation: REGISTER,
    variables: { input },
  });

  if (!data?.register) {
    throw new Error('Registration failed');
  }
}

export async function refresh(token: string): Promise<Tokens> {
  const { data } = await apolloClient.mutate<{ refreshToken: Tokens }>({
    mutation: REFRESH,
    variables: { token },
  });

  if (!data?.refreshToken) {
    throw new Error('Token refresh failed');
  }

  return data.refreshToken;
}

export async function logout(token: string): Promise<void> {
  await apolloClient.mutate({
    mutation: LOGOUT,
    context: authContext(token),
  });
}

export async function me(token: string): Promise<User> {
  const { data } = await apolloClient.query<{ me: User }>({
    query: ME,
    context: authContext(token),
  });

  if (!data?.me) {
    throw new Error('Unable to retrieve user');
  }

  return data.me;
}

export function isSessionError(error: unknown): boolean {
  const messages = [
    'Missing access token',
    'Invalid or expired access token',
    'Invalid access token',
    'Invalid or expired session',
    'Invalid refresh token',
    'Session expired',
  ];

  return (
    CombinedGraphQLErrors.is(error) &&
    error.errors.some((item) => messages.includes(item.message))
  );
}
