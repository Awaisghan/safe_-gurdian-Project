"use client";

import { useState, useActionState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Eye,
  EyeOff,
  GraduationCap,
  Heart,
  KeyRound,
  Lock,
  LogIn,
  Loader2,
  Mail,
  MapPin,
  ShieldCheck,
  UserRound,
  UsersRound,
} from "lucide-react";
import { register, login } from "@/lib/auth-actions";

type AuthMode = "login" | "create";

const benefits = [
  { icon: ShieldCheck, text: "Instant SOS Alert" },
  { icon: MapPin, text: "Share Location" },
  { icon: UsersRound, text: "Trusted Contacts" },
  { icon: Bell, text: "Real-time Updates" },
];

function SafeGuardianLogoMark({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 64 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Outer crimson shield */}
      <path
        d="M32 3L6 13.5V33.5C6 51.2 17.1 63.8 32 69C46.9 63.8 58 51.2 58 33.5V13.5L32 3Z"
        fill="#D01925"
      />
      {/* Inner dark navy shield */}
      <path
        d="M32 7.5L10.5 16.2V33.5C10.5 48.6 19.7 59.5 32 64.2C44.3 59.5 53.5 48.6 53.5 33.5V16.2L32 7.5Z"
        fill="#12223D"
      />
      {/* Subtle white inner ring */}
      <path
        d="M32 10.2L13 17.9V33.5C13 47 21.1 56.8 32 61.1C42.9 56.8 51 47 51 33.5V17.9L32 10.2Z"
        stroke="rgba(255,255,255,0.22)"
        strokeWidth="1.2"
      />
      {/* Person head */}
      <circle cx="32" cy="26.5" r="7.2" fill="#FFFFFF" />
      {/* Person shoulders */}
      <path
        d="M19.5 46.5C19.5 39.8 25.1 35.5 32 35.5C38.9 35.5 44.5 39.8 44.5 46.5V48.5H19.5V46.5Z"
        fill="#FFFFFF"
      />
      {/* Red tie / safety accent */}
      <path d="M30.6 35.8H33.4L34.2 46.5L32 48.5L29.8 46.5L30.6 35.8Z" fill="#D01925" />
    </svg>
  );
}

function ShieldLockIcon() {
  return (
    <svg
      width="38"
      height="42"
      viewBox="0 0 38 42"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M19 2.5L4 8.5V20C4 30.2 10.4 37.5 19 40.5C27.6 37.5 34 30.2 34 20V8.5L19 2.5Z"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        fill="rgba(255,255,255,0.08)"
      />
      <rect x="13" y="18.5" width="12" height="9.5" rx="2" fill="#FFFFFF" />
      <path
        d="M15.5 18.5V15.5C15.5 13.5 17 12 19 12C21 12 22.5 13.5 22.5 15.5V18.5"
        stroke="#FFFFFF"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <circle cx="19" cy="23.2" r="1.3" fill="#0E1B33" />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="#0B1324" aria-hidden="true">
      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43Zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45Z" />
    </svg>
  );
}

export default function AuthPage({ mode }: { mode: AuthMode }) {
  const isLogin = mode === "login";
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Forgot Password OTP state
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState<"email" | "reset">("email");
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotOtp, setForgotOtp] = useState("");
  const [forgotNewPassword, setForgotNewPassword] = useState("");
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState("");
  const [forgotPending, setForgotPending] = useState(false);
  const [forgotError, setForgotError] = useState<string | null>(null);
  const [forgotMessage, setForgotMessage] = useState<string | null>(null);
  const [loginSuccessBanner, setLoginSuccessBanner] = useState<string | null>(null);

  const [registerState, registerAction, registerPending] = useActionState(register, undefined);
  const [loginState, loginAction, loginPending] = useActionState(login, undefined);

  const state = isLogin ? loginState : registerState;
  const formAction = isLogin ? loginAction : registerAction;
  const isPending = isLogin ? loginPending : registerPending;

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setForgotError(null);
    setForgotMessage(null);
    setForgotPending(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: forgotEmail }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok) {
        setForgotError(data.error ?? "Failed to send OTP.");
        return;
      }
      setForgotMessage(data.message ?? "OTP sent to your email.");
      setForgotStep("reset");
    } catch {
      setForgotError("Network error. Please try again.");
    } finally {
      setForgotPending(false);
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    setForgotError(null);
    setForgotMessage(null);
    setForgotPending(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: forgotEmail,
          otp: forgotOtp,
          newPassword: forgotNewPassword,
          confirmPassword: forgotConfirmPassword,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok) {
        setForgotError(data.error ?? "Failed to reset password.");
        return;
      }
      setForgotOpen(false);
      setForgotStep("email");
      setForgotOtp("");
      setForgotNewPassword("");
      setForgotConfirmPassword("");
      setLoginSuccessBanner(data.message ?? "Password reset successfully! You can now log in.");
    } catch {
      setForgotError("Network error. Please try again.");
    } finally {
      setForgotPending(false);
    }
  }

  const title = forgotOpen
    ? "Reset Password"
    : isLogin
      ? "Welcome Back!"
      : "Create Your Account";
  const description = forgotOpen
    ? forgotStep === "email"
      ? "Enter your email to receive a 6-digit OTP"
      : `Enter the OTP sent to ${forgotEmail}`
    : isLogin
      ? "Sign in to your Safe Guardian account"
      : "Set up your personal safety account";

  return (
    <main className="auth-page">
      <div className="auth-stage">
        {/* Top-left red curved corner swoosh */}
        <svg
          className="auth-top-swoosh"
          viewBox="0 0 260 155"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M0 0H245C175 28 96 66 0 150V0Z"
            fill="url(#topSwooshGrad)"
          />
          <defs>
            <linearGradient id="topSwooshGrad" x1="0" y1="0" x2="220" y2="120" gradientUnits="userSpaceOnUse">
              <stop stopColor="#BA121D" />
              <stop offset="1" stopColor="#E12530" />
            </linearGradient>
          </defs>
        </svg>

        {/* Bottom flowing red + navy curved wave */}
        <svg
          className="auth-bottom-wave"
          viewBox="0 0 1440 210"
          preserveAspectRatio="none"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M0 84C190 48 415 110 680 146C965 185 1230 132 1440 120V210H0V84Z"
            fill="url(#redWaveGrad)"
          />
          <path
            d="M0 130C215 102 440 142 710 172C1005 204 1255 154 1440 134V210H0V130Z"
            fill="url(#navyWaveGrad)"
          />
          <defs>
            <linearGradient id="redWaveGrad" x1="0" y1="70" x2="1440" y2="210" gradientUnits="userSpaceOnUse">
              <stop stopColor="#DF222C" />
              <stop offset="0.45" stopColor="#B8121E" />
              <stop offset="1" stopColor="#8E0E19" />
            </linearGradient>
            <linearGradient id="navyWaveGrad" x1="0" y1="120" x2="1440" y2="210" gradientUnits="userSpaceOnUse">
              <stop stopColor="#1B2A4A" />
              <stop offset="0.5" stopColor="#0C172E" />
              <stop offset="1" stopColor="#162849" />
            </linearGradient>
          </defs>
        </svg>

        {/* Top-right Back to Home */}
        <Link className="auth-back" href="/">
          <ArrowLeft size={16} />
          <span>Back to Home</span>
        </Link>

        <div className="auth-container">
          {/* Left story column */}
          <section className="auth-story" aria-label="Safe Guardian personal safety information">
            <Link className="auth-brand" href="/" aria-label="Safe Guardian home">
              <SafeGuardianLogoMark className="auth-brand-logo" />
              <span className="auth-brand-text">
                <strong>
                  Safe <em>Guardian</em>
                </strong>
                <small>AI-Based Emergency Alert System</small>
              </span>
            </Link>

            <div className="auth-message">
              <h1>
                Your <span>Safety</span>
                <br />
                Our Priority
              </h1>
              <p>
                Stay protected with Safe Guardian &ndash;
                <br />
                an intelligent emergency alert system
                <br />
                that keeps you connected in critical moments.
              </p>

              <ul>
                {benefits.map(({ icon: Icon, text }) => (
                  <li key={text}>
                    <span className="auth-benefit-icon">
                      <Icon size={18} strokeWidth={2} />
                    </span>
                    <span>{text}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="auth-security">
              <ShieldLockIcon />
              <span>
                <strong>Your data is safe with us</strong>
                <small>Privacy. Security. Trust.</small>
              </span>
            </div>
          </section>

          {/* Right Auth Card */}
          <section className="auth-form-side" aria-labelledby="auth-title">
            <div className="auth-card">
              <SafeGuardianLogoMark className="auth-card-logo" />
              <h2 id="auth-title">{title}</h2>
              <p className="auth-card-subtitle">{description}</p>

              {/* Success banner after password reset */}
              {!forgotOpen && loginSuccessBanner && (
                <div className="auth-success-banner" role="status">
                  {loginSuccessBanner}
                </div>
              )}

              {/* Global form error (login invalid credentials) */}
              {!forgotOpen && state?.errors?.form && (
                <div className="auth-error-banner" role="alert">
                  {state.errors.form[0]}
                </div>
              )}
              {!forgotOpen && state?.message && (
                <div className="auth-error-banner" role="alert">
                  {state.message}
                </div>
              )}

              {forgotOpen ? (
                <>
                  {forgotError && (
                    <div className="auth-error-banner" role="alert">
                      {forgotError}
                    </div>
                  )}
                  {forgotMessage && (
                    <div className="auth-success-banner" role="status">
                      {forgotMessage}
                    </div>
                  )}

                  {forgotStep === "email" ? (
                    <form onSubmit={handleSendOtp}>
                      <div className="auth-field-group">
                        <label className="auth-field">
                          <Mail size={18} strokeWidth={1.8} />
                          <input
                            aria-label="Email Address"
                            placeholder="Enter your registered email"
                            type="email"
                            required
                            value={forgotEmail}
                            onChange={(e) => setForgotEmail(e.target.value)}
                          />
                        </label>
                      </div>

                      <button className="auth-submit" type="submit" disabled={forgotPending}>
                        {forgotPending ? (
                          <>
                            <Loader2 size={19} strokeWidth={2.2} className="auth-spinner" />
                            <span>Sending OTP…</span>
                          </>
                        ) : (
                          <>
                            <Mail size={19} strokeWidth={2.2} />
                            <span>Send 6-Digit OTP</span>
                          </>
                        )}
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={handleResetPassword}>
                      <div className="auth-field-group">
                        <label className="auth-field">
                          <KeyRound size={18} strokeWidth={1.8} />
                          <input
                            aria-label="6-Digit OTP"
                            placeholder="6-Digit OTP Code"
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            required
                            value={forgotOtp}
                            onChange={(e) => setForgotOtp(e.target.value)}
                          />
                        </label>
                      </div>

                      <div className="auth-field-group">
                        <label className="auth-field">
                          <Lock size={18} strokeWidth={1.8} />
                          <input
                            aria-label="New Password"
                            placeholder="New Password (min 6 chars)"
                            type={showPassword ? "text" : "password"}
                            required
                            minLength={6}
                            value={forgotNewPassword}
                            onChange={(e) => setForgotNewPassword(e.target.value)}
                          />
                          <button
                            type="button"
                            className="auth-eye-btn"
                            aria-label={showPassword ? "Hide password" : "Show password"}
                            onClick={() => setShowPassword((prev) => !prev)}
                          >
                            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                          </button>
                        </label>
                      </div>

                      <div className="auth-field-group">
                        <label className="auth-field">
                          <Lock size={18} strokeWidth={1.8} />
                          <input
                            aria-label="Confirm New Password"
                            placeholder="Confirm New Password"
                            type={showConfirmPassword ? "text" : "password"}
                            required
                            minLength={6}
                            value={forgotConfirmPassword}
                            onChange={(e) => setForgotConfirmPassword(e.target.value)}
                          />
                        </label>
                      </div>

                      <div className="auth-options">
                        <button
                          type="button"
                          className="auth-forgot"
                          disabled={forgotPending}
                          onClick={(e) => void handleSendOtp(e)}
                        >
                          Resend OTP
                        </button>
                        <button
                          type="button"
                          className="auth-forgot"
                          onClick={() => {
                            setForgotStep("email");
                            setForgotError(null);
                            setForgotMessage(null);
                          }}
                        >
                          Change Email
                        </button>
                      </div>

                      <button className="auth-submit" type="submit" disabled={forgotPending}>
                        {forgotPending ? (
                          <>
                            <Loader2 size={19} strokeWidth={2.2} className="auth-spinner" />
                            <span>Resetting Password…</span>
                          </>
                        ) : (
                          <>
                            <ShieldCheck size={19} strokeWidth={2.2} />
                            <span>Reset Password</span>
                          </>
                        )}
                      </button>
                    </form>
                  )}

                  <p className="auth-switch">
                    Remembered your password?{" "}
                    <button
                      type="button"
                      className="auth-forgot"
                      onClick={() => {
                        setForgotOpen(false);
                        setForgotStep("email");
                        setForgotError(null);
                        setForgotMessage(null);
                      }}
                    >
                      Back to Login
                    </button>
                  </p>
                </>
              ) : (
                <>
                  <form action={formAction}>
                {!isLogin && (
                  <div className="auth-field-group">
                    <label className="auth-field">
                      <UserRound size={18} strokeWidth={1.8} />
                      <input
                        aria-label="Full Name"
                        name="fullName"
                        placeholder="Full Name"
                        type="text"
                        autoComplete="name"
                      />
                    </label>
                    {state?.errors?.fullName && (
                      <span className="auth-field-error">{state.errors.fullName[0]}</span>
                    )}
                  </div>
                )}

                <div className="auth-field-group">
                  <label className="auth-field">
                    <Mail size={18} strokeWidth={1.8} />
                    <input
                      aria-label="Email Address"
                      name="email"
                      placeholder="Email Address"
                      type="email"
                      autoComplete={isLogin ? "email" : "new-email"}
                    />
                  </label>
                  {state?.errors?.email && (
                    <span className="auth-field-error">{state.errors.email[0]}</span>
                  )}
                </div>

                <div className="auth-field-group">
                  <label className="auth-field">
                    <Lock size={18} strokeWidth={1.8} />
                    <input
                      aria-label="Password"
                      name="password"
                      placeholder="Password"
                      type={showPassword ? "text" : "password"}
                      autoComplete={isLogin ? "current-password" : "new-password"}
                    />
                    <button
                      type="button"
                      className="auth-eye-btn"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      onClick={() => setShowPassword((prev) => !prev)}
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </label>
                  {state?.errors?.password && (
                    <span className="auth-field-error">{state.errors.password[0]}</span>
                  )}
                </div>

                {!isLogin && (
                  <div className="auth-field-group">
                    <label className="auth-field">
                      <Lock size={18} strokeWidth={1.8} />
                      <input
                        aria-label="Confirm Password"
                        name="confirmPassword"
                        placeholder="Confirm Password"
                        type={showConfirmPassword ? "text" : "password"}
                        autoComplete="new-password"
                      />
                      <button
                        type="button"
                        className="auth-eye-btn"
                        aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                      >
                        {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </label>
                    {state?.errors?.confirmPassword && (
                      <span className="auth-field-error">{state.errors.confirmPassword[0]}</span>
                    )}
                  </div>
                )}

                {isLogin ? (
                  <div className="auth-options">
                    <label>
                      <input type="checkbox" />
                      <span>Remember Me</span>
                    </label>
                    <button
                      type="button"
                      className="auth-forgot"
                      onClick={() => {
                        setForgotOpen(true);
                        setForgotStep("email");
                        setForgotError(null);
                        setForgotMessage(null);
                        setLoginSuccessBanner(null);
                      }}
                    >
                      Forgot Password?
                    </button>
                  </div>
                ) : (
                  <div className="auth-field-group">
                    <label className="auth-consent">
                      <input type="checkbox" name="termsAccepted" value="on" />
                      <span>I agree to the Terms and Privacy Policy</span>
                    </label>
                    {state?.errors?.termsAccepted && (
                      <span className="auth-field-error">{state.errors.termsAccepted[0]}</span>
                    )}
                  </div>
                )}

                <button className="auth-submit" type="submit" disabled={isPending}>
                  {isPending ? (
                    <>
                      <Loader2 size={19} strokeWidth={2.2} className="auth-spinner" />
                      <span>{isLogin ? "Signing in…" : "Creating account…"}</span>
                    </>
                  ) : isLogin ? (
                    <>
                      <LogIn size={19} strokeWidth={2.2} />
                      <span>Login</span>
                    </>
                  ) : (
                    <>
                      <span>Create Account</span>
                      <ArrowRight size={19} strokeWidth={2.2} />
                    </>
                  )}
                </button>
              </form>

              <div className="auth-divider">
                <span />
                <span>OR</span>
                <span />
              </div>

              <div className="auth-social">
                <button type="button">
                  <GoogleIcon />
                  <span>Continue with Google</span>
                </button>
                <button type="button">
                  <AppleIcon />
                  <span>Continue with Apple</span>
                </button>
              </div>

              <p className="auth-switch">
                {isLogin ? "Don't have an account?" : "Already have an account?"}{" "}
                <Link href={isLogin ? "/create-account" : "/login"}>
                  {isLogin ? "Create Account" : "Login"} <ArrowRight size={15} />
                </Link>
              </p>
                </>
              )}
            </div>
          </section>
        </div>
      </div>

      <footer className="auth-footer">
        <div className="auth-footer-items">
          <div className="auth-footer-item">
            <ShieldCheck size={24} strokeWidth={1.9} />
            <div>
              <strong>Stay Safe</strong>
              <small>Stay Connected</small>
            </div>
          </div>

          <span className="auth-footer-divider" aria-hidden="true" />

          <div className="auth-footer-item">
            <Heart size={24} strokeWidth={1.9} />
            <div>
              <strong>Together for a</strong>
              <small>Safer Community</small>
            </div>
          </div>

          <span className="auth-footer-divider" aria-hidden="true" />

          <div className="auth-footer-item">
            <GraduationCap size={24} strokeWidth={1.9} />
            <div>
              <strong>Safe Guardian</strong>
              <small>Emergency Alert System</small>
            </div>
          </div>
        </div>

        {/* Bottom-right decorative corner wave */}
        <svg
          className="auth-footer-swoosh"
          viewBox="0 0 220 90"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path d="M220 0C150 28 85 52 0 90H220V0Z" fill="#D01925" />
          <path d="M220 26C165 48 115 68 58 90H220V26Z" fill="#0D1930" />
        </svg>
      </footer>
    </main>
  );
}
