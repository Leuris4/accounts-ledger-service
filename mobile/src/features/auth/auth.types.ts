export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput extends LoginInput {
  firstName: string;
  lastName: string;
  birthDate: string;
}

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  birthDate: string;
}