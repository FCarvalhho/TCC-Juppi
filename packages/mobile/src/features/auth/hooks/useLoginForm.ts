import { useState } from 'react';
import type { AuthAccount, AuthService } from '../types/auth';

export function useLoginForm(authService: AuthService, onSuccess?: (account: AuthAccount) => void) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [feedbackType, setFeedbackType] = useState<'error' | 'success' | ''>('');

  function showFeedback(message: string, type: 'error' | 'success') {
    setFeedback(message);
    setFeedbackType(type);
  }

  async function handleLogin() {
    const normalizedEmail = email.trim();
    if (!normalizedEmail || !password) {
      showFeedback('Preencha seu e-mail e sua senha para continuar.', 'error');
      return;
    }
    if (!normalizedEmail.includes('@')) {
      showFeedback('Digite um e-mail válido.', 'error');
      return;
    }

    setFeedback('');
    setFeedbackType('');
    setIsLoading(true);
    try {
      const result = await authService.login({ email: normalizedEmail, password });
      showFeedback(result.message, result.ok ? 'success' : 'error');
      if (result.ok) onSuccess?.(result.account);
    } catch {
      showFeedback('Não foi possível entrar. Tente novamente.', 'error');
    } finally {
      setIsLoading(false);
    }
  }

  return {
    email, setEmail, password, setPassword, isLoading, feedback, feedbackType,
    setFeedback, showFeedback, handleLogin,
  };
}
