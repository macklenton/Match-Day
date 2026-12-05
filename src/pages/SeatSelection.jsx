
import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  MapPin,
  Ticket,
  Check,
  Armchair,
  CalendarDays,
  Clock,
} from "lucide-react";

// Stadium stand information and ticket prices
const stands = [
  {
    id: "west",
    name: "West Stand",
    category: "VIP",
    price: 2500,
  },
  {
    id: "east",
    name: "East Stand",
    category: "Premium",
    price: 1800,
  },
  {
    id: "north",
    name: "North Stand",
    category: "Regular",
    price: 1000,
  },
  {
    id: "south",
    name: "South Stand",
    category: "Economy",
    price: 500,
  },
];

const rows = ["A", "B", "C", "D"];
const seatsPerRow = 10;

// Demo unavailable seats.
// Replace these with match-specific backend availability later.
const bookedSeats = ["A3", "B7", "C2", "D9"];
const reservedSeats = ["A5", "B2", "C6", "D4"];

function SeatSelection({ selectedStadium, selectedMatch }) {
  const navigate = useNavigate();

  const [selectedStand, setSelectedStand] = useState("west");
  const [selectedSeats, setSelectedSeats] = useState([]);

  // Find the currently selected stand
  const currentStand = stands.find(
    (stand) => stand.id === selectedStand
  );

  const stadiumName = selectedStadium?.name || "No stadium selected";

  // Format prices in Kenyan shillings
  const formatPrice = (amount) =>
    `KES ${amount.toLocaleString("en-KE")}`;

  // Format match date
  const formatMatchDate = (date) => {
    if (!date) return "Date TBC";

    return new Date(`${date}T12:00:00`).toLocaleDateString(
      "en-KE",
      {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      }
    );
  };

  // Determine seat availability
  const getSeatStatus = (seatNumber) => {
    if (bookedSeats.includes(seatNumber)) {
      return "booked";
    }

    if (reservedSeats.includes(seatNumber)) {
      return "reserved";
    }

    return "available";
  };

  // Select or deselect a seat
  const handleSeatClick = (seatNumber) => {
    const seatId = `${selectedStand}-${seatNumber}`;
    const status = getSeatStatus(seatNumber);

    if (status !== "available") return;

    setSelectedSeats((previousSeats) =>
      previousSeats.includes(seatId)
        ? previousSeats.filter((seat) => seat !== seatId)
        : [...previousSeats, seatId]
    );
  };

  // Seats selected in the currently displayed stand
  const selectedSeatsForStand = selectedSeats
    .filter((seat) => seat.startsWith(`${selectedStand}-`))
    .map((seat) => seat.replace(`${selectedStand}-`, ""));

  // Calculate total price across all selected stands
  const totalPrice = selectedSeats.reduce((total, seat) => {
    const standId = seat.split("-")[0];

    const stand = stands.find(
      (item) => item.id === standId
    );

    return total + (stand?.price || 0);
  }, 0);

  // Prepare seat information for checkout
  const selectedSeatDetails = selectedSeats.map((seat) => {
    const [standId, seatNumber] = seat.split("-");

    const stand = stands.find(
      (item) => item.id === standId
    );

    return {
      standId,
      standName: stand.name,
      category: stand.category,
      seatNumber,
      price: stand.price,
    };
  });

  // Continue to checkout
  const handleContinueToCheckout = () => {
    if (
      !selectedMatch ||
      !selectedStadium ||
      selectedSeats.length === 0
    ) {
      return;
    }

    navigate("/checkout", {
      state: {
        match: selectedMatch,
        stadium: selectedStadium,
        seats: selectedSeatDetails,
        totalPrice,
      },
    });
  };

  // Show message when no stadium has been selected
  if (!selectedStadium) {
    return (
      <section
        id="seat-selection"
        className="bg-[#090B10] px-5 py-20 text-white sm:px-8 lg:px-16"
      >
        <div className="mx-auto max-w-3xl rounded-2xl border border-white/10 bg-[#11151D] px-6 py-16 text-center">

          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[#C6F36B]/10 text-[#C6F36B]">
            <Armchair size={30} />
          </div>

          <h2 className="text-2xl font-black sm:text-3xl">
            Choose Your Stadium First
          </h2>

          <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-gray-400">
            Select Nyayo, Kasarani or Talanta from the stadium
            showcase above. Your chosen stadium's seating section
            will appear here.
          </p>

          <p className="mt-6 text-xs font-semibold uppercase tracking-widest text-[#C6F36B]">
            Your seats. Your matchday.
          </p>

        </div>
      </section>
    );
  }

  return (
    <section
      id="seat-selection"
      className="min-h-screen bg-[#090B10] px-4 py-12 text-white sm:px-8 lg:px-16"
    >
      {/* Page heading */}
      <div className="mx-auto mb-10 max-w-7xl">

        <p className="mb-3 text-sm font-bold uppercase tracking-[0.2em] text-[#C6F36B]">
          Your Matchday Experience
        </p>

        <h2 className="text-3xl font-black sm:text-4xl">
          Select Your <span className="text-[#C6F36B]">Seats.</span>
        </h2>

        <p className="mt-3 flex items-center gap-2 text-sm text-gray-400">
          <MapPin size={16} className="text-[#C6F36B]" />
          {stadiumName}, Kenya
        </p>

        {/* Selected stadium */}
        <div className="mt-5 inline-flex flex-wrap items-center gap-2 rounded-lg border border-[#C6F36B]/20 bg-[#C6F36B]/10 px-4 py-3 text-sm">
          <Check size={16} className="text-[#C6F36B]" />

          <span className="text-gray-300">
            Selected stadium:
          </span>

          <span className="font-bold text-[#C6F36B]">
            {stadiumName}
          </span>
        </div>

        {/* Selected match */}
        {selectedMatch && (
          <div className="mt-6 rounded-2xl border border-[#303846] bg-[#181E29] p-5 sm:p-6">

            <p className="mb-3 text-xs font-bold uppercase tracking-widest text-[#C6F36B]">
              Your Selected Fixture
            </p>

            <h3 className="text-xl font-black sm:text-2xl">
              {selectedMatch.homeTeam}

              <span className="mx-2 text-[#C6F36B]">
                VS
              </span>

              {selectedMatch.awayTeam}
            </h3>

            <div className="mt-5 flex flex-wrap gap-5">

              <div className="flex items-center gap-2 text-sm text-gray-400">
                <CalendarDays
                  size={17}
                  className="text-[#C6F36B]"
                />

                <span>
                  {formatMatchDate(selectedMatch.date)}
                </span>
              </div>

              <div className="flex items-center gap-2 text-sm text-gray-400">
                <Clock
                  size={17}
                  className="text-[#C6F36B]"
                />

                <span>
                  {selectedMatch.time &&
                  selectedMatch.time !== "TBD"
                    ? selectedMatch.time
                    : "Time TBC"}
                </span>
              </div>

              <div className="text-sm text-gray-400">
                Matchday {selectedMatch.matchday}
              </div>

            </div>
          </div>
        )}

      </div>

      <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[1fr_320px]">

        {/* Seat selection area */}
        <div className="min-w-0 rounded-2xl border border-white/10 bg-[#11151D] p-4 sm:p-7">

          <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
            <h3 className="text-xl font-bold">
              Stadium Seating Map
            </h3>

            <span className="rounded-full bg-white/5 px-3 py-2 text-xs text-gray-400">
              Select your preferred seats
            </span>
          </div>

          {/* Stadium layout */}
          <div className="rounded-xl border border-white/10 bg-[#090B10] p-3 sm:p-6">

            {/* North stand */}
            <div className="mb-5 text-center">

              <p className="mb-3 text-xs font-bold uppercase tracking-widest text-gray-400">
                North Stand
              </p>

              <button
                onClick={() => setSelectedStand("north")}
                className={`rounded-lg border px-5 py-2 text-sm font-bold transition ${
                  selectedStand === "north"
                    ? "border-[#C6F36B] bg-[#C6F36B] text-[#090B10]"
                    : "border-white/10 bg-[#181E29] hover:border-[#C6F36B]"
                }`}
              >
                North · Regular
              </button>

            </div>

            {/* West, pitch and East */}
            <div className="grid grid-cols-[auto_1fr_auto] items-center gap-2 sm:gap-5">

              {/* West stand */}
              <button
                onClick={() => setSelectedStand("west")}
                className={`flex min-h-44 flex-col items-center justify-center rounded-lg border px-2 py-4 text-center transition sm:px-4 ${
                  selectedStand === "west"
                    ? "border-[#C6F36B] bg-[#C6F36B] text-[#090B10]"
                    : "border-white/10 bg-[#181E29] hover:border-[#C6F36B]"
                }`}
              >
                <span className="text-xs font-bold sm:text-sm">
                  West
                </span>

                <span className="mt-2 text-[10px] sm:text-xs">
                  VIP
                </span>

                <span className="mt-2 text-[10px]">
                  KES 2,500
                </span>
              </button>

              {/* Football pitch */}
              <div className="relative flex aspect-[1.4/1] items-center justify-center overflow-hidden rounded-lg border-2 border-[#C6F36B]/40 bg-[#174C35]">

                <div className="absolute inset-3 rounded border border-white/40" />

                <div className="absolute left-1/2 top-0 h-full border-l border-white/40" />

                <div className="absolute left-1/2 top-1/2 h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/40 sm:h-24 sm:w-24" />

                <div className="absolute left-0 top-1/2 h-12 w-4 -translate-y-1/2 border-y border-r border-white/40 sm:h-20 sm:w-7" />

                <div className="absolute right-0 top-1/2 h-12 w-4 -translate-y-1/2 border-y border-l border-white/40 sm:h-20 sm:w-7" />

                <span className="z-10 text-[10px] font-black uppercase tracking-widest text-white/80 sm:text-sm">
                  Pitch
                </span>

              </div>

              {/* East stand */}
              <button
                onClick={() => setSelectedStand("east")}
                className={`flex min-h-44 flex-col items-center justify-center rounded-lg border px-2 py-4 text-center transition sm:px-4 ${
                  selectedStand === "east"
                    ? "border-[#C6F36B] bg-[#C6F36B] text-[#090B10]"
                    : "border-white/10 bg-[#181E29] hover:border-[#C6F36B]"
                }`}
              >
                <span className="text-xs font-bold sm:text-sm">
                  East
                </span>

                <span className="mt-2 text-[10px] sm:text-xs">
                  Premium
                </span>

                <span className="mt-2 text-[10px]">
                  KES 1,800
                </span>
              </button>

            </div>

            {/* South stand */}
            <div className="mt-5 text-center">

              <button
                onClick={() => setSelectedStand("south")}
                className={`rounded-lg border px-5 py-2 text-sm font-bold transition ${
                  selectedStand === "south"
                    ? "border-[#C6F36B] bg-[#C6F36B] text-[#090B10]"
                    : "border-white/10 bg-[#181E29] hover:border-[#C6F36B]"
                }`}
              >
                South · Economy
              </button>

            </div>

          </div>

          {/* Selected stand seat grid */}
          <div className="mt-8">

            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

              <div>
                <h3 className="text-lg font-bold">
                  {currentStand.name}
                </h3>

                <p className="mt-1 text-sm text-gray-400">
                  {currentStand.category} seating ·{" "}
                  {formatPrice(currentStand.price)} per seat
                </p>
              </div>

              <span className="rounded-lg bg-[#C6F36B]/10 px-3 py-2 text-sm font-bold text-[#C6F36B]">
                {selectedSeatsForStand.length} selected
              </span>

            </div>

            {/* Seat grid */}
            <div className="overflow-x-auto rounded-xl bg-[#090B10] p-4">

              <div className="mx-auto min-w-[340px] max-w-lg">

                {rows.map((row) => (
                  <div
                    key={row}
                    className="mb-3 flex items-center justify-center gap-2"
                  >

                    <span className="w-5 text-xs font-bold text-gray-500">
                      {row}
                    </span>

                    {Array.from(
                      { length: seatsPerRow },
                      (_, index) => {
                        const seatNumber = `${row}${index + 1}`;
                        const status = getSeatStatus(seatNumber);

                        const seatId = `${selectedStand}-${seatNumber}`;

                        const isSelected =
                          selectedSeats.includes(seatId);

                        return (
                          <button
                            key={seatNumber}
                            type="button"
                            disabled={
                              status !== "available"
                            }
                            onClick={() =>
                              handleSeatClick(seatNumber)
                            }
                            title={`${seatNumber} - ${
                              isSelected ? "Selected" : status
                            }`}
                            aria-label={`Seat ${seatNumber}, ${
                              isSelected ? "selected" : status
                            }`}
                            aria-pressed={isSelected}
                            className={`h-7 w-7 rounded-t-lg rounded-b-sm text-[9px] font-bold transition sm:h-8 sm:w-8 sm:text-[10px] ${
                              isSelected
                                ? "bg-[#60A5FA] text-white ring-2 ring-white"
                                : status === "booked"
                                  ? "cursor-not-allowed bg-red-500/80 text-white/70"
                                  : status === "reserved"
                                    ? "cursor-not-allowed bg-yellow-500 text-black"
                                    : "bg-[#C6F36B] text-[#090B10] hover:scale-110 hover:bg-white"
                            }`}
                          >
                            {index + 1}
                          </button>
                        );
                      }
                    )}

                  </div>
                ))}

                <p className="mt-5 text-center text-xs text-gray-500">
                  FRONT ROW · FACING THE PITCH
                </p>

              </div>
            </div>

          </div>

          {/* Seat legend */}
          <div className="mt-7 flex flex-wrap gap-x-6 gap-y-3 border-t border-white/10 pt-6">

            {[
              ["bg-[#C6F36B]", "Available"],
              ["bg-yellow-500", "Reserved"],
              ["bg-red-500", "Booked"],
              ["bg-[#60A5FA]", "Selected"],
            ].map(([color, label]) => (
              <div
                key={label}
                className="flex items-center gap-2"
              >
                <span className={`h-3 w-3 rounded-sm ${color}`} />

                <span className="text-xs text-gray-400">
                  {label}
                </span>
              </div>
            ))}

          </div>

        </div>

        {/* Booking summary */}
        <aside className="h-fit rounded-2xl border border-white/10 bg-[#11151D] p-6 lg:sticky lg:top-24">

          {/* Summary heading */}
          <div className="mb-6 flex items-center gap-3">

            <div className="rounded-lg bg-[#C6F36B]/10 p-3 text-[#C6F36B]">
              <Ticket size={22} />
            </div>

            <div>
              <h2 className="font-bold">
                Booking Summary
              </h2>

              <p className="text-xs text-gray-400">
                Your selected seats
              </p>
            </div>

          </div>

          {/* Match and stadium information */}
          <div className="space-y-4 border-b border-white/10 pb-5">

            {selectedMatch && (
              <div>
                <p className="text-xs text-gray-500">
                  MATCH
                </p>

                <p className="mt-1 text-sm font-bold text-white">
                  {selectedMatch.homeTeam} vs{" "}
                  {selectedMatch.awayTeam}
                </p>

                <p className="mt-1 text-xs text-gray-400">
                  {formatMatchDate(selectedMatch.date)}
                </p>
              </div>
            )}

            <div className="flex justify-between gap-3 text-sm">
              <span className="text-gray-400">
                Stadium
              </span>

              <span className="text-right font-semibold">
                {stadiumName}
              </span>
            </div>

            <div className="flex justify-between text-sm">
              <span className="text-gray-400">
                Selected seats
              </span>

              <span className="font-semibold">
                {selectedSeats.length}
              </span>
            </div>

          </div>

          {/* Selected seat details */}
          <div className="py-5">

            <p className="mb-3 text-xs font-bold uppercase tracking-wider text-gray-500">
              Seat Details
            </p>

            {selectedSeats.length === 0 ? (
              <div className="rounded-lg bg-[#090B10] p-4 text-sm text-gray-500">

                <Armchair size={20} className="mb-2" />

                No seats selected yet. Choose an available seat
                from the map.

              </div>
            ) : (
              <div className="space-y-3">

                {selectedSeatDetails.map((seat) => (
                  <div
                    key={`${seat.standId}-${seat.seatNumber}`}
                    className="flex items-center justify-between gap-2 text-sm"
                  >

                    <div>
                      <p className="font-semibold">
                        {seat.standName} · {seat.seatNumber}
                      </p>

                      <p className="text-xs text-gray-500">
                        {seat.category}
                      </p>
                    </div>

                    <span className="text-gray-400">
                      {formatPrice(seat.price)}
                    </span>

                  </div>
                ))}

              </div>
            )}

          </div>

          {/* Total and checkout */}
          <div className="border-t border-white/10 pt-5">

            <div className="mb-5 flex items-center justify-between">

              <span className="text-sm text-gray-400">
                Total Amount
              </span>

              <span className="text-xl font-black text-[#C6F36B]">
                {formatPrice(totalPrice)}
              </span>

            </div>

            <button
              type="button"
              onClick={handleContinueToCheckout}
              disabled={
                selectedSeats.length === 0 ||
                !selectedMatch ||
                !selectedStadium
              }
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#C6F36B] px-5 py-4 text-sm font-black text-[#090B10] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
            >

              <Check size={18} />

              {selectedSeats.length > 0
                ? "Continue to Checkout"
                : "Select Your Seats"}

            </button>

            {!selectedMatch && (
              <p className="mt-3 text-center text-xs text-gray-500">
                Select a match from Explore Matches before booking.
              </p>
            )}

          </div>

        </aside>

      </div>
    </section>
  );
}

export default SeatSelection;
