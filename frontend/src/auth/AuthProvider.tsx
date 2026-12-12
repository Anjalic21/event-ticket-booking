import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  AuthContext,
  AUTH_TOKEN_KEY,
  type AuthContextValue,
} from "./auth.context";

import {
  login as loginRequest,
  getProfile,
} from "./auth.api";

import type {
  User,
  LoginInput,
} from "../types/auth";

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({
  children,
}: AuthProviderProps) {
  const [token, setToken] = useState<string | null>(
    () => sessionStorage.getItem(AUTH_TOKEN_KEY)
  );

  const [user, setUser] = useState<User | null>(null);

  const [isLoading, setIsLoading] = useState(
    () => Boolean(sessionStorage.getItem(AUTH_TOKEN_KEY))
  );

  const operationId = useRef(0);

  useEffect(() => {
    const savedToken =
      sessionStorage.getItem(AUTH_TOKEN_KEY);

    if (!savedToken) {
      return;
    }

    const currentOperation = ++operationId.current;

    async function restoreSession() {
      try {
        const response = await getProfile(savedToken!);

        if (operationId.current !== currentOperation) {
          return;
        }

        setUser(response.user);
        setToken(savedToken);
      } catch {
        if (operationId.current !== currentOperation) {
          return;
        }

        sessionStorage.removeItem(AUTH_TOKEN_KEY);

        setUser(null);
        setToken(null);
      } finally {
        if (operationId.current === currentOperation) {
          setIsLoading(false);
        }
      }
    }

    void restoreSession();

    return () => {
      operationId.current += 1;
    };
  }, []);

  async function login(input: LoginInput) {
    const currentOperation = ++operationId.current;

    setIsLoading(true);

    try {
      const response = await loginRequest(input);

      if (operationId.current !== currentOperation) {
        return;
      }

      sessionStorage.setItem(
        AUTH_TOKEN_KEY,
        response.token
      );

      setToken(response.token);
      setUser(response.user);
    } finally {
      if (operationId.current === currentOperation) {
        setIsLoading(false);
      }
    }
  }

  function logout() {
    operationId.current += 1;

    sessionStorage.removeItem(AUTH_TOKEN_KEY);

    setUser(null);
    setToken(null);
    setIsLoading(false);
  }

  const value: AuthContextValue = {
    user,
    token,
    isAuthenticated: Boolean(user && token),
    isLoading,
    login,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
