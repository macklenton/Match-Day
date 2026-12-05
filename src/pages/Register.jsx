
import React, { useState } from "react";
import { ArrowRight } from "lucide-react";
import {
  createUserWithEmailAndPassword,
  updateProfile,
} from "firebase/auth";

import {
  doc,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";

import { auth, db } from "../assets/firebase/firebase";
import { useNavigate } from "react-router-dom";

import MatchdayAuthShell from "../assets/components/Auth/MatchDayAuthShell";

// PASSWORD STRENGTH
function getPasswordStrength(password) {
  let score = 0;

  if (password.length >= 8) score++;
  if (/[A-Za-z]/.test(password) && /\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password) && password.length >= 10) score++;

  const labels = ["Strength", "Weak", "Fair", "Strong"];

  const activeColors = [
    "",
    "bg-[#EF4444]",
    "bg-[#F5A623]",
    "bg-[#22C55E]",
  ];

  return {
    score,
    label: labels[score],
    activeColor: activeColors[score],
  };
}

// FIREBASE ERROR MESSAGES
function getFriendlyError(code) {
  const errors = {
    "auth/email-already-in-use":
      "This email is already registered. Please log in instead.",
    "auth/invalid-email":
      "Please enter a valid email address.",
    "auth/weak-password":
      "Your password is too weak. Please choose a stronger one.",
    "auth/network-request-failed":
      "Network error. Check your internet connection.",
    "auth/too-many-requests":
      "Too many attempts. Please try again later.",
    "auth/operation-not-allowed":
      "Email registration is currently unavailable.",
    "auth/invalid-api-key":
      "Authentication configuration error. Please contact support.",
  };

  return errors[code] || "We couldn't create your account. Please try again.";
}

export default function Register({
  onSwitchToLogin,
  onSuccess,
  loginHref = "/login",
  homeHref = "/",
}) {
  const navigate = useNavigate();

  // FORM FIELDS
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // FORM OPTIONS
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // FORM STATUS
  const [loading, setLoading] = useState(false);
  const [bannerError, setBannerError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const strength = getPasswordStrength(password);

  // SWITCH TO LOGIN
  const handleSwitchToLogin = () => {
    if (onSwitchToLogin) {
      onSwitchToLogin();
    } else {
      navigate(loginHref);
    }
  };

  // REGISTER CUSTOMER
  const handleRegister = async (e) => {
    e.preventDefault();

    setBannerError("");

    const errors = {};

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const cleanPhone = phone.replace(/\s+/g, "");

    if (!trimmedName) {
      errors.name = "Full name is required.";
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = "Enter a valid email address.";
    }

    if (cleanPhone && !/^(?:7|1)\d{8}$/.test(cleanPhone)) {
      errors.phone = "Enter a valid Kenyan mobile number after +254.";
    }

    if (password.length < 6) {
      errors.password = "Password must be at least 6 characters.";
    }

    if (password !== confirmPassword) {
      errors.confirm = "Passwords do not match.";
    }

    if (!acceptedTerms) {
      errors.terms =
        "Please accept the Terms and Privacy Policy to continue.";
    }

    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) return;

    setLoading(true);

    let userCredential = null;

    try {
      // STEP 1: CREATE FIREBASE AUTH ACCOUNT
      userCredential = await createUserWithEmailAndPassword(
        auth,
        trimmedEmail,
        password
      );

      // STEP 2: UPDATE CUSTOMER DISPLAY NAME
      await updateProfile(userCredential.user, {
        displayName: trimmedName,
      });

      // STEP 3: SAVE CUSTOMER PROFILE IN FIRESTORE
      const customerPhone = cleanPhone ? `+254${cleanPhone}` : "";

      await setDoc(
        doc(db, "users", userCredential.user.uid),
        {
          uid: userCredential.user.uid,
          fullName: trimmedName,
          email: trimmedEmail,
          phone: customerPhone,
          role: "customer",
          createdAt: serverTimestamp(),
        }
      );

      // STEP 4: HANDLE SUCCESSFUL REGISTRATION
      if (onSuccess) {
        onSuccess(userCredential.user, {
          fullName: trimmedName,
          phone: customerPhone,
        });
      } else {
        navigate(homeHref, { replace: true });
      }

    } catch (err) {
      console.error("Registration error:", err);

      if (userCredential && err.code !== "auth/email-already-in-use") {
        setBannerError(
          "Your authentication account was created, but we couldn't finish setting up your profile. Please contact support before trying to register again."
        );
      } else {
        setBannerError(getFriendlyError(err.code));
      }

    } finally {
      setLoading(false);
    }
  };

  // MATCHDAY INPUT STYLES
  const inputClass =
    "w-full min-w-0 rounded-xl border border-[#364156] bg-[#151C27] px-4 py-3 font-body text-[13px] leading-5 text-white placeholder:text-[#8993A3] outline-none transition-all duration-150 hover:border-[#536078] focus:border-[#C6F36B] focus:ring-2 focus:ring-[#C6F36B]/20 autofill:shadow-[inset_0_0_0_1000px_#151C27] autofill:[-webkit-text-fill-color:white]";

  const labelClass =
    "font-body text-[12px] font-semibold tracking-wide text-[#E5E7EB]";

  const errorClass =
    "border-[#EF4444] focus:border-[#EF4444] focus:ring-[#EF4444]/20";

  const iconButtonClass =
    "absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#9CA3AF] transition-colors hover:bg-white/5 hover:text-[#C6F36B] focus-visible:outline-2 focus-visible:outline-[#C6F36B]";

  return (
    <MatchdayAuthShell
      mode="register"
      homeHref={homeHref}
      onSwitchMode={(target) => {
        if (target === "login") {
          handleSwitchToLogin();
        }
      }}
    >
      {/* ERROR MESSAGE */}
      {bannerError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 p-4 font-body text-[13px] leading-5 text-[#FCA5A5]"
        >
          <span className="material-symbols-outlined shrink-0 text-xl">
            error
          </span>

          <span>{bannerError}</span>
        </div>
      )}

      <form
        onSubmit={handleRegister}
        className="flex flex-col gap-5"
        noValidate
      >
        {/* REGISTER HEADING */}
        <div className="space-y-2">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#C6F36B]">
            BECOME PART OF THE ACTION
          </span>

          <h2 className="font-display text-3xl font-extrabold uppercase tracking-tight text-white sm:text-4xl">
            Join <span className="text-[#C6F36B]">MATCHDAY.</span>
          </h2>

          <p className="font-body text-[13px] leading-6 text-[#AAB3C2]">
            Create your account, discover fixtures and secure your seat.
          </p>
        </div>

        <div className="flex flex-col gap-4">

          {/* FULL NAME */}
          <div className="flex flex-col gap-2">
            <label htmlFor="reg-name" className={labelClass}>
              Full Name
            </label>

            <input
              id="reg-name"
              type="text"
              placeholder="e.g. Wanjiku Kamau"
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                setFieldErrors((prev) => ({ ...prev, name: "" }));
              }}
              autoComplete="name"
              required
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? "reg-name-error" : undefined}
              className={`${inputClass} ${
                fieldErrors.name ? errorClass : ""
              }`}
            />

            {fieldErrors.name && (
              <span id="reg-name-error" className="font-body text-xs text-[#F87171]">
                {fieldErrors.name}
              </span>
            )}
          </div>

          {/* EMAIL AND PHONE */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

            {/* EMAIL */}
            <div className="flex min-w-0 flex-col gap-2">
              <label htmlFor="reg-email" className={labelClass}>
                Email Address
              </label>

              <input
                id="reg-email"
                type="email"
                placeholder="name@example.co.ke"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, email: "" }));
                }}
                autoComplete="email"
                required
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? "reg-email-error" : undefined}
                className={`${inputClass} ${
                  fieldErrors.email ? errorClass : ""
                }`}
              />

              {fieldErrors.email && (
                <span id="reg-email-error" className="font-body text-xs text-[#F87171]">
                  {fieldErrors.email}
                </span>
              )}
            </div>

            {/* PHONE */}
            <div className="flex min-w-0 flex-col gap-2">
              <label htmlFor="reg-phone" className={labelClass}>
                Phone Number
              </label>

              <div className="flex min-w-0">
                <span className="inline-flex shrink-0 items-center rounded-l-xl border border-r-0 border-[#364156] bg-[#202A39] px-3 font-mono text-[12px] text-[#AAB3C2]">
                  +254
                </span>

                <input
                  id="reg-phone"
                  type="tel"
                  placeholder="712 345 678"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, phone: "" }));
                  }}
                  autoComplete="tel-national"
                  aria-invalid={Boolean(fieldErrors.phone)}
                  aria-describedby={fieldErrors.phone ? "reg-phone-error" : undefined}
                  className={`${inputClass} rounded-l-none ${
                    fieldErrors.phone ? errorClass : ""
                  }`}
                />
              </div>

              {fieldErrors.phone && (
                <span id="reg-phone-error" className="font-body text-xs text-[#F87171]">
                  {fieldErrors.phone}
                </span>
              )}
            </div>
          </div>

          {/* PASSWORD */}
          <div className="flex flex-col gap-2">
            <label htmlFor="reg-password" className={labelClass}>
              Password
            </label>

            <div className="relative">
              <input
                id="reg-password"
                type={showPassword ? "text" : "password"}
                placeholder="Create a strong password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, password: "" }));
                }}
                autoComplete="new-password"
                required
                aria-invalid={Boolean(fieldErrors.password)}
                className={`${inputClass} pr-12 ${
                  fieldErrors.password ? errorClass : ""
                }`}
              />

              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className={iconButtonClass}
              >
                <span className="material-symbols-outlined text-xl">
                  {showPassword ? "visibility_off" : "visibility"}
                </span>
              </button>
            </div>

            {/* PASSWORD STRENGTH */}
            <div className="flex items-center gap-3 pt-1">
              <div className="grid h-1.5 flex-1 grid-cols-3 gap-1 overflow-hidden rounded-full bg-[#151C27]">
                {[1, 2, 3].map((idx) => (
                  <span
                    key={idx}
                    className={`rounded-full transition-colors duration-150 ${
                      idx <= strength.score
                        ? strength.activeColor
                        : "bg-[#364156]"
                    }`}
                  />
                ))}
              </div>

              <span
                className={`font-mono text-[10px] font-semibold uppercase tracking-wider ${
                  strength.score === 3
                    ? "text-[#22C55E]"
                    : strength.score === 2
                      ? "text-[#F5A623]"
                      : strength.score === 1
                        ? "text-[#EF4444]"
                        : "text-[#8993A3]"
                }`}
              >
                {strength.label}
              </span>
            </div>

            {fieldErrors.password && (
              <span className="font-body text-xs text-[#F87171]">
                {fieldErrors.password}
              </span>
            )}

            <p className="font-body text-[11px] leading-4 text-[#8993A3]">
              Use at least 8 characters, including letters and numbers.
            </p>
          </div>

          {/* CONFIRM PASSWORD */}
          <div className="flex flex-col gap-2">
            <label htmlFor="reg-confirm" className={labelClass}>
              Confirm Password
            </label>

            <div className="relative">
              <input
                id="reg-confirm"
                type={showConfirm ? "text" : "password"}
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, confirm: "" }));
                }}
                autoComplete="new-password"
                required
                aria-invalid={Boolean(fieldErrors.confirm)}
                className={`${inputClass} pr-12 ${
                  fieldErrors.confirm ? errorClass : ""
                }`}
              />

              <button
                type="button"
                onClick={() => setShowConfirm((prev) => !prev)}
                aria-label={
                  showConfirm ? "Hide confirm password" : "Show confirm password"
                }
                className={iconButtonClass}
              >
                <span className="material-symbols-outlined text-xl">
                  {showConfirm ? "visibility_off" : "visibility"}
                </span>
              </button>
            </div>

            {fieldErrors.confirm && (
              <span className="font-body text-xs text-[#F87171]">
                {fieldErrors.confirm}
              </span>
            )}
          </div>

          {/* TERMS AND CONDITIONS */}
          <div className="space-y-1">
            <label className="inline-flex cursor-pointer items-start gap-2.5 font-body text-[12px] leading-5">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => {
                  setAcceptedTerms(e.target.checked);
                  setFieldErrors((prev) => ({ ...prev, terms: "" }));
                }}
                className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded border border-[#536078] bg-[#151C27] accent-[#C6F36B] focus:ring-2 focus:ring-[#C6F36B]/30"
              />

              <span className="text-[#AAB3C2]">
                I accept the{" "}
                <span className="font-semibold text-white underline">
                  Terms &amp; Conditions
                </span>{" "}
                and{" "}
                <span className="font-semibold text-white underline">
                  Privacy Policy
                </span>.
              </span>
            </label>

            {fieldErrors.terms && (
              <p className="font-body text-xs text-[#F87171]">
                {fieldErrors.terms}
              </p>
            )}
          </div>
        </div>

        {/* REGISTER BUTTON */}
        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#C6F36B] px-5 py-3.5 font-display text-[14px] font-extrabold uppercase tracking-wider text-[#090B10] shadow-lg shadow-[#C6F36B]/10 transition-all duration-150 hover:bg-[#D4F88B] hover:shadow-[#C6F36B]/20 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading && (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
          )}

          <span>
            {loading ? "Creating Account..." : "Create Account"}
          </span>

          {!loading && (
            <span className="material-symbols-outlined text-lg">
              <ArrowRight size={18} strokeWidth={2} />
            </span>
          )}
        </button>

        {/* LOGIN LINK */}
        <div className="border-t border-[#364156] pt-4">
          <p className="text-center font-body text-[13px] text-[#AAB3C2]">
            Already have an account?{" "}
            <button
              type="button"
              onClick={handleSwitchToLogin}
              className="font-bold text-[#C6F36B] transition-colors hover:text-white hover:underline"
            >
              Log in
            </button>
          </p>
        </div>
      </form>
    </MatchdayAuthShell>
  );
}
