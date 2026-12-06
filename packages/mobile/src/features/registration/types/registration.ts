import type { UserRole } from '@/src/features/auth/types/auth';

export type { UserRole } from '@/src/features/auth/types/auth';

export type RegistrationInput = {
  role: UserRole;
  name: string;
  email: string;
  password: string;
  document?: string; birthDate?: string; phone?: string;
};

export type RegistrationResult = { ok: boolean; message: string };

export interface RegistrationService {
  register(input: RegistrationInput): Promise<RegistrationResult>;
}
