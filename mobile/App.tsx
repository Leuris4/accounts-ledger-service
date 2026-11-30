import { gql } from '@apollo/client';
import { ApolloProvider, useQuery } from '@apollo/client/react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { apolloClient } from './src/lib/apollo';

const HEALTH_QUERY = gql`
  query Health {
    health
  }
`;

function HealthCheck() {
  const { data, loading, error } = useQuery<{ health: string }>(
    HEALTH_QUERY,
    {
      fetchPolicy: 'network-only',
    },
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        Accounts & Ledger
      </Text>

      {loading && <ActivityIndicator size="large" />}

      {error && (
        <Text style={styles.error}>
          {error.message}
        </Text>
      )}

      {data && (
        <Text style={styles.success}>
          Backend connected: {data.health}
        </Text>
      )}
    </View>
  );
}

export default function App() {
  return (
    <ApolloProvider client={apolloClient}>
      <HealthCheck />
    </ApolloProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
    padding: 24,
    gap: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0F172A',
  },
  success: {
    color: '#15803D',
    fontSize: 16,
  },
  error: {
    color: '#DC2626',
    textAlign: 'center',
  },
});
