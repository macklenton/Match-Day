import {
  Search,
  Armchair,
  Ticket,
  
} from "lucide-react";
const steps = [
  {
    number: "01",
    title: "Discover a Match",
    description:
      "Explore upcoming FKF Premier League fixtures, discover your favourite teams and find the perfect matchday experience.",
    icon: Search,
  },
  {
    number: "02",
    title: "Choose Your Seat",
    description:
      "Pick your preferred stadium and select your seat. Find the perfect spot to enjoy every moment of the action.",
    icon: Armchair,
  },
  {
    number: "03",
    title: "Secure Your Ticket",
    description:
      "Complete your booking with a secure payment and receive your digital match ticket. You're ready for matchday!",
    icon: Ticket,
  },
];
function HowItWorks() {
  return (
    <section className="relative overflow-hidden bg-[#090B10] px-4 py-20 text-white md:px-10 lg:px-16">

      {/* Background decoration */}
      <div className="pointer-events-none absolute -left-40 top-20 h-80 w-80 rounded-full bg-[#C6F36B]/5 blur-[100px]" />
      <div className="pointer-events-none absolute -right-40 bottom-0 h-80 w-80 rounded-full bg-[#C6F36B]/5 blur-[100px]" />

      <div className="relative mx-auto max-w-7xl">

        {/* Section heading */}
        <div className="mx-auto mb-14 max-w-2xl text-center">
          <span className="inline-block rounded-full border border-[#C6F36B]/30 bg-[#C6F36B]/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] text-[#C6F36B]">
            Simple. Fast. Exciting.
          </span>

          <h2 className="mt-5 text-3xl font-extrabold tracking-tight md:text-5xl">
            Your Matchday,
            <span className="text-[#C6F36B]"> Made Easy.</span>
          </h2>

          <p className="mt-5 text-sm leading-7 text-gray-400 md:text-base">
            Getting into the game has never been easier.
            Follow three simple steps and get ready to experience
            Kenyan football live.
          </p>
        </div>

        {/* Three cards */}
        <div className="grid gap-6 md:grid-cols-3">
          {steps.map((step, index) => (
            <div
              key={step.number}
              className="group relative overflow-hidden rounded-2xl border border-[#303846] bg-[#11151D] p-7 transition duration-300 hover:-translate-y-2 hover:border-[#C6F36B]/60 hover:bg-[#181E29] md:p-8"
            >
              {/* Number */}
              <div className="absolute right-6 top-5 text-5xl font-black text-white/[0.04] transition group-hover:text-[#C6F36B]/10">
                {step.number}
              </div>

              {/* Icon */}
              <div className="mb-8 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#C6F36B]/20 bg-[#C6F36B]/10 text-[#C6F36B] transition duration-300 group-hover:scale-110 group-hover:bg-[#C6F36B] group-hover:text-black">
                <step.icon size={32} strokeWidth={1.7} />
              </div>

              {/* Step label */}
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-[#C6F36B]">
                Step {index + 1}
              </p>

              {/* Content */}
              <h3 className="mb-4 text-xl font-bold md:text-2xl">
                {step.title}
              </h3>

              <p className="text-sm leading-7 text-gray-400">
                {step.description}
              </p>

              {/* Bottom accent */}
              <div className="mt-8 h-1 w-12 rounded-full bg-[#C6F36B] transition-all duration-300 group-hover:w-24" />
            </div>
          ))}
        </div>

        {/* Bottom message */}
        <div className="mt-12 text-center">
          <p className="text-sm font-medium text-gray-400">
            Three simple steps. One unforgettable experience.
          </p>
        </div>

      </div>
    </section>
  );
}

export default HowItWorks;
