import { createContext } from "react";

import type {
  User,
  LoginInput,
} from "../types/auth";

export interface AuthContextValue {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (input: LoginInput) => Promise<boolean | void>;
  logout: () => void;
}

export const AUTH_TOKEN_KEY =
  "event-ticket-booking-token";

export const AuthContext =
  createContext<AuthContextValue | undefined>(
    undefined
  );
