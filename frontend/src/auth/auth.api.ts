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
  void input;
  throw new Error("Not implemented");
}

export async function login(
  input: LoginInput
): Promise<LoginResponse> {
  void input;
  throw new Error("Not implemented");
}

export async function getProfile(
  token: string
): Promise<ProfileResponse> {
  void token;
  throw new Error("Not implemented");
}
