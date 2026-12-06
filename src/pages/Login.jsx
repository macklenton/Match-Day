
import React, { useState } from "react";

import {
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  getIdTokenResult,
} from "firebase/auth";

import { auth } from "../assets/firebase/firebase";
import MatchdayAuthShell from "../assets/components/Auth/MatchDayAuthShell";

import { useNavigate, useLocation } from "react-router-dom";

import {
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  CheckCircle,
  AlertCircle,
  Mail,
} from "lucide-react";

export default function Login({
  onSwitchToRegister,
  onSuccess,
  registerHref = "/register",
  homeHref = "/",
}) {
  const navigate = useNavigate();
  const location = useLocation();

  const [view, setView] = useState("login");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [forgotEmail, setForgotEmail] = useState("");

  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);

  const [banner, setBanner] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  // --------------------------------------------------
  // FRIENDLY FIREBASE ERRORS
  // --------------------------------------------------

  const friendlyError = (code) => {
    const errors = {
      "auth/invalid-email":
        "Please enter a valid email address.",

      "auth/invalid-credential":
        "Incorrect email or password.",

      "auth/user-disabled":
        "This account has been disabled.",

      "auth/too-many-requests":
        "Too many attempts. Please try again later.",

      "auth/network-request-failed":
        "Network error. Please check your internet connection.",

      "auth/user-not-found":
        "No account was found with these credentials.",

      "auth/wrong-password":
        "Incorrect email or password.",

      "auth/operation-not-allowed":
        "Email and password login is currently unavailable.",
    };

    return (
      errors[code] ||
      "Something went wrong. Please try again."
    );
  };

  // --------------------------------------------------
  // EMAIL VALIDATION
  // --------------------------------------------------

  const isValidEmail = (value) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
  };

  // --------------------------------------------------
  // SWITCH TO REGISTER
  // --------------------------------------------------

  const handleSwitchToRegister = () => {
    if (onSwitchToRegister) {
      onSwitchToRegister();
    } else {
      navigate(registerHref);
    }
  };

  // --------------------------------------------------
  // LOGIN FUNCTION
  // --------------------------------------------------

  const handleLogin = async (e) => {
    e.preventDefault();

    setBanner(null);
    setFieldErrors({});

    const trimmedEmail = email.trim();

    const errors = {};

    if (!isValidEmail(trimmedEmail)) {
      errors.email = "Please enter a valid email address.";
    }

    if (!password) {
      errors.password = "Please enter your password.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setLoading(true);

    try {
      // 1. Set Firebase authentication persistence.

      await setPersistence(
        auth,
        rememberMe
          ? browserLocalPersistence
          : browserSessionPersistence
      );

      // 2. Authenticate the user.

      const userCredential = await signInWithEmailAndPassword(
        auth,
        trimmedEmail,
        password
      );

      const user = userCredential.user;

      // 3. Refresh the Firebase token to retrieve
      // the latest custom claims.

      const tokenResult = await getIdTokenResult(user, true);

      const isAdmin = tokenResult.claims.admin === true;

      console.log("Logged-in user:", user.email);
      console.log("Admin:", isAdmin);

      // 4. Notify parent component if callback exists.

      if (onSuccess) {
        await onSuccess(user);
      }

      // 5. Check whether the user was redirected
      // to login from another page.

      const checkoutData = location.state?.checkoutData;
      const intendedDestination = location.state?.from;

      // 6. Return the user to checkout if that
      // was the original destination.

      if (intendedDestination === "/checkout") {
        navigate("/checkout", {
          replace: true,
          state: checkoutData
            ? { ...checkoutData }
            : undefined,
        });

        return;
      }

      // 7. Otherwise redirect according to permissions.

      if (isAdmin) {
        navigate("/admin/dashboard", {
          replace: true,
        });
      } else {
        navigate("/customer/dashboard", {
          replace: true,
        });
      }

    } catch (err) {
      console.error("Login error:", err);

      setBanner({
        type: "error",
        text: friendlyError(err.code),
      });

    } finally {
      setLoading(false);
    }
  };

  // --------------------------------------------------
  // FORGOT PASSWORD
  // --------------------------------------------------

  const handleForgotSubmit = async (e) => {
    e.preventDefault();

    setBanner(null);
    setFieldErrors({});

    const targetEmail = (forgotEmail || email).trim();

    if (!isValidEmail(targetEmail)) {
      setFieldErrors({
        forgotEmail: "Enter a valid email address.",
      });

      return;
    }

    setForgotLoading(true);

    try {
      await sendPasswordResetEmail(auth, targetEmail);

      setBanner({
        type: "success",
        text: "If an account exists for this email, a password reset email will be sent.",
      });

    } catch (err) {
      console.error("Password reset error:", err);

      setBanner({
        type: "error",
        text: friendlyError(err.code),
      });

    } finally {
      setForgotLoading(false);
    }
  };

  // --------------------------------------------------
  // STYLING
  // --------------------------------------------------

  const inputClass =
    "w-full rounded-xl border border-[#364156] bg-[#151C27] px-4 py-3.5 font-body text-[14px] leading-5 text-white placeholder:text-[#8993A3] outline-none transition-all duration-150 hover:border-[#536078] focus:border-[#C6F36B] focus:ring-2 focus:ring-[#C6F36B]/20 autofill:shadow-[inset_0_0_0_1000px_#151C27] autofill:[-webkit-text-fill-color:white]";

  const labelClass =
    "font-body text-[13px] font-semibold tracking-wide text-[#E5E7EB]";

  const primaryButtonClass =
    "flex w-full items-center justify-center gap-2 rounded-xl bg-[#C6F36B] px-5 py-3.5 font-display text-[14px] font-extrabold uppercase tracking-wider text-[#090B10] shadow-lg shadow-[#C6F36B]/10 transition-all duration-150 hover:bg-[#D4F88B] hover:shadow-[#C6F36B]/20 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50";

  const errorInputClass =
    "border-[#EF4444] focus:border-[#EF4444] focus:ring-[#EF4444]/20";

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <MatchdayAuthShell
      mode={view === "forgot" ? "forgot" : "login"}
      homeHref={homeHref}
      onSwitchMode={(target) => {
        setBanner(null);
        setFieldErrors({});

        if (target === "register") {
          handleSwitchToRegister();
        } else {
          setView("login");
        }
      }}
    >

      {/* NOTIFICATION BANNER */}

      {banner && (
        <div
          role={banner.type === "error" ? "alert" : "status"}
          className={`flex items-start gap-3 rounded-xl border p-4 font-body text-[13px] leading-5 ${
            banner.type === "success"
              ? "border-[#C6F36B]/30 bg-[#1C2611] text-[#C6F36B]"
              : "border-[#EF4444]/30 bg-[#EF4444]/10 text-[#FCA5A5]"
          }`}
        >
          {banner.type === "success" ? (
            <CheckCircle
              size={19}
              className="shrink-0"
            />
          ) : (
            <AlertCircle
              size={19}
              className="shrink-0"
            />
          )}

          <span>{banner.text}</span>
        </div>
      )}

      {/* ============================================= */}
      {/* LOGIN FORM */}
      {/* ============================================= */}

      {view === "login" ? (

        <form
          onSubmit={handleLogin}
          className="flex flex-col gap-6"
          noValidate
        >

          {/* HEADING */}

          <div className="space-y-2">

            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#C6F36B]">
              YOUR MATCHDAY STARTS HERE
            </span>

            <h2 className="font-display text-3xl font-extrabold uppercase tracking-tight text-white sm:text-4xl">
              Welcome{" "}
              <span className="text-[#C6F36B]">
                Back.
              </span>
            </h2>

            <p className="font-body text-[14px] leading-6 text-[#AAB3C2]">
              Log in to manage your bookings and get closer to the action.
            </p>

          </div>

          {/* LOGIN FIELDS */}

          <div className="flex flex-col gap-5">

            {/* EMAIL */}

            <div className="flex flex-col gap-2">

              <label
                htmlFor="login-email"
                className={labelClass}
              >
                Email Address
              </label>

              <input
                id="login-email"
                type="email"
                placeholder="name@example.co.ke"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);

                  setFieldErrors((prev) => ({
                    ...prev,
                    email: "",
                  }));
                }}
                required
                autoComplete="email"
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={
                  fieldErrors.email
                    ? "login-email-error"
                    : undefined
                }
                className={`${inputClass} ${
                  fieldErrors.email ? errorInputClass : ""
                }`}
              />

              {fieldErrors.email && (
                <span
                  id="login-email-error"
                  className="font-body text-xs text-[#F87171]"
                >
                  {fieldErrors.email}
                </span>
              )}

            </div>

            {/* PASSWORD */}

            <div className="flex flex-col gap-2">

              <label
                htmlFor="login-password"
                className={labelClass}
              >
                Password
              </label>

              <div className="relative">

                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);

                    setFieldErrors((prev) => ({
                      ...prev,
                      password: "",
                    }));
                  }}
                  required
                  autoComplete="current-password"
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={
                    fieldErrors.password
                      ? "login-password-error"
                      : undefined
                  }
                  className={`${inputClass} pr-12 ${
                    fieldErrors.password ? errorInputClass : ""
                  }`}
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword((prev) => !prev)
                  }
                  aria-label={
                    showPassword
                      ? "Hide password"
                      : "Show password"
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#9CA3AF] transition-colors hover:bg-white/5 hover:text-[#C6F36B] focus-visible:outline-2 focus-visible:outline-[#C6F36B]"
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>

              </div>

              {fieldErrors.password && (
                <span
                  id="login-password-error"
                  className="font-body text-xs text-[#F87171]"
                >
                  {fieldErrors.password}
                </span>
              )}

            </div>

            {/* REMEMBER ME / FORGOT PASSWORD */}

            <div className="flex flex-wrap items-center justify-between gap-3">

              <label className="inline-flex cursor-pointer items-center gap-2.5 font-body text-[13px] text-[#AAB3C2]">

                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) =>
                    setRememberMe(e.target.checked)
                  }
                  className="h-4 w-4 cursor-pointer rounded border border-[#536078] bg-[#151C27] accent-[#C6F36B] focus:ring-2 focus:ring-[#C6F36B]/30"
                />

                <span>Remember me</span>

              </label>

              <button
                type="button"
                onClick={() => {
                  setBanner(null);
                  setFieldErrors({});
                  setForgotEmail(email);
                  setView("forgot");
                }}
                className="font-body text-[13px] font-bold text-[#C6F36B] transition-colors hover:text-white hover:underline"
              >
                Forgot password?
              </button>

            </div>

          </div>

          {/* LOGIN BUTTON */}

          <button
            type="submit"
            disabled={loading}
            className={primaryButtonClass}
          >

            {loading && (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            )}

            <span>
              {loading ? "Signing In..." : "Log In"}
            </span>

            {!loading && (
              <ArrowRight
                size={18}
                strokeWidth={2}
              />
            )}

          </button>

          {/* REGISTER LINK */}

          <div className="border-t border-[#364156] pt-5">

            <p className="text-center font-body text-[13px] text-[#AAB3C2]">

              New to MATCHDAY?{" "}

              <button
                type="button"
                onClick={handleSwitchToRegister}
                className="font-bold text-[#C6F36B] transition-colors hover:text-white hover:underline"
              >
                Create an account
              </button>

            </p>

          </div>

        </form>

      ) : (

        /* ============================================= */
        /* FORGOT PASSWORD FORM */
        /* ============================================= */

        <form
          onSubmit={handleForgotSubmit}
          className="flex flex-col gap-6"
          noValidate
        >

          {/* HEADING */}

          <div className="space-y-2">

            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#C6F36B]">
              ACCOUNT RECOVERY
            </span>

            <h2 className="font-display text-3xl font-extrabold uppercase tracking-tight text-white sm:text-4xl">
              Reset Your{" "}
              <span className="text-[#C6F36B]">
                Password.
              </span>
            </h2>

            <p className="font-body text-[14px] leading-6 text-[#AAB3C2]">
              Enter your registered email address and we'll send you a secure password reset link.
            </p>

          </div>

          {/* EMAIL FIELD */}

          <div className="flex flex-col gap-2">

            <label
              htmlFor="forgot-email"
              className={labelClass}
            >
              Email Address
            </label>

            <input
              id="forgot-email"
              type="email"
              placeholder="name@example.co.ke"
              value={forgotEmail}
              onChange={(e) => {
                setForgotEmail(e.target.value);

                setFieldErrors((prev) => ({
                  ...prev,
                  forgotEmail: "",
                }));
              }}
              required
              autoComplete="email"
              aria-invalid={Boolean(fieldErrors.forgotEmail)}
              aria-describedby={
                fieldErrors.forgotEmail
                  ? "forgot-email-error"
                  : undefined
              }
              className={`${inputClass} ${
                fieldErrors.forgotEmail
                  ? errorInputClass
                  : ""
              }`}
            />

            {fieldErrors.forgotEmail && (
              <span
                id="forgot-email-error"
                className="font-body text-xs text-[#F87171]"
              >
                {fieldErrors.forgotEmail}
              </span>
            )}

          </div>

          {/* RESET BUTTON */}

          <button
            type="submit"
            disabled={forgotLoading}
            className={primaryButtonClass}
          >

            {forgotLoading && (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            )}

            <span>
              {forgotLoading
                ? "Sending Link..."
                : "Send Reset Link"}
            </span>

            {!forgotLoading && (
              <Mail size={18} />
            )}

          </button>

          {/* BACK TO LOGIN */}

          <button
            type="button"
            onClick={() => {
              setBanner(null);
              setFieldErrors({});
              setView("login");
            }}
            className="inline-flex items-center justify-center gap-2 font-body text-[13px] font-semibold text-[#AAB3C2] transition-colors hover:text-[#C6F36B]"
          >

            <ArrowLeft size={17} />

            Back to Login

          </button>

        </form>

      )}

    </MatchdayAuthShell>
  );
}
