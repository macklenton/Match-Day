
import { Link } from "react-router-dom";
import {
  MapPin,
  Ticket,
  ArrowUpRight,
  Armchair,
  MoveUp,
} from "lucide-react";

const ticketCategories = [
  {
    name: "VIP",
    price: "KSh 2,500",
    description: "Premium comfort and exclusive viewing.",
    color: "bg-purple-500",
    border: "border-purple-500/30",
  },
  {
    name: "Premium",
    price: "KSh 1,800",
    description: "Excellent views of all the action.",
    color: "bg-[#C6F36B]",
    border: "border-[#C6F36B]/30",
  },
  {
    name: "Regular",
    price: "KSh 1,000",
    description: "Great atmosphere at an affordable price.",
    color: "bg-blue-500",
    border: "border-blue-500/30",
  },
  {
    name: "Economy",
    price: "KSh 500",
    description: "Enjoy the game without breaking the bank.",
    color: "bg-orange-500",
    border: "border-orange-500/30",
  },
];

function StadiumExperience() {
  return (
    <section className="relative overflow-hidden bg-[#090B10] px-4 py-20 text-white md:px-10 lg:px-16">

      {/* Background decoration */}
      <div className="pointer-events-none absolute right-0 top-20 h-80 w-80 rounded-full bg-[#C6F36B]/5 blur-[100px]" />

      <div className="relative mx-auto max-w-7xl">

        {/* Section heading */}
        <div className="mb-14 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#C6F36B]/30 bg-[#C6F36B]/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] text-[#C6F36B]">
            <MapPin size={14} />
            The Stadium Experience
          </span>

          <h2 className="mt-5 text-3xl font-extrabold md:text-5xl">
            Find Your Perfect
            <span className="text-[#C6F36B]"> Seat.</span>
          </h2>

          <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-gray-400 md:text-base">
            Every seat brings you closer to the action.
            Choose your preferred stand, explore ticket categories
            and get ready for an unforgettable matchday.
          </p>
        </div>

        {/* Main content */}
        <div className="grid items-center gap-10 lg:grid-cols-2">

          {/* Stadium map */}
          <div className="rounded-2xl border border-[#303846] bg-[#11151D] p-4 md:p-7">

            <div className="mb-6 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold">Stadium Seating Map</h3>
               
              </div>

              <span className="flex items-center gap-2 rounded-full bg-[#C6F36B]/10 px-3 py-2 text-xs font-semibold text-[#C6F36B]">
                <MapPin size={14} />
                Stadium
              </span>
            </div>

            {/* Map */}
            <div className="rounded-xl border border-[#303846] bg-[#090B10] p-3 md:p-5">

              {/* North */}
              <div className="mx-auto mb-3 flex min-h-16 w-[75%] items-center justify-center rounded-xl border-2 border-purple-500/50 bg-purple-500/10 px-3 py-3 text-center">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-purple-400">
                    North Stand
                  </p>
                  <p className="mt-1 text-sm font-bold">VIP</p>
                </div>
              </div>

              {/* West, pitch, East */}
              <div className="grid grid-cols-[0.8fr_2fr_0.8fr] items-stretch gap-2">

                {/* West */}
                <div className="flex min-h-44 items-center justify-center rounded-xl border-2 border-blue-500/50 bg-blue-500/10 p-2 text-center">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-blue-400">
                      West
                    </p>
                    <p className="mt-2 text-xs font-bold">Regular</p>
                    <p className="mt-1 text-[10px] text-gray-400">
                      Stand
                    </p>
                  </div>
                </div>

                {/* Pitch */}
                <div className="relative flex min-h-44 items-center justify-center overflow-hidden rounded-lg border-2 border-green-500/40 bg-[#183C2A]">
                  <div className="absolute inset-2 rounded-md border border-white/40" />

                  <div className="absolute left-1/2 top-2 bottom-2 border-l border-white/40" />

                  <div className="absolute left-1/2 top-1/2 h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/40" />

                  <div className="absolute left-0 top-1/2 h-12 w-4 -translate-y-1/2 border-y border-r border-white/40" />

                  <div className="absolute right-0 top-1/2 h-12 w-4 -translate-y-1/2 border-y border-l border-white/40" />

                  <div className="relative z-10 text-center">
                    <MoveUp size={22} className="mx-auto mb-2 text-white/80" />
                    <p className="text-xs font-bold uppercase tracking-widest text-white">
                      The Pitch
                    </p>
                  </div>
                </div>

                {/* East */}
                <div className="flex min-h-44 items-center justify-center rounded-xl border-2 border-[#C6F36B]/50 bg-[#C6F36B]/10 p-2 text-center">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-[#C6F36B]">
                      East
                    </p>
                    <p className="mt-2 text-xs font-bold">Premium</p>
                    <p className="mt-1 text-[10px] text-gray-400">
                      Stand
                    </p>
                  </div>
                </div>
              </div>

              {/* South */}
              <div className="mx-auto mt-3 flex min-h-16 w-[75%] items-center justify-center rounded-xl border-2 border-orange-500/50 bg-orange-500/10 px-3 py-3 text-center">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-orange-400">
                    South Stand
                  </p>
                  <p className="mt-1 text-sm font-bold">Economy</p>
                </div>
              </div>

              {/* Compass */}
              <div className="mt-5 flex items-center justify-center gap-5 text-[10px] font-semibold uppercase tracking-widest text-gray-500">
                <span>N - North</span>
                <span>E - East</span>
                <span>W - West</span>
                <span>S - South</span>
              </div>
            </div>

            
          </div>

          {/* Ticket categories */}
          <div>
            <div className="mb-6">
              <p className="text-sm font-semibold uppercase tracking-widest text-[#C6F36B]">
                Choose your experience
              </p>

              <h3 className="mt-2 text-2xl font-bold md:text-3xl">
                Ticket Categories
              </h3>

              <p className="mt-3 text-sm leading-6 text-gray-400">
                Select a ticket category that suits your budget
                and enjoy the beautiful game your way.
              </p>
            </div>

            <div className="space-y-4">
              {ticketCategories.map((category) => (
                <div
                  key={category.name}
                  className={`flex items-center justify-between gap-3 rounded-xl border ${category.border} bg-[#11151D] p-4 transition duration-300 hover:-translate-y-1 hover:bg-[#181E29]`}
                >
                  <div className="flex items-center gap-4">
                    <div className={`h-3 w-3 shrink-0 rounded-full ${category.color}`} />

                    <div>
                      <h4 className="font-bold">
                        {category.name}
                      </h4>

                      <p className="mt-1 text-xs text-gray-400">
                        {category.description}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="font-bold text-white">
                      {category.price}
                    </p>
                    <p className="text-[10px] text-gray-500">
                      Per ticket
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Explore button */}
            <Link
              to="/stadiums"
              className="mt-8 flex w-full items-center justify-center gap-3 rounded-xl bg-[#C6F36B] px-6 py-4 font-bold text-black transition duration-300 hover:bg-[#b5e653] hover:shadow-lg hover:shadow-[#C6F36B]/10"
            >
              <Ticket size={20} />
              Explore Stadiums
              <ArrowUpRight size={19} />
            </Link>

            <div className="mt-5 flex items-center justify-center gap-2 text-xs text-gray-500">
              <Armchair size={15} />
              Find your seat. Feel the atmosphere.
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}

export default StadiumExperience;
