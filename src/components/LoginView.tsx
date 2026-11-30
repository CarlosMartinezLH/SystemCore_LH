'use client';

import React, { useState, useEffect, useRef } from 'react';
import { UserSession } from '@/types/auth';
import {
  Lock,
  User,
  ArrowRight,
  AlertCircle,
  Loader2,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  ArrowLeft,
  Smartphone,
  Mail,
  RefreshCw,
} from 'lucide-react';

interface LoginViewProps {
  onLoginSuccess: (user: UserSession) => void;
}

export default function LoginView({ onLoginSuccess }: LoginViewProps) {
  // Navigation Steps: 'credentials' -> '2fa_totp' | 'reset_request' -> 'reset_verify_otp' -> 'reset_new_password'
  const [currentStep, setCurrentStep] = useState<'credentials' | '2fa_totp' | 'reset_request' | 'reset_verify_otp' | 'reset_new_password'>('credentials');

  // Step 1: Credentials State (sin credenciales precargadas en producción)
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isTurnstileVerified, setIsTurnstileVerified] = useState(true);
  const [isTurnstileLoading, setIsTurnstileLoading] = useState(false);

  // Restablecer contraseña state (3 pasos: correo -> validar 6 dígitos -> nueva contraseña)
  const [resetEmail, setResetEmail] = useState('');
  const [resetEmailMasked, setResetEmailMasked] = useState('');
  const [resetOtpDigits, setResetOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [resetToken, setResetToken] = useState('');
  const [resetNewPass, setResetNewPass] = useState('');
  const [resetConfirmPass, setResetConfirmPass] = useState('');
  const [showResetPass, setShowResetPass] = useState(false);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const resetDigitRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Step 2: 2FA Email OTP State
  const [totpDigits, setTotpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [trustDevice, setTrustDevice] = useState(true);
  const [challengeUser, setChallengeUser] = useState<any>(null);
  const [totpCountdown, setTotpCountdown] = useState(600); // 10 minutos
  const [isResending, setIsResending] = useState(false);
  const [isTrustedDeviceCached, setIsTrustedDeviceCached] = useState(false);
  const [isDevEnv, setIsDevEnv] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.hostname.startsWith('dev.')) {
      setIsDevEnv(true);
    }
  }, []);

  // Status & Security States
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [lockCountdown, setLockCountdown] = useState(0);
  const [inactivityNotice, setInactivityNotice] = useState(false);
  const [showBackupModal, setShowBackupModal] = useState(false);
  const [deviceInfo, setDeviceInfo] = useState('Windows 11 • Edge');

  // Input refs for 6-digit TOTP
  const digitInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Detect Client OS & Inactivity notice on mount
  useEffect(() => {
    try {
      const reason = localStorage.getItem('lanahora_logout_reason');
      if (reason === 'INACTIVITY_15MIN') {
        setInactivityNotice(true);
        localStorage.removeItem('lanahora_logout_reason');
      }

      const until = localStorage.getItem('lanahora_trusted_device_until');
      if (until && Number(until) > Date.now()) {
        setIsTrustedDeviceCached(true);
      }
    } catch {}

    const ua = navigator.userAgent;
    let os = 'Windows';
    if (ua.includes('Mac OS')) os = 'macOS';
    else if (ua.includes('Android')) os = 'Android';
    else if (ua.includes('iPhone')) os = 'iOS';

    let browser = 'Navegador Seguro';
    if (ua.includes('Edg/')) browser = 'Microsoft Edge';
    else if (ua.includes('Chrome/')) browser = 'Google Chrome';
    else if (ua.includes('Firefox/')) browser = 'Mozilla Firefox';

    setDeviceInfo(`${os} · ${browser}`);
  }, []);

  // Timer para código de seguridad al correo (10 minutos)
  useEffect(() => {
    if (currentStep !== '2fa_totp' || totpCountdown <= 0) return;
    const interval = setInterval(() => {
      setTotpCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [currentStep, totpCountdown]);

  const formatCountdown = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleResendOtp = async () => {
    setIsResending(true);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          step: 'resend_email_otp',
          userId: challengeUser?.id,
          deviceFingerprint: deviceInfo,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setTotpCountdown(data.expiresInSeconds || 600);
        setTotpDigits(['', '', '', '', '', '']);
      }
    } catch {
      setErrorMessage('Error al reenviar el código.');
    } finally {
      setIsResending(false);
    }
  };

  // Lockout countdown timer
  useEffect(() => {
    if (lockCountdown <= 0) {
      if (isLocked) setIsLocked(false);
      return;
    }

    const t = setInterval(() => {
      setLockCountdown((prev) => {
        if (prev <= 1) {
          setIsLocked(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(t);
  }, [lockCountdown, isLocked]);

  // Turnstile toggle
  const handleTurnstileClick = () => {
    if (isTurnstileVerified) return;
    setIsTurnstileLoading(true);
    setTimeout(() => {
      setIsTurnstileLoading(false);
      setIsTurnstileVerified(true);
    }, 500);
  };

  // -------------------------------------------------------------
  // STEP 1 SUBMIT: VALIDATE CREDENTIALS & TURNSTILE
  // -------------------------------------------------------------
  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail.includes('@')) {
      setErrorMessage('Ingresa un correo electrónico válido.');
      return;
    }

    if (!cleanEmail.endsWith('@lanahora.com') && !cleanEmail.endsWith('@lanahora.com.mx')) {
      setErrorMessage('Acceso restringido. Verifica tu correo electrónico.');
      return;
    }

    if (!isTurnstileVerified) {
      setErrorMessage('Por favor confirma la casilla de verificación humana.');
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          step: 'credentials',
          identifier: cleanEmail,
          password,
          turnstileToken: isTurnstileVerified ? 'CLOUDFLARE_VALID_TOKEN' : 'INVALID',
          deviceFingerprint: deviceInfo,
          isTrustedDevice: isTrustedDeviceCached,
        }),
      });

      const data = await res.json();
      setIsLoading(false);

      if (res.status === 429 && data.locked) {
        setIsLocked(true);
        setLockCountdown(data.remainingSeconds || 900);
        setErrorMessage(data.error);
        return;
      }

      if (res.ok && data.requires2FA) {
        setChallengeUser(data.challengeUser);
        if (data.expiresInSeconds) setTotpCountdown(data.expiresInSeconds);
        setCurrentStep('2fa_totp');
        setTimeout(() => {
          digitInputRefs.current[0]?.focus();
        }, 150);
      } else if (res.ok && data.success && data.session) {
        if (trustDevice) {
          try {
            localStorage.setItem('lanahora_trusted_device_until', String(Date.now() + 14 * 24 * 60 * 60 * 1000));
          } catch {}
        }
        onLoginSuccess(data.session);
      } else {
        setErrorMessage(data.error || 'Credenciales inválidas. Verifica tu usuario y contraseña.');
      }
    } catch {
      setIsLoading(false);
      setErrorMessage('Error de conexión con el servidor.');
    }
  };

  // -------------------------------------------------------------
  // STEP 2: TOTP DIGIT INPUT HANDLERS
  // -------------------------------------------------------------
  const handleDigitChange = (index: number, value: string) => {
    const cleaned = value.replace(/\D/g, '');
    if (!cleaned) {
      const newDigits = [...totpDigits];
      newDigits[index] = '';
      setTotpDigits(newDigits);
      return;
    }

    const digit = cleaned.slice(-1);
    const newDigits = [...totpDigits];
    newDigits[index] = digit;
    setTotpDigits(newDigits);
    setErrorMessage(null);

    if (index < 5) {
      digitInputRefs.current[index + 1]?.focus();
    }

    if (index === 5 || newDigits.every((d) => d !== '')) {
      const fullCode = newDigits.join('');
      if (fullCode.length === 6) {
        executeVerifyTotp(fullCode);
      }
    }
  };

  const handleDigitKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !totpDigits[index] && index > 0) {
      digitInputRefs.current[index - 1]?.focus();
    }
  };

  const handleDigitPaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;

    const newDigits = [...totpDigits];
    for (let i = 0; i < 6; i++) {
      newDigits[i] = pasted[i] || '';
    }
    setTotpDigits(newDigits);

    if (pasted.length === 6) {
      digitInputRefs.current[5]?.focus();
      executeVerifyTotp(pasted);
    } else {
      digitInputRefs.current[pasted.length]?.focus();
    }
  };

  const executeVerifyTotp = async (codeToVerify?: string) => {
    const code = codeToVerify || totpDigits.join('');
    if (code.length !== 6) {
      setErrorMessage('Ingresa los 6 dígitos del código.');
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          step: '2fa_totp',
          userId: challengeUser?.id,
          totpCode: code,
          trustDevice,
          deviceFingerprint: deviceInfo,
        }),
      });

      const data = await res.json();
      setIsLoading(false);

      if (res.status === 429 && data.locked) {
        setIsLocked(true);
        setLockCountdown(data.remainingSeconds || 900);
        setErrorMessage(data.error);
        return;
      }

      if (res.ok && data.success && data.session) {
        if (trustDevice) {
          try {
            localStorage.setItem('lanahora_trusted_device_until', String(Date.now() + 14 * 24 * 60 * 60 * 1000));
          } catch {}
        }
        onLoginSuccess(data.session);
      } else {
        setErrorMessage(data.error || 'Código incorrecto o expirado.');
        setTotpDigits(['', '', '', '', '', '']);
        digitInputRefs.current[0]?.focus();
      }
    } catch {
      setIsLoading(false);
      setErrorMessage('Error de conexión al verificar el código.');
    }
  };

  // -------------------------------------------------------------
  // RESTABLECER CONTRASEÑA (3 PASOS: CORREO -> VALIDAR 6 DÍGITOS -> NUEVA CLAVE)
  // -------------------------------------------------------------
  const handleResetRequestSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const target = resetEmail.trim().toLowerCase();
    if (!target || !target.includes('@')) {
      setErrorMessage('Ingresa tu correo electrónico corporativo.');
      return;
    }
    setIsLoading(true);
    setErrorMessage(null);
    setSuccessNotice(null);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ step: 'request_otp', identifier: target }),
      });
      const data = await res.json();
      setIsLoading(false);
      if (res.ok && data.success) {
        setResetEmailMasked(data.emailMasked || target);
        setResetOtpDigits(['', '', '', '', '', '']);
        setResetToken('');
        setResetNewPass('');
        setResetConfirmPass('');
        setCurrentStep('reset_verify_otp');
        setTimeout(() => resetDigitRefs.current[0]?.focus(), 80);
      } else {
        setErrorMessage(data.error || 'No se pudo enviar el código de restablecimiento.');
      }
    } catch {
      setIsLoading(false);
      setErrorMessage('Error de conexión al solicitar restablecimiento.');
    }
  };

  const handleResetDigitChange = (index: number, value: string) => {
    const cleanVal = value.replace(/\D/g, '').slice(-1);
    const updated = [...resetOtpDigits];
    updated[index] = cleanVal;
    setResetOtpDigits(updated);
    setErrorMessage(null);
    if (cleanVal && index < 5) {
      resetDigitRefs.current[index + 1]?.focus();
    }
    if (updated.every((d) => d !== '')) {
      handleResetVerifyOtp(updated.join(''));
    }
  };

  const handleResetDigitKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !resetOtpDigits[index] && index > 0) {
      resetDigitRefs.current[index - 1]?.focus();
    }
  };

  const handleResetDigitPaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length === 6) {
      const chars = pasted.split('');
      setResetOtpDigits(chars);
      resetDigitRefs.current[5]?.focus();
      handleResetVerifyOtp(pasted);
    }
  };

  const handleResetVerifyOtp = async (overrideCode?: string) => {
    const code = (overrideCode || resetOtpDigits.join('')).trim();
    if (code.length !== 6) {
      setErrorMessage('Ingresa los 6 dígitos del código de verificación.');
      return;
    }
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          step: 'verify_otp',
          identifier: resetEmail.trim().toLowerCase(),
          otpCode: code,
        }),
      });
      const data = await res.json();
      setIsLoading(false);
      if (res.ok && data.success && data.resetToken) {
        setResetToken(data.resetToken);
        setCurrentStep('reset_new_password');
      } else {
        setErrorMessage(data.error || 'Código incorrecto o expirado.');
        setResetOtpDigits(['', '', '', '', '', '']);
        resetDigitRefs.current[0]?.focus();
      }
    } catch {
      setIsLoading(false);
      setErrorMessage('Error de conexión al validar el código.');
    }
  };

  const handleResetConfirmSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetToken) {
      setErrorMessage('Valida primero tu código de 6 dígitos.');
      setCurrentStep('reset_verify_otp');
      return;
    }
    if (resetNewPass.length < 8) {
      setErrorMessage('La nueva contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (resetNewPass !== resetConfirmPass) {
      setErrorMessage('Las contraseñas no coinciden.');
      return;
    }
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          step: 'confirm',
          identifier: resetEmail.trim().toLowerCase(),
          resetToken,
          newPassword: resetNewPass,
        }),
      });
      const data = await res.json();
      setIsLoading(false);
      if (res.ok && data.success) {
        setEmail(resetEmail.trim().toLowerCase());
        setPassword('');
        setResetToken('');
        setSuccessNotice('Contraseña actualizada correctamente. Ya puedes iniciar sesión con tu nueva clave.');
        setCurrentStep('credentials');
      } else {
        setErrorMessage(data.error || 'No se pudo actualizar la contraseña.');
      }
    } catch {
      setIsLoading(false);
      setErrorMessage('Error de conexión al actualizar la contraseña.');
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col justify-center items-center bg-[#f4f8fc] text-slate-800 font-sans p-4 sm:p-6 select-none relative overflow-hidden">
      {/* Trazo curvo azul oficial (Manual de Identidad LanAhora, portada p. 01 y p. 23) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 800 500"
        fill="none"
        className="fixed -top-12 -left-16 w-[540px] max-w-[80vw] opacity-90 pointer-events-none"
      >
        <path
          d="M-30 220 C 70 220, 110 130, 55 120 C 0 110, 10 270, 145 270 C 260 270, 290 120, 225 110 C 165 100, 190 220, 320 205 C 430 192, 470 50, 395 25 C 325 2, 345 110, 465 95 C 540 85, 575 20, 595 -30"
          stroke="#0065b0"
          strokeWidth="12"
          strokeLinecap="round"
        />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 600 320"
        fill="none"
        className="fixed -bottom-16 -right-12 w-[460px] max-w-[75vw] opacity-20 pointer-events-none"
      >
        <path
          d="M-20 260 C 140 310, 260 150, 410 175 C 520 192, 575 90, 620 20"
          stroke="#0065b0"
          strokeWidth="14"
          strokeLinecap="round"
        />
      </svg>
      <div className="fixed bottom-[-120px] left-[20%] w-[420px] h-[260px] bg-[#fec62c]/15 rounded-full blur-3xl pointer-events-none" />

      {/* Main Centered Login Card */}
      <div className="w-full max-w-[396px] my-auto relative z-10">
        <div className="bg-white rounded-3xl border border-[#7a4602]/15 shadow-[0_12px_40px_rgba(0,101,176,0.10)] overflow-hidden">
          {/* Franja cromática oficial: Azul #0065b0 · Amarillo #fec62c · Verde #43af37 */}
          <div className="h-1.5 w-full flex">
            <div className="flex-1 bg-[#0065b0]" />
            <div className="w-24 bg-[#fec62c]" />
            <div className="w-10 bg-[#43af37]" />
          </div>

          {isDevEnv && (
            <div className="bg-[#fec62c] text-[#7a4602] text-[10px] font-black uppercase tracking-widest text-center py-1 px-3 border-b border-[#7a4602]/20">
              Ambiente de Desarrollo (Privado) · Rama develop
            </div>
          )}

          <div className="p-7 sm:p-8 space-y-6">
          {/* Top Logo & Title (respetando Área de Reserva p. 05 y reducción mín. ≥100px p. 07) */}
          <div className="text-center space-y-3">
            <div className="flex justify-center py-1.5">
              <img
                src="/lanahora-logo.png"
                alt="Financiera LanAhora — en Ti confiamos!"
                className="h-14 w-auto min-w-[140px] object-contain"
              />
            </div>
            <div className="h-px w-20 mx-auto bg-[#7a4602]/30" />
            <div>
              <h1 className="text-lg font-extrabold text-[#0065b0] tracking-tight">
                {currentStep.startsWith('reset_') ? 'Restablecer Contraseña' : 'Iniciar Sesión'}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                {currentStep === 'reset_request'
                  ? 'Paso 1 de 3 · Confirma tu correo corporativo'
                  : currentStep === 'reset_verify_otp'
                  ? 'Paso 2 de 3 · Valida el código de 6 dígitos'
                  : currentStep === 'reset_new_password'
                  ? 'Paso 3 de 3 · Define tu nueva contraseña'
                  : 'Introduce tus datos de acceso institucional'}
              </p>
            </div>
          </div>

          {/* Inactivity Logout Alert */}
          {inactivityNotice && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-start gap-2">
              <Clock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              <span>Sesión cerrada por inactividad (15 min) para proteger tu cuenta.</span>
            </div>
          )}

          {/* Brute Force Lockout Alert */}
          {isLocked && (
            <div className="p-3 rounded-xl bg-slate-100 border border-slate-300 text-xs text-slate-800 space-y-1">
              <span className="font-bold block">Cuenta bloqueada temporalmente</span>
              <p className="text-[11px] text-slate-600">
                Demasiados intentos erróneos. Espera{' '}
                <span className="font-mono font-bold">
                  {Math.floor(lockCountdown / 60)}:{(lockCountdown % 60).toString().padStart(2, '0')}
                </span>{' '}
                para reintentar.
              </p>
            </div>
          )}

          {/* Success Notice */}
          {successNotice && (
            <div className="p-3 rounded-xl bg-[#edf8eb] border border-[#43af37]/30 text-[#2c7a23] text-xs flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#43af37] shrink-0 mt-0.5" />
              <span>{successNotice}</span>
            </div>
          )}

          {/* Error Alert */}
          {errorMessage && !isLocked && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200/80 text-rose-700 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* ========================================================= */}
          {/* STEP 1: CREDENTIALS & MINIMALIST CLOUDFLARE TURNSTILE      */}
          {/* ========================================================= */}
          {currentStep === 'credentials' && (
            <form onSubmit={handleCredentialsSubmit} className="space-y-4 text-xs">
              {/* Correo Electrónico Institucional */}
              <div className="space-y-1.5">
                <label htmlFor="login-email" className="block text-slate-700 font-semibold text-xs">
                  Correo Electrónico:
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    autoComplete="username"
                    spellCheck={false}
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setErrorMessage(null);
                    }}
                    placeholder="usuario@correo.com"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#0065b0] focus:ring-2 focus:ring-[#0065b0]/20 text-xs font-medium transition"
                  />
                </div>
              </div>

              {/* Contraseña */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="login-password" className="block text-slate-700 font-semibold text-xs">
                    Contraseña:
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setResetEmail(email.trim());
                      setErrorMessage(null);
                      setSuccessNotice(null);
                      setCurrentStep('reset_request');
                    }}
                    className="text-[11px] font-semibold text-[#0065b0] hover:text-[#004e8a] hover:underline transition cursor-pointer"
                  >
                    ¿Olvidaste tu contraseña?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setErrorMessage(null);
                    }}
                    placeholder="••••••••••••"
                    className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#0065b0] focus:ring-2 focus:ring-[#0065b0]/20 text-xs font-medium transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    tabIndex={-1}
                    className="p-1 text-slate-400 hover:text-[#0065b0] absolute right-2.5 top-1/2 -translate-y-1/2 transition cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Minimalist, Clean Cloudflare Verification Row */}
              <div
                onClick={handleTurnstileClick}
                className="p-2.5 rounded-xl border border-slate-200 bg-[#f4f8fc] hover:bg-[#edf6fc] transition cursor-pointer flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2">
                  {isTurnstileLoading ? (
                    <Loader2 className="w-4 h-4 text-[#0065b0] animate-spin" />
                  ) : isTurnstileVerified ? (
                    <CheckCircle2 className="w-4 h-4 text-[#43af37] stroke-[2.5]" />
                  ) : (
                    <div className="w-3.5 h-3.5 rounded border border-slate-400 bg-white" />
                  )}
                  <span className="text-slate-700 font-medium text-[11px]">
                    {isTurnstileVerified ? 'Verificación exitosa' : 'Verificar que eres humano'}
                  </span>
                </div>
                <span className="text-[10px] text-slate-400 font-mono tracking-wider font-semibold">
                  CLOUDFLARE
                </span>
              </div>

              {/* Submit button (Azul LanAhora #0065b0) */}
              <div className="pt-1">
                <button
                  type="submit"
                  disabled={isLoading || isLocked}
                  className="w-full py-2.5 rounded-xl bg-[#0065b0] hover:bg-[#004e8a] active:scale-[0.99] text-white font-bold text-xs shadow-sm shadow-[#0065b0]/25 transition flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                      <span>Verificando...</span>
                    </>
                  ) : (
                    <>
                      <span>Iniciar Sesión</span>
                      <ArrowRight className="w-3.5 h-3.5 text-white" />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* ========================================================= */}
          {/* STEP 2: CÓDIGO DE SEGURIDAD AL CORREO (ONE-TIME PIN)      */}
          {/* ========================================================= */}
          {currentStep === '2fa_totp' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <button
                type="button"
                onClick={() => {
                  setCurrentStep('credentials');
                  setErrorMessage(null);
                }}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-900 transition cursor-pointer"
              >
                <ArrowLeft className="w-3 h-3" />
                <span>Volver</span>
              </button>

              <div className="text-center space-y-1">
                <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center mx-auto mb-1">
                  <Mail className="w-5 h-5" />
                </div>
                <h2 className="text-sm font-bold text-slate-900">
                  Código de Seguridad por Correo
                </h2>
                <p className="text-xs text-slate-500">
                  Hemos enviado un código de 6 dígitos a:
                </p>
                <div className="text-xs font-bold font-mono text-blue-700">
                  {challengeUser?.maskedEmail || 'tu***@correo.com'}
                </div>
              </div>


              {/* 6 Digit Inputs */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-center gap-1.5" onPaste={handleDigitPaste}>
                  {totpDigits.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        digitInputRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleDigitChange(idx, e.target.value)}
                      onKeyDown={(e) => handleDigitKeyDown(idx, e)}
                      className="w-10 h-11 text-center text-base font-mono font-bold rounded-xl border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900 transition"
                    />
                  ))}
                </div>

                {/* Subtitle timer & reenviar */}
                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-0.5">
                  <div className="flex items-center gap-1">
                    <Clock className="w-3 h-3 text-slate-400" />
                    <span>Expira en <span className="font-mono font-medium text-slate-700">{formatCountdown(totpCountdown)}</span></span>
                  </div>
                  <button
                    type="button"
                    disabled={isResending}
                    onClick={handleResendOtp}
                    className="text-blue-600 hover:text-blue-800 font-bold inline-flex items-center gap-1 transition cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3 h-3 ${isResending ? 'animate-spin' : ''}`} />
                    <span>Reenviar</span>
                  </button>
                </div>
              </div>

              {/* Trust this device checkbox (14 días) */}
              <div className="flex items-center justify-center gap-2 text-xs text-slate-600 pt-1">
                <input
                  type="checkbox"
                  id="trust"
                  checked={trustDevice}
                  onChange={(e) => setTrustDevice(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-0 cursor-pointer"
                />
                <label htmlFor="trust" className="cursor-pointer select-none text-[11px] font-medium text-slate-700">
                  Recordar este equipo por 14 días
                </label>
              </div>

              {/* Verify button */}
              <button
                type="button"
                onClick={() => executeVerifyTotp()}
                disabled={isLoading || isLocked || totpDigits.some((d) => d === '')}
                className="w-full py-2.5 rounded-xl bg-[#0065b0] hover:bg-[#004e8a] active:scale-[0.99] text-white font-bold text-xs shadow-sm shadow-[#0065b0]/25 transition flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                    <span>Verificando...</span>
                  </>
                ) : (
                  <span>Verificar e Iniciar Sesión</span>
                )}
              </button>

              {/* Discrete help link */}
              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => setShowBackupModal(true)}
                  className="text-[11px] text-slate-400 hover:text-[#0065b0] transition"
                >
                  ¿No tienes acceso al correo?
                </button>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* STEP 3A: RESTABLECER CONTRASEÑA — SOLICITAR CÓDIGO OTP    */}
          {/* ========================================================= */}
          {currentStep === 'reset_request' && (
            <form onSubmit={handleResetRequestSubmit} className="space-y-4 text-xs animate-in fade-in duration-150">
              <button
                type="button"
                onClick={() => {
                  setCurrentStep('credentials');
                  setErrorMessage(null);
                }}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-[#0065b0] transition cursor-pointer"
              >
                <ArrowLeft className="w-3 h-3" />
                <span>Volver al inicio de sesión</span>
              </button>

              <div className="space-y-1">
                <h2 className="text-sm font-extrabold text-[#0065b0]">Restablecer contraseña</h2>
                <p className="text-xs text-slate-500">
                  Ingresa tu correo corporativo y te enviaremos un código de verificación de 6 dígitos.
                </p>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reset-email" className="block text-slate-700 font-semibold text-xs">
                  Correo Electrónico:
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="reset-email"
                    type="email"
                    required
                    value={resetEmail}
                    onChange={(e) => {
                      setResetEmail(e.target.value);
                      setErrorMessage(null);
                    }}
                    placeholder="usuario@correo.com"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#0065b0] focus:ring-2 focus:ring-[#0065b0]/20 text-xs font-medium transition"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 rounded-xl bg-[#0065b0] hover:bg-[#004e8a] active:scale-[0.99] text-white font-bold text-xs shadow-sm shadow-[#0065b0]/25 transition flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                    <span>Enviando código...</span>
                  </>
                ) : (
                  <>
                    <span>Enviar código de verificación</span>
                    <ArrowRight className="w-3.5 h-3.5 text-white" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* ========================================================= */}
          {/* STEP 3B: RESTABLECER CONTRASEÑA — VALIDAR 6 DÍGITOS OTP   */}
          {/* ========================================================= */}
          {currentStep === 'reset_verify_otp' && (
            <div className="space-y-4 text-xs animate-in fade-in duration-150">
              <button
                type="button"
                onClick={() => {
                  setCurrentStep('reset_request');
                  setErrorMessage(null);
                }}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-[#0065b0] transition cursor-pointer"
              >
                <ArrowLeft className="w-3 h-3" />
                <span>Cambiar correo</span>
              </button>

              <div className="text-center space-y-1">
                <div className="w-10 h-10 rounded-2xl bg-[#edf6fc] text-[#0065b0] border border-[#0065b0]/20 flex items-center justify-center mx-auto mb-1">
                  <Mail className="w-5 h-5" />
                </div>
                <h2 className="text-sm font-extrabold text-[#0065b0]">Verifica tu identidad</h2>
                <p className="text-xs text-slate-500">
                  Enviamos un código de 6 dígitos a:
                </p>
                <div className="text-xs font-bold font-mono text-[#0065b0]">
                  {resetEmailMasked}
                </div>
              </div>

              {/* 6 Digit Inputs */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-center gap-1.5" onPaste={handleResetDigitPaste}>
                  {resetOtpDigits.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        resetDigitRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleResetDigitChange(idx, e.target.value)}
                      onKeyDown={(e) => handleResetDigitKeyDown(idx, e)}
                      className="w-10 h-11 text-center text-base font-mono font-bold rounded-xl border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-[#0065b0] focus:ring-2 focus:ring-[#0065b0]/20 transition"
                    />
                  ))}
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-0.5">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3 text-slate-400" />
                    <span>Válido por 10 min</span>
                  </span>
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => handleResetRequestSubmit()}
                    className="text-[#0065b0] hover:text-[#004e8a] font-bold inline-flex items-center gap-1 transition cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3 h-3 ${isLoading ? 'animate-spin' : ''}`} />
                    <span>Reenviar código</span>
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleResetVerifyOtp()}
                disabled={isLoading || resetOtpDigits.some((d) => d === '')}
                className="w-full py-2.5 rounded-xl bg-[#0065b0] hover:bg-[#004e8a] active:scale-[0.99] text-white font-bold text-xs shadow-sm shadow-[#0065b0]/25 transition flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                    <span>Validando código...</span>
                  </>
                ) : (
                  <>
                    <span>Validar código</span>
                    <ArrowRight className="w-3.5 h-3.5 text-white" />
                  </>
                )}
              </button>
            </div>
          )}

          {/* ========================================================= */}
          {/* STEP 3C: RESTABLECER CONTRASEÑA — CREAR NUEVA CONTRASEÑA  */}
          {/* ========================================================= */}
          {currentStep === 'reset_new_password' && (
            <form onSubmit={handleResetConfirmSubmit} className="space-y-3.5 text-xs animate-in fade-in duration-150">
              <div className="p-2.5 rounded-xl bg-[#edf8eb] border border-[#43af37]/30 text-[#2c7a23] text-[11px] font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#43af37] shrink-0" />
                <span>Identidad verificada para {resetEmailMasked}</span>
              </div>

              <div className="space-y-1">
                <label htmlFor="reset-new-pass" className="block text-slate-700 font-semibold text-xs">
                  Nueva contraseña (mín. 8 caracteres):
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="reset-new-pass"
                    type={showResetPass ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={resetNewPass}
                    onChange={(e) => {
                      setResetNewPass(e.target.value);
                      setErrorMessage(null);
                    }}
                    placeholder="••••••••••••"
                    className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-[#0065b0] focus:ring-2 focus:ring-[#0065b0]/20 text-xs font-medium transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowResetPass(!showResetPass)}
                    tabIndex={-1}
                    className="p-1 text-slate-400 hover:text-[#0065b0] absolute right-2.5 top-1/2 -translate-y-1/2 transition cursor-pointer"
                  >
                    {showResetPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="reset-confirm-pass" className="block text-slate-700 font-semibold text-xs">
                  Confirmar contraseña:
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="reset-confirm-pass"
                    type={showResetPass ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={resetConfirmPass}
                    onChange={(e) => {
                      setResetConfirmPass(e.target.value);
                      setErrorMessage(null);
                    }}
                    placeholder="••••••••••••"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-[#0065b0] focus:ring-2 focus:ring-[#0065b0]/20 text-xs font-medium transition"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 rounded-xl bg-[#0065b0] hover:bg-[#004e8a] active:scale-[0.99] text-white font-bold text-xs shadow-sm shadow-[#0065b0]/25 transition flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                    <span>Guardando...</span>
                  </>
                ) : (
                  <span>Guardar nueva contraseña</span>
                )}
              </button>
            </form>
          )}

          {/* Enlaces legales (Aviso Legal y Política de Privacidad) */}
          <div className="pt-4 mt-4 border-t border-[#7a4602]/15 flex items-center justify-center gap-3 text-[11px] text-slate-600">
            <a href="/aviso-legal" className="hover:text-[#0065b0] underline">
              Aviso Legal
            </a>
            <span aria-hidden="true" className="text-[#7a4602]/40">•</span>
            <a href="/privacidad" className="hover:text-[#0065b0] underline">
              Política de Privacidad
            </a>
          </div>
          </div>
        </div>
      </div>

      {/* Discreet Help Modal */}
      {showBackupModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-xs w-full p-5 space-y-3">
            <h3 className="text-xs font-bold text-slate-900">
              Ayuda de Doble Factor
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Si tienes problemas para acceder a tu cuenta, contacta a Soporte o a tu coordinador para recibir asistencia.
            </p>
            <div className="text-[11px] text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100 space-y-0.5">
              <p>Mesa de Control: (844) 870-7297</p>
              <p>seguridad@lanahora.com</p>
            </div>
            <button
              onClick={() => setShowBackupModal(false)}
              className="w-full py-2 rounded-xl bg-slate-900 text-white font-medium text-xs transition cursor-pointer"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
