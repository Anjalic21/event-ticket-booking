import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  ApiError,
  advanceSessionGeneration,
  clearUnauthorizedHandler,
  setUnauthorizedHandler,
} from "../api/client";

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

const SESSION_EXPIRED_MESSAGE =
  "Your session has expired. Please sign in again.";

export function AuthProvider({
  children,
}: AuthProviderProps) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);

  const [isLoading, setIsLoading] = useState(
    () => Boolean(sessionStorage.getItem(AUTH_TOKEN_KEY))
  );

  const [sessionError, setSessionError] = useState<string | null>(null);
  const [sessionExpiredMessage, setSessionExpiredMessage] = useState<
    string | null
  >(null);

  const operationId = useRef(0);
  const tokenRef = useRef<string | null>(null);
  const isMountedRef = useRef(true);
  const isRetryingRef = useRef(false);

  const applyRestorationSuccess = useCallback(
    (
      currentOperation: number,
      savedToken: string,
      restoredUser: User
    ) => {
      if (
        operationId.current !== currentOperation ||
        !isMountedRef.current
      ) {
        return;
      }

      tokenRef.current = savedToken;
      advanceSessionGeneration();
      isRetryingRef.current = false;
      setUser(restoredUser);
      setToken(savedToken);
      setSessionError(null);
      setSessionExpiredMessage(null);
      setIsLoading(false);
    },
    []
  );

  const applyRestorationFailure = useCallback(
    (currentOperation: number, error: unknown) => {
      if (
        operationId.current !== currentOperation ||
        !isMountedRef.current
      ) {
        return;
      }

      const isUnauthorized =
        error instanceof ApiError && error.status === 401;

      isRetryingRef.current = false;
      tokenRef.current = null;
      setUser(null);
      setToken(null);

      if (isUnauthorized) {
        sessionStorage.removeItem(AUTH_TOKEN_KEY);
        setSessionError(null);
        setSessionExpiredMessage(SESSION_EXPIRED_MESSAGE);
      } else {
        const fallbackMessage =
          error instanceof ApiError && error.status === 403
            ? "Access denied while verifying your session."
            : "Unable to verify your session. Please try again.";

        setSessionExpiredMessage(null);
        setSessionError(
          error instanceof Error && error.message.trim()
            ? error.message
            : fallbackMessage
        );
      }

      setIsLoading(false);
    },
    []
  );

  useEffect(() => {
    isMountedRef.current = true;

    const handleUnauthorized = (expiredToken: string) => {
      if (!isMountedRef.current) {
        return;
      }

      if (!tokenRef.current || expiredToken !== tokenRef.current) {
        return;
      }

      operationId.current += 1;
      isRetryingRef.current = false;
      tokenRef.current = null;
      advanceSessionGeneration();

      sessionStorage.removeItem(AUTH_TOKEN_KEY);

      setUser(null);
      setToken(null);
      setIsLoading(false);
      setSessionError(null);
      setSessionExpiredMessage(SESSION_EXPIRED_MESSAGE);
    };

    setUnauthorizedHandler(handleUnauthorized);

    const savedToken = sessionStorage.getItem(AUTH_TOKEN_KEY);

    if (savedToken) {
      const currentOperation = ++operationId.current;

      async function restoreSession() {
        try {
          const response = await getProfile(savedToken!);
          applyRestorationSuccess(
            currentOperation,
            savedToken!,
            response.user
          );
        } catch (error) {
          applyRestorationFailure(currentOperation, error);
        }
      }

      void restoreSession();
    }

    return () => {
      isMountedRef.current = false;
      operationId.current += 1;
      isRetryingRef.current = false;
      clearUnauthorizedHandler(handleUnauthorized);
    };
  }, [applyRestorationFailure, applyRestorationSuccess]);

  async function login(input: LoginInput): Promise<boolean> {
    const currentOperation = ++operationId.current;
    isRetryingRef.current = false;

    setIsLoading(true);
    setSessionError(null);
    setSessionExpiredMessage(null);

    try {
      const response = await loginRequest(input);

      if (
        operationId.current !== currentOperation ||
        !isMountedRef.current
      ) {
        return false;
      }

      tokenRef.current = response.token;
      advanceSessionGeneration();
      sessionStorage.setItem(AUTH_TOKEN_KEY, response.token);

      setToken(response.token);
      setUser(response.user);
      return true;
    } catch (error) {
      if (
        operationId.current === currentOperation &&
        isMountedRef.current
      ) {
        sessionStorage.removeItem(AUTH_TOKEN_KEY);
        tokenRef.current = null;
        advanceSessionGeneration();
        setToken(null);
        setUser(null);
      }

      throw error;
    } finally {
      if (
        operationId.current === currentOperation &&
        isMountedRef.current
      ) {
        setIsLoading(false);
      }
    }
  }

  function logout() {
    operationId.current += 1;
    isRetryingRef.current = false;
    tokenRef.current = null;
    advanceSessionGeneration();

    sessionStorage.removeItem(AUTH_TOKEN_KEY);

    setUser(null);
    setToken(null);
    setIsLoading(false);
    setSessionError(null);
    setSessionExpiredMessage(null);
  }

  async function retrySession(): Promise<void> {
    if (isRetryingRef.current) {
      return;
    }

    const savedToken = sessionStorage.getItem(AUTH_TOKEN_KEY);
    if (!savedToken) {
      setSessionError(null);
      setUser(null);
      setToken(null);
      setIsLoading(false);
      return;
    }

    isRetryingRef.current = true;
    setIsLoading(true);
    setSessionError(null);

    const currentOperation = ++operationId.current;

    try {
      const response = await getProfile(savedToken);
      applyRestorationSuccess(currentOperation, savedToken, response.user);
    } catch (error) {
      applyRestorationFailure(currentOperation, error);
    }
  }

  const value: AuthContextValue = {
    user,
    token,
    isAuthenticated: Boolean(user && token),
    isLoading,
    sessionError,
    sessionExpiredMessage,
    login,
    logout,
    retrySession,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
