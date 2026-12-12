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
  sessionError: string | null;
  sessionExpiredMessage: string | null;
  login: (input: LoginInput) => Promise<boolean>;
  logout: () => void;
  retrySession: () => Promise<void>;
}

export const AUTH_TOKEN_KEY =
  "event-ticket-booking-token";

export const AuthContext =
  createContext<AuthContextValue | undefined>(
    undefined
  );
