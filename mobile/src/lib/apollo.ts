import {
  ApolloClient,
  HttpLink,
  InMemoryCache,
} from '@apollo/client';

const uri = process.env.EXPO_PUBLIC_GRAPHQL_URL;

if (!uri) {
  throw new Error('Missing GraphQL URL');
}

export const apolloClient = new ApolloClient({
  link: new HttpLink({ uri }),
  cache: new InMemoryCache(),
});