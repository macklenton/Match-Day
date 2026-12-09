
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  Heart,
  ShieldCheck,
  Target,
  Ticket,
  Trophy,
  Users,
  Zap,
} from "lucide-react";

const values = [
  {
    icon: Heart,
    title: "Passion for Football",
    description:
      "We believe football is more than a game. It brings people together, creates memories and builds communities.",
  },
  {
    icon: ShieldCheck,
    title: "Trust and Reliability",
    description:
      "We aim to make ticket discovery and booking straightforward, transparent and secure for every supporter.",
  },
  {
    icon: Users,
    title: "Built for Supporters",
    description:
      "Every part of the experience is designed around helping fans get closer to the teams and matches they love.",
  },
];

const steps = [
  {
    number: "01",
    icon: CalendarDays,
    title: "Discover a Match",
    description:
      "Explore upcoming fixtures and find the football matches you want to experience live.",
  },
  {
    number: "02",
    icon: Ticket,
    title: "Choose Your Tickets",
    description:
      "Explore available seating options and select the tickets that suit your matchday plans.",
  },
  {
    number: "03",
    icon: Zap,
    title: "Enjoy Matchday",
    description:
      "Complete your booking, access your ticket and get ready to experience football live.",
  },
];

export default function About() {
  return (
    <main className="min-h-screen bg-[#090B10] text-white">
      {/* HERO */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(198,243,107,0.13),transparent_50%)]" />

        <div className="relative mx-auto max-w-7xl px-5 py-24 md:px-10 md:py-32 lg:px-16">
          <div className="max-w-3xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#C6F36B]/20 bg-[#C6F36B]/10 px-4 py-2 text-xs font-bold uppercase tracking-widest text-[#C6F36B]">
              <Trophy size={15} />
              About MATCHDAY
            </div>

            <h1 className="text-4xl font-black leading-tight tracking-tight sm:text-5xl md:text-7xl">
              CLOSER TO THE GAME.
              <span className="block text-[#C6F36B]">
                CLOSER TO THE MOMENT.
              </span>
            </h1>

            <p className="mt-7 max-w-2xl text-base leading-8 text-gray-400 md:text-lg">
              MATCHDAY is a football ticketing platform designed to bring
              supporters closer to live football. Discover matches, explore
              stadiums, choose your seats and prepare for an unforgettable
              matchday experience.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <Link
                to="/explore-matches"
                className="inline-flex items-center gap-2 rounded-lg bg-[#C6F36B] px-6 py-4 text-sm font-bold text-black transition hover:-translate-y-1 hover:bg-[#b5e653]"
              >
                Explore Matches
                <ArrowRight size={18} />
              </Link>

              <Link
                to="/contact"
                className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-6 py-4 text-sm font-bold text-white transition hover:border-[#C6F36B] hover:text-[#C6F36B]"
              >
                Contact Us
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* OUR STORY */}
      <section className="mx-auto grid max-w-7xl gap-14 px-5 py-20 md:grid-cols-2 md:items-center md:px-10 lg:px-16 lg:py-28">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#C6F36B]">
            Our Story
          </p>

          <h2 className="mt-4 text-3xl font-black leading-tight sm:text-4xl">
            FOOTBALL IS BETTER
            <span className="text-[#C6F36B]"> WHEN YOU'RE THERE.</span>
          </h2>

          <div className="mt-7 space-y-5 text-sm leading-8 text-gray-400 md:text-base">
            <p>
              Football has a special place in our communities. From local
              rivalries to big league fixtures, the atmosphere of a live
              match is something that cannot be fully experienced through a
              screen.
            </p>

            <p>
              MATCHDAY aims to make discovering and booking football tickets
              easier. We bring match information, stadium details and ticket
              booking into one convenient experience.
            </p>

            <p>
              Our focus is on Kenyan football supporters and creating a
              platform that makes following the game and attending matches
              more accessible.
            </p>
          </div>
        </div>

        <div className="relative">
          <div className="absolute -inset-4 rounded-3xl bg-[#C6F36B]/5 blur-2xl" />

          <div className="relative overflow-hidden rounded-3xl border border-[#303846] bg-[#11151D] p-8 md:p-10">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#C6F36B]">
              <Trophy size={32} className="text-[#090B10]" />
            </div>

            <p className="mt-10 text-xs font-bold uppercase tracking-[0.2em] text-[#C6F36B]">
              Our Belief
            </p>

            <h3 className="mt-4 text-3xl font-black leading-tight md:text-4xl">
              THE GAME IS
              <span className="block text-[#C6F36B]">BETTER LIVE.</span>
            </h3>

            <p className="mt-5 text-sm leading-7 text-gray-400">
              Every goal, every tackle, every celebration and every moment
              shared with fellow supporters makes live football special.
            </p>

            <div className="mt-8 border-t border-[#303846] pt-6">
              <p className="text-sm font-bold text-white">
                MATCHDAY
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Bringing supporters closer to the game.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* MISSION AND VISION */}
      <section className="border-y border-white/10 bg-[#0D1119]">
        <div className="mx-auto grid max-w-7xl gap-6 px-5 py-16 md:grid-cols-2 md:px-10 lg:px-16">
          <div className="rounded-2xl border border-[#303846] bg-[#11151D] p-8 md:p-10">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#C6F36B]/10 text-[#C6F36B]">
              <Target size={25} />
            </div>

            <h3 className="mt-6 text-2xl font-black">OUR MISSION</h3>

            <p className="mt-4 text-sm leading-8 text-gray-400">
              To simplify football ticket discovery and booking by providing
              supporters with a convenient, accessible and reliable way to
              find matches and plan their stadium experiences.
            </p>
          </div>

          <div className="rounded-2xl border border-[#303846] bg-[#11151D] p-8 md:p-10">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#C6F36B]/10 text-[#C6F36B]">
              <Trophy size={25} />
            </div>

            <h3 className="mt-6 text-2xl font-black">OUR VISION</h3>

            <p className="mt-4 text-sm leading-8 text-gray-400">
              To become a trusted destination for football supporters looking
              to discover matches, access stadium experiences and connect
              with the excitement of live football.
            </p>
          </div>
        </div>
      </section>

      {/* OUR VALUES */}
      <section className="mx-auto max-w-7xl px-5 py-20 md:px-10 lg:px-16">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#C6F36B]">
            What Drives Us
          </p>

          <h2 className="mt-4 text-3xl font-black sm:text-4xl">
            WHAT WE STAND FOR
          </h2>

          <p className="mt-4 text-sm leading-7 text-gray-400">
            The principles behind the experience we want to create for
            football supporters.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {values.map((value) => {
            const Icon = value.icon;

            return (
              <div
                key={value.title}
                className="rounded-2xl border border-[#303846] bg-[#11151D] p-7 transition duration-300 hover:-translate-y-1 hover:border-[#C6F36B]/50"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#C6F36B]/10 text-[#C6F36B]">
                  <Icon size={24} />
                </div>

                <h3 className="mt-6 text-lg font-bold text-white">
                  {value.title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-gray-400">
                  {value.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="border-y border-white/10 bg-[#0D1119]">
        <div className="mx-auto max-w-7xl px-5 py-20 md:px-10 lg:px-16">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#C6F36B]">
              The MATCHDAY Experience
            </p>

            <h2 className="mt-4 text-3xl font-black sm:text-4xl">
              YOUR NEXT MATCHDAY
              <span className="text-[#C6F36B]"> STARTS HERE.</span>
            </h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {steps.map((step) => {
              const Icon = step.icon;

              return (
                <div
                  key={step.number}
                  className="rounded-2xl border border-[#303846] bg-[#11151D] p-7"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-3xl font-black text-[#C6F36B]/40">
                      {step.number}
                    </span>

                    <Icon size={26} className="text-[#C6F36B]" />
                  </div>

                  <h3 className="mt-8 text-lg font-bold text-white">
                    {step.title}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-gray-400">
                    {step.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-5 py-20 text-center md:px-10 lg:px-16">
        <h2 className="text-3xl font-black sm:text-4xl">
          READY FOR YOUR NEXT
          <span className="text-[#C6F36B]"> MATCHDAY?</span>
        </h2>

        <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-gray-400">
          Find upcoming matches, explore stadiums and get closer to the
          football you love.
        </p>

        <Link
          to="/explore-matches"
          className="mt-8 inline-flex items-center gap-2 rounded-lg bg-[#C6F36B] px-7 py-4 text-sm font-bold text-black transition hover:-translate-y-1 hover:bg-[#b5e653]"
        >
          Find Your Match
          <ArrowRight size={18} />
        </Link>
      </section>
    </main>
  );
}
