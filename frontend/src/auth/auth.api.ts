import { apiRequest } from "../api/client";

import type {
  RegisterInput,
  RegisterResponse,
  LoginInput,
  LoginResponse,
  ProfileResponse,
} from "../types/auth";

export async function register(
  input: RegisterInput
): Promise<RegisterResponse> {
  return apiRequest<RegisterResponse>(
    "/auth/register",
    {
      method: "POST",
      body: input,
    }
  );
}

export async function login(
  input: LoginInput
): Promise<LoginResponse> {
  return apiRequest<LoginResponse>(
    "/auth/login",
    {
      method: "POST",
      body: input,
    }
  );
}

export async function getProfile(
  token: string
): Promise<ProfileResponse> {
  return apiRequest<ProfileResponse>(
    "/auth/me",
    {
      token,
    }
  );
}
