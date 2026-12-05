import React from "react";

import { ArrowLeft } from "lucide-react";
export default function AuthCard({
  mode = "login",
  onSwitchMode,
  homeHref = "/",
  children,
}) {
  return (
    <main className="lg:col-span-7 flex flex-col justify-between p-6 sm:p-10 lg:p-12 bg-surface">
      {/* TOP NAVIGATION */}
      <div className="flex items-center justify-between gap-4 max-w-lg w-full mx-auto">
        <a
          href={homeHref}
          className="inline-flex items-center gap-2 font-body text-[13px] font-medium text-[#AAB3C2] transition-colors duration-150 hover:text-[#C6F36B]"
        >
          <ArrowLeft size={18} strokeWidth={2} />
          <span>Back to Home</span>
        </a>
      </div>

      {/* AUTHENTICATION CARD */}
      <div className="max-w-lg w-full mx-auto my-8 bg-surface-card border border-outline-strong rounded-xl p-6 sm:p-8 flex flex-col gap-6">
        {/* LOGIN / REGISTER TABS */}
        {mode !== "forgot" && onSwitchMode && (
          <div className="grid grid-cols-2 p-1 rounded-lg bg-surface-secondary border border-outline">
            <button
              type="button"
              onClick={() => onSwitchMode("login")}
              className={
                mode === "login"
                  ? "py-2.5 rounded-md bg-primary text-on-primary font-display text-label-lg font-bold uppercase transition-colors"
                  : "py-2.5 rounded-md text-on-surface-muted font-display text-label-lg uppercase transition-colors hover:text-primary"
              }
            >
              Login
            </button>

            <button
              type="button"
              onClick={() => onSwitchMode("register")}
              className={
                mode === "register"
                  ? "py-2.5 rounded-md bg-primary text-on-primary font-display text-label-lg font-bold uppercase transition-colors"
                  : "py-2.5 rounded-md text-on-surface-muted font-display text-label-lg uppercase transition-colors hover:text-primary"
              }
            >
              Create Account
            </button>
          </div>
        )}

        {/* LOGIN OR REGISTER CONTENT */}
        {children}
      </div>

      {/* FOOTER */}
      <footer className="max-w-lg w-full mx-auto text-center font-body text-label-sm text-on-surface-muted">
        <p>
          Powered by Firebase Authentication • Instant digital stadium passes
          for MATCHDAY.
        </p>
      </footer>
    </main>
  );
}
