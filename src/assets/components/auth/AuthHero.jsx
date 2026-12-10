

import stadiumHero from "../../../Images/auth-hero.bg.jpg";

export default function AuthHero({ homeHref = "/" }) {
  return (
    <aside className="relative isolate lg:col-span-5 flex min-h-[320px] flex-col justify-between overflow-hidden bg-[#090B10] p-6 sm:p-8 lg:min-h-screen lg:p-10">

      {/* STADIUM BACKGROUND */}
      <img
        src={stadiumHero}
        alt="Football stadium illuminated by floodlights"
        className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
      />

      {/* IMAGE OVERLAYS */}
      <div className="absolute inset-0 -z-10 bg-black/35" />

      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#090B10] via-[#090B10]/65 to-[#090B10]/35" />

      {/* SUBTLE LEFT-TO-RIGHT GRADIENT */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#090B10]/45 via-transparent to-transparent" />

      {/* BRANDING */}
      <div className="relative z-10 flex items-center justify-between gap-3">

        <a
          href={homeHref}
          className="group flex items-center gap-3 text-white"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#C6F36B] text-[#090B10] shadow-lg shadow-black/30 transition-transform duration-150 group-hover:scale-105">
            <span className="material-symbols-outlined text-2xl">
              sports_soccer
            </span>
          </span>

          <span className="font-display text-2xl font-extrabold tracking-tight uppercase text-white">
            MATCHDAY
            <span className="text-[#C6F36B]">.</span>
          </span>
        </a>

        <span className="rounded-full border border-white/20 bg-black/40 px-3 py-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#C6F36B] backdrop-blur-md">
          FKF PL • TICKETS
        </span>
      </div>

      {/* HERO CONTENT */}
      <div className="relative z-10 flex max-w-lg flex-col gap-5 pb-5 pt-16 lg:pb-8 lg:pt-0">

        {/* EYEBROW */}
        <div className="flex items-center gap-3">
          <span className="h-[2px] w-9 rounded-full bg-[#C6F36B]" />

          <span className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#C6F36B]">
            THE GAME IS BETTER LIVE
          </span>
        </div>

        {/* HEADLINE */}
        <h1 className="font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-[42px] xl:text-5xl">
          Your next
          <span className="block text-[#C6F36B]">
            unforgettable
          </span>
          football experience starts here.
        </h1>

        {/* DESCRIPTION */}
        <p className="max-w-md font-body text-sm leading-7 text-white/90 sm:text-base">
          Discover Kenyan Premier League fixtures, choose your preferred
          stadium seats, and receive your digital match ticket.
          Experience every moment from the stands.
        </p>

        {/* FEATURES */}
        <div className="mt-2 flex flex-wrap gap-3">

          <div className="flex items-center gap-2 rounded-lg border border-white/15 bg-black/35 px-3 py-2.5 backdrop-blur-sm">
            <span className="material-symbols-outlined text-lg text-[#C6F36B]">
              event_seat
            </span>
            <span className="font-body text-xs font-semibold text-white">
              Choose your seats
            </span>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-white/15 bg-black/35 px-3 py-2.5 backdrop-blur-sm">
            <span className="material-symbols-outlined text-lg text-[#C6F36B]">
              confirmation_number
            </span>
            <span className="font-body text-xs font-semibold text-white">
              Digital tickets
            </span>
          </div>

        </div>
      </div>

      {/* BOTTOM MESSAGE */}
      <div className="relative z-10 hidden border-t border-white/20 pt-5 lg:block">
        <p className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-white/65">
          MADE FOR THE FANS. BUILT FOR MATCHDAY.
        </p>
      </div>

    </aside>
  );
}
