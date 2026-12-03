
import { useState } from "react";
import { MapPin, Check, ArrowRight } from "lucide-react";

import nyayoOutside from "../../../images/stadiums/nyayo-exterior.png";
import nyayoInside from "../../../images/stadiums/nyayo-interior.png";

import kasaraniOutside from "../../../images/stadiums/kasarani-exterior.png";
import kasaraniInside from "../../../images/stadiums/kasarani-interior.png";

import talantaOutside from "../../../images/stadiums/talanta-exterior.png";
import talantaInside from "../../../images/stadiums/talanta-interior.png";

const stadiums = [
  {
    id: "nyayo",
    name: "Nyayo National Stadium",
    location: "Nairobi, Kenya",
    description:"A historic sporting venue in the heart of Nairobi, known for hosting major football matches.",
    outsideImage: nyayoOutside,
    insideImage: nyayoInside,
    capacity: "About 30,000",
  },
  {
    id: "kasarani",
    name: "Moi International Sports Centre",
    location: "Kasarani, Nairobi",
    description:"A major multi-purpose sporting complex and one of Kenya's best-known football venues.",
    outsideImage: kasaraniOutside,
    insideImage: kasaraniInside,
    capacity: "About 60,000",
  },
  {
    id: "talanta",
    name: "Talanta Sports City",
    location: "Jamhuri, Nairobi",
    description:"A modern sports venue designed to provide an exciting experience for Kenyan sports fans.",
    outsideImage: talantaOutside,
    insideImage: talantaInside,
    capacity: "Above 60,000",
  },
];

function StadiumShowcase({ onSelectStadium }) {
  const [selectedStadium, setSelectedStadium] = useState(null);

  const handleSelect = (stadium) => {
    setSelectedStadium(stadium.id);

    if (onSelectStadium) {
      onSelectStadium(stadium);
    }
  };

  return (
    <section className="bg-[#090B10] px-5 py-20 text-white sm:px-8 lg:px-16">

      {/* Section heading */}
      <div className="mx-auto mb-12 max-w-3xl text-center">
        <p className="mb-3 text-sm font-bold uppercase tracking-[0.25em] text-[#C6F36B]">
          Explore Our Venues
        </p>

        <h2 className="text-3xl font-black tracking-tight sm:text-4xl lg:text-5xl">
          Choose Your <span className="text-[#C6F36B]">Stadium.</span>
        </h2>

        <p className="mt-5 text-sm leading-7 text-gray-400 sm:text-base">
          Discover Kenya's top football venues. Explore their exterior and
          interior views before choosing where you want your next matchday
          experience.
        </p>
      </div>

      {/* Stadium cards */}
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 lg:grid-cols-3">

        {stadiums.map((stadium) => {
          const isSelected = selectedStadium === stadium.id;

          return (
            <article
              key={stadium.id}
              className={`group overflow-hidden rounded-2xl border bg-[#11151D] transition duration-300 hover:-translate-y-2 hover:border-[#C6F36B]/60 hover:shadow-xl hover:shadow-black/30 ${
                isSelected
                  ? "border-[#C6F36B] ring-1 ring-[#C6F36B]"
                  : "border-white/10"
              }`}
            >
              {/* Stadium images */}
              <div className="grid grid-cols-2 gap-1">
                <div className="relative h-48 overflow-hidden sm:h-56">
                  <img
                    src={stadium.outsideImage}
                    alt={`${stadium.name} exterior view`}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />

                  
                </div>

                <div className="relative h-48 overflow-hidden sm:h-56">
                  <img
                    src={stadium.insideImage}
                    alt={`${stadium.name} interior view`}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />

                 
                </div>
              </div>

              {/* Stadium information */}
              <div className="p-6">

                <div className="mb-3 flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-xs text-gray-400">
                    <MapPin size={14} className="text-[#C6F36B]" />
                    {stadium.location}
                  </span>

                  {isSelected && (
                    <span className="flex items-center gap-1 text-xs font-bold text-[#C6F36B]">
                      <Check size={14} />
                      Selected
                    </span>
                  )}
                </div>

                <h3 className="text-xl font-bold leading-snug">
                  {stadium.name}
                </h3>

                <p className="mt-3 min-h-[72px] text-sm leading-6 text-gray-400">
                  {stadium.description}
                </p>

                <div className="my-5 border-t border-white/10" />

                <div className="mb-5 flex items-center justify-between">
                  <span className="text-xs text-gray-500">
                    Stadium capacity
                  </span>

                  <span className="text-sm font-semibold text-gray-200">
                    {stadium.capacity}
                  </span>
                </div>

                {/* Select button */}
                <button
                  onClick={() => handleSelect(stadium)}
                  className={`flex w-full items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-bold transition ${
                    isSelected
                      ? "bg-[#C6F36B] text-[#090B10]"
                      : "bg-white/10 text-white hover:bg-[#C6F36B] hover:text-[#090B10]"
                  }`}
                >
                  {isSelected ? (
                    <>
                      <Check size={17} />
                      Stadium Selected
                    </>
                  ) : (
                    <>
                      Select Stadium
                      <ArrowRight size={17} />
                    </>
                  )}
                </button>

              </div>
            </article>
          );
        })}

      </div>
    </section>
  );
}

export default StadiumShowcase;
