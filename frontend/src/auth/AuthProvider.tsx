import type { ReactNode } from "react";

import {
  AuthContext,
  type AuthContextValue,
} from "./auth.context";

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({
  children,
}: AuthProviderProps) {
  const value: AuthContextValue = {
    user: null,
    token: null,
    isAuthenticated: false,
    isLoading: false,

    login: async () => {
      throw new Error("Not implemented");
    },

    logout: () => {
      throw new Error("Not implemented");
    },
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
