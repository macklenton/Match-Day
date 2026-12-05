
import React from "react";

import AuthHero from "./AuthHero";
import AuthCard from "./AuthCard";

export default function MatchdayAuthShell({
  mode = "login",
  onSwitchMode,
  homeHref = "/",
  children,
}) {
  return (
    <main className="relative grid min-h-screen w-full grid-cols-1 overflow-x-hidden bg-[#090B10] font-body antialiased text-white selection:bg-[#C6F36B] selection:text-[#090B10] lg:grid-cols-12">

      {/* LEFT SIDE: HERO SECTION */}
      <AuthHero homeHref={homeHref} />

      {/* RIGHT SIDE: AUTHENTICATION SECTION */}
      <AuthCard
        mode={mode}
        onSwitchMode={onSwitchMode}
        homeHref={homeHref}
      >
        {children}
      </AuthCard>

    </main>
  );
}
