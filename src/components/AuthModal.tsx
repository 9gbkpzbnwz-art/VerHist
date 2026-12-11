import React, { useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  Eye,
  EyeOff,
  LogOut,
  Mail,
  RefreshCw,
  X,
} from 'lucide-react';
import type { CloudSyncStatus, SignUpOutcome } from '../hooks/useUserProfile';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  cloudUser: User | null;
  syncStatus: CloudSyncStatus;
  authMessage: string;
  authIsError: boolean;
  pendingConfirmEmail: string | null;
  passwordRecoveryMode: boolean;
  onSignIn: (email: string, password: string) => Promise<boolean>;
  onSignUp: (
    email: string,
    password: string,
    displayName?: string,
  ) => Promise<SignUpOutcome>;
  onResendConfirmation: (email: string) => Promise<boolean>;
  onResetPassword: (email: string) => Promise<boolean>;
  onUpdatePassword: (newPassword: string) => Promise<boolean>;
  onSignOut: () => Promise<void>;
  onSyncNow: () => Promise<void>;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  cloudUser,
  syncStatus,
  authMessage,
  authIsError,
  pendingConfirmEmail,
  passwordRecoveryMode,
  onSignIn,
  onSignUp,
  onResendConfirmation,
  onResetPassword,
  onUpdatePassword,
  onSignOut,
  onSyncNow,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!isOpen) return null;

  const validate = () => {
    if (!email.trim() || !password) {
      setLocalError('Вкажи електронну пошту та пароль.');
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setLocalError('Вкажи коректну адресу електронної пошти.');
      return false;
    }
    if (password.length < 6) {
      setLocalError('Пароль має містити щонайменше 6 символів.');
      return false;
    }
    setLocalError(null);
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || busy) return;
    setBusy(true);
    try {
      if (mode === 'login') {
        await onSignIn(email, password);
      } else {
        const outcome = await onSignUp(email, password, displayName);
        if (outcome.alreadyExists) {
          setMode('login');
        }
      }
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    const targetEmail = pendingConfirmEmail || email.trim();
    if (!targetEmail || busy) return;
    setBusy(true);
    try {
      await onResendConfirmation(targetEmail);
    } finally {
      setBusy(false);
    }
  };

  const handleResetPassword = async () => {
    if (busy) return;
    if (!email.trim() || !email.includes('@')) {
      setLocalError('Спершу вкажи електронну пошту вище, щоб ми надіслали посилання для зміни пароля.');
      return;
    }
    setLocalError(null);
    setBusy(true);
    try {
      await onResetPassword(email);
    } finally {
      setBusy(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      setLocalError('Новий пароль має містити щонайменше 6 символів.');
      return;
    }
    setLocalError(null);
    setBusy(true);
    try {
      await onUpdatePassword(newPassword);
      setNewPassword('');
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await onSignOut();
    } finally {
      setBusy(false);
    }
  };

  const handleSyncNow = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await onSyncNow();
    } finally {
      setBusy(false);
    }
  };

  const isError = Boolean(localError || authIsError);
  const displayStatus = localError ?? authMessage;
  const isSuccessStatus =
    !isError &&
    (Boolean(pendingConfirmEmail) ||
      displayStatus.includes('створено') ||
      displayStatus.includes('надіслано') ||
      displayStatus.includes('синхронізовано') ||
      displayStatus.includes('Вхід виконано') ||
      displayStatus.includes('оновлено'));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#08111d]/80 backdrop-blur-sm p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[440px] rounded-[22px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-5 sm:p-6 shadow-2xl space-y-4 my-auto">
        <div className="flex items-center justify-between gap-3">
          <h2
            id="auth-modal-title"
            className="font-display text-2xl font-bold text-[#101b2d] dark:text-[#fffdf8]"
          >
            Акаунт VerHist
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#f1eadc] dark:bg-[#1e2f4a] text-xs font-semibold text-[#101b2d] dark:text-[#efe7d8] hover:brightness-95 min-h-[40px]"
          >
            <X className="w-4 h-4" />
            <span>Закрити</span>
          </button>
        </div>

        {passwordRecoveryMode ? (
          <form onSubmit={handleUpdatePassword} className="space-y-3">
            <p className="text-sm text-[#526075] dark:text-[#b4bfd0]">
              Введіть новий пароль для свого акаунта VerHist:
            </p>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                setLocalError(null);
              }}
              placeholder="Новий пароль (від 6 символів)"
              className="w-full h-11 px-3.5 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-white dark:bg-[#0c1422] text-sm text-[#243044] dark:text-[#efe7d8] focus:outline-none focus:ring-2 focus:ring-[#d6ad62]"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#101b2d] dark:bg-[#d6ad62] text-white dark:text-[#101b2d] text-sm font-bold"
            >
              {busy ? 'Збереження...' : 'Зберегти новий пароль'}
            </button>
          </form>
        ) : cloudUser ? (
          <div className="rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f4ecd9]/70 dark:bg-[#0e1726] p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#82632c] dark:text-[#d6ad62]">
              <Cloud className="w-4 h-4 shrink-0" />
              <span>
                {syncStatus === 'syncing'
                  ? 'Синхронізація з хмарою...'
                  : syncStatus === 'error'
                  ? 'Проблеми з підключенням'
                  : 'Підключено до бази даних Supabase'}
              </span>
            </div>
            <p className="text-sm font-semibold text-[#101b2d] dark:text-[#fffdf8] break-all">
              {cloudUser.email}
            </p>
            <p className="text-xs text-[#526075] dark:text-[#b4bfd0] leading-relaxed">
              Твій прогрес, пройдені уроки, ігри, тести, профорієнтація й цитати автоматично зберігаються у хмарній базі даних.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                disabled={busy || syncStatus === 'syncing'}
                onClick={handleSyncNow}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#101b2d] dark:bg-[#d6ad62] text-white dark:text-[#101b2d] text-xs font-bold hover:brightness-110 disabled:opacity-60 min-h-[42px]"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                <span>Синхронізувати</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleSignOut}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] text-xs font-semibold text-[#101b2d] dark:text-[#efe7d8] hover:border-[#b85c52] min-h-[42px]"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Вийти з акаунта</span>
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div
              role="tablist"
              aria-label="Режим входу"
              className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#f1eadc] dark:bg-[#0e1726] border border-[#e9e1d3] dark:border-[#2a3b58]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => {
                  setMode('login');
                  setLocalError(null);
                }}
                className={`min-h-[40px] rounded-lg text-sm font-bold transition-all ${
                  mode === 'login'
                    ? 'bg-[#101b2d] dark:bg-[#d6ad62] text-[#d6ad62] dark:text-[#101b2d] shadow-sm'
                    : 'text-[#526075] dark:text-[#b4bfd0] hover:text-[#101b2d] dark:hover:text-white'
                }`}
              >
                Увійти
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                onClick={() => {
                  setMode('register');
                  setLocalError(null);
                }}
                className={`min-h-[40px] rounded-lg text-sm font-bold transition-all ${
                  mode === 'register'
                    ? 'bg-[#101b2d] dark:bg-[#d6ad62] text-[#d6ad62] dark:text-[#101b2d] shadow-sm'
                    : 'text-[#526075] dark:text-[#b4bfd0] hover:text-[#101b2d] dark:hover:text-white'
                }`}
              >
                Реєстрація
              </button>
            </div>

            <div className="space-y-3">
              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="authDisplayName"
                    className="block text-xs font-semibold text-[#243044] dark:text-[#e5dec9] mb-1"
                  >
                    Твоє ім’я (необов’язково)
                  </label>
                  <input
                    id="authDisplayName"
                    type="text"
                    autoComplete="name"
                    maxLength={40}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Наприклад, Вероніка"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-white dark:bg-[#0c1422] text-sm text-[#243044] dark:text-[#efe7d8] focus:outline-none focus:ring-2 focus:ring-[#d6ad62]"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="authEmail"
                  className="block text-xs font-semibold text-[#243044] dark:text-[#e5dec9] mb-1"
                >
                  Електронна пошта
                </label>
                <input
                  id="authEmail"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setLocalError(null);
                  }}
                  placeholder="name@example.com"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-white dark:bg-[#0c1422] text-sm text-[#243044] dark:text-[#efe7d8] focus:outline-none focus:ring-2 focus:ring-[#d6ad62]"
                />
              </div>

              <div>
                <label
                  htmlFor="authPassword"
                  className="block text-xs font-semibold text-[#243044] dark:text-[#e5dec9] mb-1"
                >
                  Пароль
                </label>
                <div className="relative">
                  <input
                    id="authPassword"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setLocalError(null);
                    }}
                    placeholder="Щонайменше 6 символів"
                    className="w-full h-11 pl-3.5 pr-11 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-white dark:bg-[#0c1422] text-sm text-[#243044] dark:text-[#efe7d8] focus:outline-none focus:ring-2 focus:ring-[#d6ad62]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Приховати пароль' : 'Показати пароль'}
                    className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 inline-flex items-center justify-center rounded-lg text-[#718096] hover:text-[#101b2d] dark:hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Prominent Status Banner */}
              <div
                role="status"
                className={`rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed flex items-start gap-2 ${
                  isError
                    ? 'border-[#b85c52]/50 bg-[#f8e6e4] dark:bg-[#3a1f1d] text-[#7c2f27] dark:text-[#f8bcbc] font-medium'
                    : isSuccessStatus
                    ? 'border-[#477b62]/50 bg-[#e9f4ee] dark:bg-[#193329] text-[#285a43] dark:text-[#7de2b1] font-medium'
                    : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f4ecd9]/60 dark:bg-[#0e1726] text-[#526075] dark:text-[#b4bfd0]'
                }`}
              >
                {isError ? (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                ) : isSuccessStatus ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : null}
                <span>{displayStatus}</span>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#101b2d] dark:bg-[#d6ad62] text-white dark:text-[#101b2d] text-sm font-bold hover:brightness-110 disabled:opacity-60 transition-all shadow-sm"
              >
                {busy
                  ? 'Зачекай...'
                  : mode === 'login'
                  ? 'Увійти в акаунт'
                  : 'Зареєструватися'}
              </button>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                {pendingConfirmEmail && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleResend}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#82632c] dark:text-[#d6ad62] hover:underline"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Надіслати лист підтвердження ще раз</span>
                  </button>
                )}

                {mode === 'login' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleResetPassword}
                    className="text-xs font-semibold text-[#526075] dark:text-[#b4bfd0] hover:text-[#101b2d] dark:hover:text-[#d6ad62] hover:underline ml-auto"
                  >
                    Забули пароль?
                  </button>
                )}
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
