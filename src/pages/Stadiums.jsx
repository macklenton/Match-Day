
import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { MapPin, CalendarDays, Clock } from "lucide-react";

import StadiumShowcase, {
  stadiums,
} from "../assets/components/stadiums/StadiumShowcase";

import SeatSelection from "./SeatSelection";

function Stadiums() {
  const location = useLocation();
  const seatSelectionRef = useRef(null);

  // Match information passed from UpcomingMatches
  const match = location.state?.match || null;

  // Stadium assigned to this particular match
  const stadiumId = location.state?.stadiumId ?? match?.stadiumId ?? null;

  // Find the matching stadium
  const matchStadium =
    stadiums.find((stadium) => stadium.id === stadiumId) || null;

  // Manual selection for customers browsing stadiums
  const [selectedStadium, setSelectedStadium] = useState(null);

  // Determine which stadium should be displayed
  const activeStadium = match ? matchStadium : selectedStadium;

  // Automatically scroll to seat selection when booking a match
  useEffect(() => {
    if (!match || !matchStadium) return;

    const timer = setTimeout(() => {
      seatSelectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 200);

    return () => clearTimeout(timer);
  }, [match?.id, matchStadium?.id]);

  // Manual stadium selection
  const handleSelectStadium = (stadium) => {
    setSelectedStadium(stadium);

    setTimeout(() => {
      seatSelectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 100);
  };

  // Format match date without timezone date-shift issues
  function formatMatchDate(date) {
    if (!date) return "Date TBC";

    return new Date(`${date}T12:00:00`).toLocaleDateString("en-KE", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }

  // =====================================
  // MATCH BOOKING MODE
  // =====================================
  if (match) {
    return (
      <main className="min-h-screen bg-[#090B10] px-4 py-12 text-white md:px-10 lg:px-16">
        <div className="mx-auto max-w-7xl">

          {/* Selected match information */}
          <div className="mb-8 rounded-2xl border border-[#303846] bg-[#181E29] p-6">
            <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-[#C6F36B]">
              Complete Your Booking
            </p>

            <h1 className="text-2xl font-bold md:text-3xl">
              {match.homeTeam}{" "}
              <span className="text-[#C6F36B]">vs</span>{" "}
              {match.awayTeam}
            </h1>

            <div className="mt-5 grid gap-4 sm:grid-cols-3">

              {/* Match date */}
              <div className="flex items-center gap-3">
                <CalendarDays className="text-[#C6F36B]" size={20} />
                <div>
                  <p className="text-xs text-gray-500">Match date</p>
                  <p className="text-sm font-medium">
                    {formatMatchDate(match.date)}
                  </p>
                </div>
              </div>

              {/* Kickoff time */}
              <div className="flex items-center gap-3">
                <Clock className="text-[#C6F36B]" size={20} />
                <div>
                  <p className="text-xs text-gray-500">Kickoff</p>
                  <p className="text-sm font-medium">
                    {match.time && match.time !== "TBD"
                      ? match.time
                      : "Time TBC"}
                  </p>
                </div>
              </div>

              {/* Assigned stadium */}
              <div className="flex items-center gap-3">
                <MapPin className="text-[#C6F36B]" size={20} />
                <div>
                  <p className="text-xs text-gray-500">Stadium</p>
                  <p className="text-sm font-medium">
                    {matchStadium?.name || "Venue not confirmed"}
                  </p>
                </div>
              </div>

            </div>
          </div>

          {/* Seat selection */}
          <div ref={seatSelectionRef} className="scroll-mt-24">
            {matchStadium ? (
              <SeatSelection
                key={`${match.id}-${matchStadium.id}`}
                selectedStadium={matchStadium}
                selectedMatch={match}
              />
            ) : (
              <div className="rounded-2xl border border-yellow-500/30 bg-[#181E29] p-8 text-center">
                <h2 className="text-xl font-bold text-white">
                  Stadium not yet confirmed
                </h2>

                <p className="mt-2 text-sm text-gray-400">
                  Seat selection is unavailable until the venue for this
                  match has been confirmed.
                </p>
              </div>
            )}
          </div>

        </div>
      </main>
    );
  }

  // =====================================
  // NORMAL STADIUM BROWSING MODE
  // =====================================
  return (
    <main className="min-h-screen bg-[#090B10]">

      <StadiumShowcase
        selectedStadium={selectedStadium}
        onSelectStadium={handleSelectStadium}
      />

      <div ref={seatSelectionRef} className="scroll-mt-24">
        <SeatSelection
          key={selectedStadium?.id || "no-stadium"}
          selectedStadium={selectedStadium}
          selectedMatch={null}
        />
      </div>

    </main>
  );
}

export default Stadiums;
