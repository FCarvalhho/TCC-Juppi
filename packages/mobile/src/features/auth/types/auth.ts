export type UserRole = 'athlete' | 'owner';
export type LoginCredentials = { email: string; password: string };
export type AuthAccount = {
  email: string;
  name: string;
  role: UserRole;
  arenaName?: string;
};
export type LoginResult =
  | { ok: true; message: string; account: AuthAccount }
  | { ok: false; message: string };

export interface AuthService {
  login(credentials: LoginCredentials): Promise<LoginResult>;
}
