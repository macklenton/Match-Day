

import { ArrowDown, CalendarDays, Search, Ticket } from "lucide-react";

function ExploreHero() {
  return (
    <section className="relative flex min-h-[480px] items-center overflow-hidden bg-[#090B10] text-white">

      {/* Background image */}
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage: "url('/images/explore-stadium.jpg')",
        }}
      ></div>

      {/* Dark overlay */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#090B10] via-[#090B10]/90 to-[#090B10]/30"></div>
      <div className="absolute inset-0 bg-gradient-to-t from-[#090B10] via-transparent to-black/20"></div>

      {/* Hero content */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-5 py-20 md:px-10 lg:px-16">

        

        {/* Heading */}
        <h1 className="max-w-3xl text-4xl font-black uppercase leading-[1.1] tracking-tight sm:text-5xl md:text-6xl lg:text-7xl">
          ALL THE ACTION.
          <br />
          <span className="text-[#C6F36B]">ONEPLACE</span>
        </h1>

        {/* Description */}
        <p className="mt-6 max-w-xl text-sm leading-7 text-gray-300 md:text-base">
          Discover upcoming fixtures, follow your favourite Kenyan clubs
          and get ready to experience the beautiful game live.
        </p>

    

        {/* Bottom information */}
        <div className="mt-14 flex flex-wrap items-center gap-x-8 gap-y-4 border-t border-white/10 pt-6">
          <div className="flex items-center gap-3">
            <CalendarDays className="text-[#C6F36B]" size={20} />
            <div>
              <p className="text-sm font-bold text-white">Season 2026/27</p>
              <p className="text-xs text-gray-400">Follow the action</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Ticket className="text-[#C6F36B]" size={20} />
            <div>
              <p className="text-sm font-bold text-white">Live the game</p>
              <p className="text-xs text-gray-400">Find your next match</p>
            </div>
          </div>
        </div>

      </div>

      {/* Scroll indicator */}
      <a
        href="#fixtures"
        aria-label="Scroll to fixtures"
        className="absolute bottom-8 right-8 hidden h-11 w-11 items-center justify-center rounded-full border border-white/20 text-white transition hover:border-[#C6F36B] hover:text-[#C6F36B] md:flex"
      >
        <ArrowDown size={20} />
      </a>
    </section>
  );
}

export default ExploreHero;
