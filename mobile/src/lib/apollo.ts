import { ApolloClient, HttpLink, InMemoryCache } from '@apollo/client';

const uri = process.env.EXPO_PUBLIC_GRAPHQL_URL;

if (!uri) {
  throw new Error('Missing GraphQL URL');
}

export const apolloClient = new ApolloClient({
  link: new HttpLink({ uri }),
  cache: new InMemoryCache(),
  queryDeduplication: false,
  defaultOptions: {
    query: { fetchPolicy: 'no-cache' },
    watchQuery: { fetchPolicy: 'no-cache' },
    mutate: { fetchPolicy: 'no-cache' },
  },
});

export function authContext(token: string) {
  return {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };
}
