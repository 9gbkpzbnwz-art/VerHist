import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Cloud,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import type { CloudSyncStatus, SignUpOutcome, SignUpParams } from '../hooks/useUserProfile';
import type { AuthUser } from '../types';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  cloudUser: AuthUser | null;
  syncStatus: CloudSyncStatus;
  authMessage: string;
  authIsError: boolean;
  onSignIn: (email: string, password: string) => Promise<boolean>;
  onSignUp: (params: SignUpParams) => Promise<SignUpOutcome>;
  onResetPassword: (email: string) => Promise<boolean>;
  onSignOut: () => Promise<void>;
  onSyncNow: () => Promise<void>;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  cloudUser,
  syncStatus,
  authMessage,
  authIsError,
  onSignIn,
  onSignUp,
  onResetPassword,
  onSignOut,
  onSyncNow,
}) => {
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setLocalError(null);
    }
  }, [isOpen, mode]);

  if (!isOpen) return null;

  const switchMode = (nextMode: 'login' | 'register' | 'reset') => {
    setMode(nextMode);
    setLocalError(null);
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  const validate = (): boolean => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !EMAIL_PATTERN.test(cleanEmail)) {
      setLocalError('Вкажи коректну електронну пошту.');
      return false;
    }
    if (mode === 'reset') {
      setLocalError(null);
      return true;
    }
    if (!password) {
      setLocalError('Вкажи пароль.');
      return false;
    }
    if (mode === 'register') {
      if (password.length < 6) {
        setLocalError('Пароль має містити щонайменше 6 символів.');
        return false;
      }
      if (password !== confirmPassword) {
        setLocalError('Паролі не збігаються. Перевір повторне введення.');
        return false;
      }
    }
    setLocalError(null);
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || busy) return;
    setBusy(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      if (mode === 'login') {
        const ok = await onSignIn(cleanEmail, password);
        if (ok) {
          setPassword('');
          onClose();
        }
      } else if (mode === 'register') {
        const outcome = await onSignUp({
          email: cleanEmail,
          password,
          confirmPassword,
          displayName: displayName.trim() || undefined,
        });
        if (outcome.ok && !outcome.needsEmailConfirmation) {
          setPassword('');
          setConfirmPassword('');
          onClose();
        } else if (outcome.ok && outcome.needsEmailConfirmation) {
          setPassword('');
          setConfirmPassword('');
        }
      } else {
        await onResetPassword(cleanEmail);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await onSignOut();
      setEmail('');
      setPassword('');
      setConfirmPassword('');
      setDisplayName('');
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
    (displayStatus.includes('створено') ||
      displayStatus.includes('синхронізовано') ||
      displayStatus.includes('надіслано') ||
      displayStatus.includes('Вітаємо'));

  return (
    <div
      className="vh-backdrop-fade fixed inset-0 z-50 flex items-center justify-center bg-[#08111d]/80 backdrop-blur-sm p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="vh-modal-pop w-full max-w-[440px] rounded-[22px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-5 sm:p-6 shadow-2xl space-y-4 my-auto">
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

        {cloudUser ? (
          <div className="rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f4ecd9]/70 dark:bg-[#0e1726] p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#82632c] dark:text-[#d6ad62]">
              <Cloud className="w-4 h-4 shrink-0" />
              <span>
                {syncStatus === 'syncing'
                  ? 'Синхронізація з базою...'
                  : syncStatus === 'error'
                  ? 'Помилка синхронізації'
                  : 'Підключено до Supabase'}
              </span>
            </div>

            <div className="space-y-0.5">
              <p className="text-base font-bold text-[#101b2d] dark:text-[#fffdf8]">
                {cloudUser.displayName || cloudUser.email}
              </p>
              <p className="text-xs text-[#718096] dark:text-[#b4bfd0] truncate">
                {cloudUser.email}
              </p>
            </div>

            <p className="text-xs text-[#526075] dark:text-[#b4bfd0] leading-relaxed">
              Твої результати тестів НМТ, пройдені теми, досягнення, ігри й статистика автоматично зберігаються для цього акаунта.
            </p>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                disabled={busy || syncStatus === 'syncing'}
                onClick={handleSyncNow}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#101b2d] dark:bg-[#d6ad62] text-white dark:text-[#101b2d] text-xs font-bold hover:brightness-110 disabled:opacity-60 min-h-[42px]"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`}
                />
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
            {mode !== 'reset' ? (
              <div
                role="tablist"
                aria-label="Режим авторизації"
                className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#f1eadc] dark:bg-[#0e1726] border border-[#e9e1d3] dark:border-[#2a3b58]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  onClick={() => switchMode('login')}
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
                  onClick={() => switchMode('register')}
                  className={`min-h-[40px] rounded-lg text-sm font-bold transition-all ${
                    mode === 'register'
                      ? 'bg-[#101b2d] dark:bg-[#d6ad62] text-[#d6ad62] dark:text-[#101b2d] shadow-sm'
                      : 'text-[#526075] dark:text-[#b4bfd0] hover:text-[#101b2d] dark:hover:text-white'
                  }`}
                >
                  Реєстрація
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 pb-1">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#82632c] dark:text-[#d6ad62] hover:underline min-h-[32px]"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Назад до входу</span>
                </button>
                <span className="text-xs font-semibold text-[#718096] dark:text-[#b4bfd0]">
                  Відновлення пароля
                </span>
              </div>
            )}

            <div className="space-y-3">
              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="authDisplayName"
                    className="block text-xs font-semibold text-[#243044] dark:text-[#e5dec9] mb-1"
                  >
                    Ім’я та прізвище (необов’язково)
                  </label>
                  <input
                    id="authDisplayName"
                    type="text"
                    autoComplete="name"
                    maxLength={60}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Наприклад, Вероніка Коваленко"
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
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#718096] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="authEmail"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setLocalError(null);
                    }}
                    placeholder="name@example.com"
                    className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-white dark:bg-[#0c1422] text-sm text-[#243044] dark:text-[#efe7d8] focus:outline-none focus:ring-2 focus:ring-[#d6ad62]"
                  />
                </div>
              </div>

              {mode !== 'reset' && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor="authPassword"
                      className="block text-xs font-semibold text-[#243044] dark:text-[#e5dec9]"
                    >
                      Пароль
                    </label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => switchMode('reset')}
                        className="text-[11px] font-semibold text-[#82632c] dark:text-[#d6ad62] hover:underline"
                      >
                        Забули пароль?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      id="authPassword"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      required
                      minLength={mode === 'register' ? 6 : 1}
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
              )}

              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="authConfirmPassword"
                    className="block text-xs font-semibold text-[#243044] dark:text-[#e5dec9] mb-1"
                  >
                    Повторення пароля
                  </label>
                  <div className="relative">
                    <input
                      id="authConfirmPassword"
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        setLocalError(null);
                      }}
                      placeholder="Введіть пароль ще раз"
                      className="w-full h-11 pl-3.5 pr-11 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-white dark:bg-[#0c1422] text-sm text-[#243044] dark:text-[#efe7d8] focus:outline-none focus:ring-2 focus:ring-[#d6ad62]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      aria-label={
                        showConfirmPassword ? 'Приховати повтор пароля' : 'Показати повтор пароля'
                      }
                      className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 inline-flex items-center justify-center rounded-lg text-[#718096] hover:text-[#101b2d] dark:hover:text-white"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              )}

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
                ) : (
                  <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#82632c] dark:text-[#d6ad62]" />
                )}
                <span>{displayStatus}</span>
              </div>

              <div className="space-y-2 pt-1">
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#101b2d] dark:bg-[#d6ad62] text-white dark:text-[#101b2d] text-sm font-bold hover:brightness-110 disabled:opacity-60 transition-all shadow-sm inline-flex items-center justify-center gap-2"
                >
                  {mode === 'reset' && <KeyRound className="w-4 h-4" />}
                  <span>
                    {busy
                      ? 'Зачекай...'
                      : mode === 'login'
                      ? 'Увійти'
                      : mode === 'register'
                      ? 'Зареєструватися'
                      : 'Надіслати лист для скидання'}
                  </span>
                </button>

                {mode === 'login' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => switchMode('register')}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f4ecd9]/60 dark:bg-[#0e1726] text-[#101b2d] dark:text-[#efe7d8] text-sm font-semibold hover:border-[#d6ad62] transition-all inline-flex items-center justify-center gap-2"
                  >
                    <UserPlus className="w-4 h-4 text-[#82632c] dark:text-[#d6ad62]" />
                    <span>Зареєструватися</span>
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
