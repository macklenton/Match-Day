
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { auth } from "../assets/firebase/firebase";
import { getStadiums } from "../assets/firebase/matchService";

import {
  MapPin,
  Ticket,
  Check,
  Armchair,
  CalendarDays,
  Clock,
  RefreshCw,
} from "lucide-react";

import API_BASE_URL from "../config/api";

function SeatSelection({ selectedStadium, selectedMatch }) {
  const navigate = useNavigate();

  const [stadiumConfig, setStadiumConfig] = useState(null);
  const [selectedStand, setSelectedStand] = useState("");
  const [selectedSeats, setSelectedSeats] = useState([]);

  const [seatAvailability, setSeatAvailability] = useState(null);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [availabilityError, setAvailabilityError] = useState("");

  const [loading, setLoading] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [error, setError] = useState("");

  const stadiumName = selectedStadium?.name || "No stadium selected";
  const matchStands = selectedMatch?.stands;
  const matchSeatLayout = selectedMatch?.seatLayout;

  // --------------------------------------------------
  // LOAD STADIUM CONFIGURATION
  // --------------------------------------------------

  useEffect(() => {
    if (!selectedStadium?.id) {
      setStadiumConfig(null);
      return;
    }

    let active = true;

    const loadStadium = async () => {
      setLoading(true);
      setError("");
      setStadiumConfig(null);
      setSelectedSeats([]);
      setSeatAvailability(null);

      try {
        const stadiums = await getStadiums();

        const firestoreStadium = stadiums.find(
          (stadium) => stadium.id === selectedStadium.id,
        );

        if (!firestoreStadium) {
          throw new Error(
            `Stadium "${selectedStadium.id}" was not found in Firestore.`,
          );
        }

        const effectiveStands =
          matchStands?.length > 0
            ? matchStands
            : firestoreStadium.stands;

        const effectiveLayout =
          matchSeatLayout?.rows?.length &&
          Number(matchSeatLayout.seatsPerRow) > 0
            ? matchSeatLayout
            : firestoreStadium.seatLayout;

        if (!effectiveStands?.length) {
          throw new Error("No seating stands have been configured.");
        }

        if (
          !effectiveLayout?.rows?.length ||
          !Number.isInteger(Number(effectiveLayout.seatsPerRow)) ||
          Number(effectiveLayout.seatsPerRow) <= 0
        ) {
          throw new Error("The seating layout is incomplete.");
        }

        const validStands = effectiveStands.filter((stand) => {
          const price = Number(stand.priceKES ?? stand.price);

          return (
            stand.id &&
            Number.isSafeInteger(price) &&
            price > 0
          );
        });

        if (!validStands.length) {
          throw new Error(
            "No valid ticket stands are configured. Check the stand prices.",
          );
        }

        const configuration = {
          ...firestoreStadium,
          stands: validStands,
          seatLayout: {
            rows: effectiveLayout.rows,
            seatsPerRow: Number(effectiveLayout.seatsPerRow),
          },
        };

        if (active) {
          setStadiumConfig(configuration);
          setSelectedStand(validStands[0].id);
        }
      } catch (err) {
        console.error("Stadium configuration error:", err);

        if (active) {
          setError(
            err.message || "Unable to load stadium information.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadStadium();

    return () => {
      active = false;
    };
  }, [
    selectedStadium?.id,
    selectedMatch?.id,
    matchStands,
    matchSeatLayout,
  ]);

  // --------------------------------------------------
  // LOAD REAL SEAT AVAILABILITY FROM BACKEND
  // --------------------------------------------------

  const refreshSeatAvailability = useCallback(async () => {
    if (!selectedMatch?.id) {
      setSeatAvailability(null);
      setAvailabilityError("");
      return;
    }

    setAvailabilityLoading(true);
    setAvailabilityError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/seat-availability?matchId=${encodeURIComponent(
          selectedMatch.id,
        )}`,
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to retrieve seat availability.",
        );
      }

      if (
        !result.seats ||
        typeof result.seats !== "object" ||
        Array.isArray(result.seats)
      ) {
        throw new Error("The server returned invalid seat availability data.");
      }

      setSeatAvailability(result.seats);
    } catch (err) {
      console.error("Seat availability error:", err);

      setSeatAvailability(null);
      setAvailabilityError(
        err.message || "Unable to check seat availability.",
      );
    } finally {
      setAvailabilityLoading(false);
    }
  }, [selectedMatch?.id]);

  useEffect(() => {
    if (!selectedMatch?.id || !stadiumConfig) return;

    refreshSeatAvailability();

    const interval = setInterval(() => {
      refreshSeatAvailability();
    }, 10000);

    return () => clearInterval(interval);
  }, [selectedMatch?.id, stadiumConfig, refreshSeatAvailability]);

  // --------------------------------------------------
  // SEATING CONFIGURATION
  // --------------------------------------------------

  const stands = stadiumConfig?.stands || [];
  const rows = stadiumConfig?.seatLayout?.rows || [];
  const seatsPerRow = stadiumConfig?.seatLayout?.seatsPerRow || 0;

  const currentStand = stands.find(
    (stand) => stand.id === selectedStand,
  );

  const getStandPrice = (stand) =>
    Number(stand?.priceKES ?? stand?.price ?? 0);

  const getStandCapacity = (stand) => {
    const maximumCapacity = rows.length * seatsPerRow;
    const configuredCapacity = Number(stand?.capacity);

    if (!Number.isFinite(configuredCapacity)) {
      return maximumCapacity;
    }

    return Math.max(
      0,
      Math.min(Math.floor(configuredCapacity), maximumCapacity),
    );
  };

  const isSeatWithinCapacity = (stand, rowIndex, seatIndex) => {
    const position = rowIndex * seatsPerRow + seatIndex;

    return position < getStandCapacity(stand);
  };

  // --------------------------------------------------
  // SEAT STATUS
  // --------------------------------------------------

  const getSeatStatus = (seatId) => {
    if (!seatAvailability) return "checking";

    const status = seatAvailability[seatId];

    if (!status) return "available";

    if (status === "sold") return "sold";

    if (
      status === "held" ||
      status === "payment_initiating" ||
      status === "payment_pending"
    ) {
      return "reserved";
    }

    return "available";
  };

  // --------------------------------------------------
  // FORMATTING
  // --------------------------------------------------

  const formatPrice = (amount) =>
    `KES ${Number(amount || 0).toLocaleString("en-KE")}`;

  const formatMatchDate = (date) => {
    if (!date) return "Date TBC";

    const parsedDate = new Date(`${date}T12:00:00`);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Date TBC";
    }

    return parsedDate.toLocaleDateString("en-KE", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "Africa/Nairobi",
    });
  };

  // --------------------------------------------------
  // SELECT OR DESELECT A SEAT
  // --------------------------------------------------

  const handleSeatClick = (seatNumber, stand = currentStand) => {
    if (bookingLoading || !stand) return;

    const seatId = `${stand.id}-${seatNumber}`;
    const isAlreadySelected = selectedSeats.includes(seatId);

    if (isAlreadySelected) {
      setSelectedSeats((previous) =>
        previous.filter((seat) => seat !== seatId),
      );
      setError("");
      return;
    }

    const status = getSeatStatus(seatId);

    if (status !== "available") return;

    if (selectedSeats.length >= 10) {
      setError("You can select a maximum of 10 seats per booking.");
      return;
    }

    setSelectedSeats((previous) => [...previous, seatId]);
    setError("");
  };

  const selectedSeatsForStand = selectedSeats.filter((seat) =>
    seat.startsWith(`${selectedStand}-`),
  );

  // --------------------------------------------------
  // GET STAND AND SEAT DETAILS
  // --------------------------------------------------

  const getStandFromSeatId = (seatId) => {
    const separatorIndex = seatId.indexOf("-");

    if (separatorIndex === -1) return null;

    const standId = seatId.slice(0, separatorIndex);

    return stands.find((stand) => stand.id === standId) || null;
  };

  const getSeatNumberFromId = (seatId) => {
    const separatorIndex = seatId.indexOf("-");

    return separatorIndex === -1
      ? ""
      : seatId.slice(separatorIndex + 1);
  };

  const totalPrice = selectedSeats.reduce((total, seatId) => {
    return total + getStandPrice(getStandFromSeatId(seatId));
  }, 0);

  const selectedSeatDetails = selectedSeats.map((seatId) => {
    const stand = getStandFromSeatId(seatId);

    return {
      standId: stand?.id,
      standName: stand?.name || "Unknown Stand",
      category: stand?.category || "Standard",
      seatNumber: getSeatNumberFromId(seatId),
      price: getStandPrice(stand),
    };
  });

  // --------------------------------------------------
  // CREATE BOOKING AND CONTINUE TO CHECKOUT
  // --------------------------------------------------

  const handleContinueToCheckout = async () => {
    if (bookingLoading) return;

    if (
      !selectedMatch?.id ||
      !selectedStadium?.id ||
      !stadiumConfig?.id ||
      selectedSeats.length === 0
    ) {
      setError("Please select a match, stadium and at least one seat.");
      return;
    }

    if (selectedSeats.length > 10) {
      setError("You can select a maximum of 10 seats per booking.");
      return;
    }

    if (seatAvailability === null) {
      setError(
        "Seat availability has not been confirmed. Refresh and try again.",
      );
      return;
    }

    const unavailableSeats = selectedSeats.filter(
      (seatId) => getSeatStatus(seatId) !== "available",
    );

    if (unavailableSeats.length > 0) {
      setError(
        `These seats are no longer available: ${unavailableSeats.join(", ")}. Please refresh your selection.`,
      );

      await refreshSeatAvailability();
      return;
    }

    if (selectedSeats.some((seatId) => !getStandFromSeatId(seatId))) {
      setError("One or more selected seats are invalid. Please select again.");
      return;
    }

    const checkoutData = {
      match: selectedMatch,
      stadium: {
        ...selectedStadium,
        ...stadiumConfig,
      },
      matchId: selectedMatch.id,
      stadiumId: stadiumConfig.id,
      seats: selectedSeatDetails,
      seatIds: selectedSeats,
      totalPrice,
    };

    if (!auth.currentUser) {
      navigate("/login", {
        state: {
          from: "/checkout",
          checkoutData,
        },
      });

      return;
    }

    setBookingLoading(true);
    setError("");

    try {
      const token = await auth.currentUser.getIdToken();

      const response = await fetch(
        `${API_BASE_URL}/api/bookings/create`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            matchId: selectedMatch.id,
            stadiumId: stadiumConfig.id,
            seatIds: selectedSeats,
          }),
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        if (response.status === 409) {
          await refreshSeatAvailability();
        }

        throw new Error(
          result.message || "Booking creation failed.",
        );
      }

      if (!result.bookingId || !result.paymentId) {
        throw new Error(
          "The server did not return the booking and payment IDs.",
        );
      }

      const serverAmount = Number(result.totalAmount);

      if (!Number.isSafeInteger(serverAmount) || serverAmount <= 0) {
        throw new Error("The server returned an invalid booking amount.");
      }

      navigate(
        `/checkout?bookingId=${encodeURIComponent(result.bookingId)}`,
        {
          state: {
            ...checkoutData,
            bookingId: result.bookingId,
            paymentId: result.paymentId,
            amount: serverAmount,
          },
        },
      );
    } catch (err) {
      console.error("Booking creation error:", err);

      setError(
        err.message || "Unable to create your booking. Please try again.",
      );
    } finally {
      setBookingLoading(false);
    }
  };

  // --------------------------------------------------
  // NO STADIUM SELECTED
  // --------------------------------------------------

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
            Select Nyayo, Kasarani or Talanta from the stadium showcase above.
            Your selected stadium's seating section will appear here.
          </p>

          <p className="mt-6 text-xs font-semibold uppercase tracking-widest text-[#C6F36B]">
            Your seats. Your matchday.
          </p>
        </div>
      </section>
    );
  }

  // --------------------------------------------------
  // LOADING STATE
  // --------------------------------------------------

  if (loading) {
    return (
      <section className="bg-[#090B10] px-5 py-20 text-center text-white">
        <div className="mx-auto max-w-3xl rounded-2xl border border-white/10 bg-[#11151D] p-12">
          <Armchair
            size={32}
            className="mx-auto mb-4 animate-pulse text-[#C6F36B]"
          />

          <h2 className="text-xl font-bold">
            Loading Stadium Seating
          </h2>

          <p className="mt-3 text-sm text-gray-400">
            Retrieving the seating configuration for {stadiumName}.
          </p>
        </div>
      </section>
    );
  }

  if (error && !stadiumConfig) {
    return (
      <section className="bg-[#090B10] px-5 py-20 text-center text-white">
        <div className="mx-auto max-w-3xl rounded-2xl border border-red-500/20 bg-[#11151D] p-12">
          <Armchair size={32} className="mx-auto mb-4 text-red-400" />

          <h2 className="text-xl font-bold">
            Unable to Load Stadium
          </h2>

          <p className="mt-3 text-sm text-gray-400">{error}</p>
        </div>
      </section>
    );
  }

  if (!stadiumConfig || stands.length === 0) {
    return null;
  }

  // --------------------------------------------------
  // RENDER STAND BUTTON
  // --------------------------------------------------

  const renderStandButton = (standId) => {
    const stand = stands.find((item) => item.id === standId);

    if (!stand) return null;

    const isSelected = selectedStand === stand.id;

    return (
      <button
        key={stand.id}
        type="button"
        onClick={() => setSelectedStand(stand.id)}
        aria-pressed={isSelected}
        disabled={bookingLoading}
        className={`flex flex-col items-center justify-center rounded-lg border px-3 py-4 text-center transition ${
          isSelected
            ? "border-[#C6F36B] bg-[#C6F36B] text-[#090B10]"
            : "border-white/10 bg-[#181E29] text-white hover:border-[#C6F36B]"
        }`}
      >
        <span className="text-xs font-bold sm:text-sm">
          {stand.name}
        </span>

        <span className="mt-2 text-[10px]">
          {stand.category}
        </span>

        <span className="mt-2 text-[10px]">
          {formatPrice(getStandPrice(stand))}
        </span>
      </button>
    );
  };

  // --------------------------------------------------
  // MAIN INTERFACE
  // --------------------------------------------------

  return (
    <section
      id="seat-selection"
      className="min-h-screen bg-[#090B10] px-4 py-12 text-white sm:px-8 lg:px-16"
    >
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

        <div className="mt-5 inline-flex flex-wrap items-center gap-2 rounded-lg border border-[#C6F36B]/20 bg-[#C6F36B]/10 px-4 py-3 text-sm">
          <Check size={16} className="text-[#C6F36B]" />
          <span className="text-gray-300">Selected stadium:</span>
          <span className="font-bold text-[#C6F36B]">
            {stadiumName}
          </span>
        </div>

        {selectedMatch && (
          <div className="mt-6 rounded-2xl border border-[#303846] bg-[#181E29] p-5 sm:p-6">
            <p className="mb-3 text-xs font-bold uppercase tracking-widest text-[#C6F36B]">
              Your Selected Fixture
            </p>

            <h3 className="text-xl font-black sm:text-2xl">
              {selectedMatch.homeTeam}
              <span className="mx-2 text-[#C6F36B]">VS</span>
              {selectedMatch.awayTeam}
            </h3>

            <div className="mt-5 flex flex-wrap gap-5">
              <div className="flex items-center gap-2 text-sm text-gray-400">
                <CalendarDays size={17} className="text-[#C6F36B]" />
                {formatMatchDate(selectedMatch.date)}
              </div>

              <div className="flex items-center gap-2 text-sm text-gray-400">
                <Clock size={17} className="text-[#C6F36B]" />
                {selectedMatch.time && selectedMatch.time !== "TBD"
                  ? selectedMatch.time
                  : "Time TBC"}
              </div>

              <div className="text-sm text-gray-400">
                Matchday {selectedMatch.matchday || "TBC"}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[1fr_320px]">
        {/* SEATING AREA */}

        <div className="min-w-0 rounded-2xl border border-white/10 bg-[#11151D] p-4 sm:p-7">
          <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
            <h3 className="text-xl font-bold">
              Stadium Seating Map
            </h3>

            <button
              type="button"
              onClick={refreshSeatAvailability}
              disabled={availabilityLoading || !selectedMatch?.id}
              className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-gray-300 transition hover:border-[#C6F36B]/50 hover:text-[#C6F36B] disabled:opacity-50"
            >
              <RefreshCw
                size={14}
                className={availabilityLoading ? "animate-spin" : ""}
              />
              Refresh seats
            </button>
          </div>

          {availabilityError && (
            <div className="mb-5 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
              <p className="font-bold">
                Seat availability could not be confirmed.
              </p>
              <p className="mt-1 text-xs leading-5">
                {availabilityError}
              </p>
              <p className="mt-2 text-xs text-gray-400">
                Booking is disabled until the server confirms availability.
              </p>
            </div>
          )}

          {!selectedMatch?.id && (
            <div className="mb-5 rounded-lg border border-amber-500/20 bg-amber-500/10 p-4 text-sm text-amber-300">
              Select a match before checking seat availability.
            </div>
          )}

          <div className="rounded-xl border border-white/10 bg-[#090B10] p-3 sm:p-6">
            <div className="mb-5 text-center">
              {renderStandButton("north")}
            </div>

            <div className="grid grid-cols-[auto_1fr_auto] items-center gap-2 sm:gap-5">
              {renderStandButton("west")}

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

              {renderStandButton("east")}
            </div>

            <div className="mt-5 text-center">
              {renderStandButton("south")}
            </div>
          </div>

          {/* SEAT GRID */}

          <div className="mt-8">
            {currentStand ? (
              <>
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold">
                      {currentStand.name}
                    </h3>

                    <p className="mt-1 text-sm text-gray-400">
                      {currentStand.category} seating ·{" "}
                      {formatPrice(getStandPrice(currentStand))} per seat
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      Capacity: {getStandCapacity(currentStand)} seats
                    </p>
                  </div>

                  <span className="rounded-lg bg-[#C6F36B]/10 px-3 py-2 text-sm font-bold text-[#C6F36B]">
                    {selectedSeatsForStand.length} selected
                  </span>
                </div>

                <div className="overflow-x-auto rounded-xl bg-[#090B10] p-4">
                  <div className="mx-auto min-w-[340px] max-w-lg">
                    {rows.map((row, rowIndex) => (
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
                            const seatId = `${selectedStand}-${seatNumber}`;

                            const isSelected =
                              selectedSeats.includes(seatId);

                            const withinCapacity =
                              isSeatWithinCapacity(
                                currentStand,
                                rowIndex,
                                index,
                              );

                            const status = getSeatStatus(seatId);

                            const disabled =
                              bookingLoading ||
                              !withinCapacity ||
                              status !== "available";

                            let seatClass =
                              "bg-[#C6F36B] text-[#090B10] hover:scale-110 hover:bg-white";

                            if (!withinCapacity) {
                              seatClass =
                                "cursor-not-allowed bg-gray-700 text-gray-500 opacity-30";
                            } else if (status === "checking") {
                              seatClass =
                                "cursor-wait bg-gray-600 text-gray-300 opacity-60";
                            } else if (status === "sold") {
                              seatClass =
                                "cursor-not-allowed bg-red-600 text-white";
                            } else if (status === "reserved") {
                              seatClass =
                                "cursor-not-allowed bg-amber-500 text-[#090B10]";
                            } else if (isSelected) {
                              seatClass =
                                "bg-[#60A5FA] text-white ring-2 ring-white";
                            }

                            const statusLabel = !withinCapacity
                              ? "Outside configured capacity"
                              : status === "sold"
                                ? "Sold"
                                : status === "reserved"
                                  ? "Temporarily reserved"
                                  : status === "checking"
                                    ? "Checking availability"
                                    : isSelected
                                      ? "Selected"
                                      : "Available";

                            return (
                              <button
                                key={seatNumber}
                                type="button"
                                onClick={() =>
                                  handleSeatClick(
                                    seatNumber,
                                    currentStand,
                                  )
                                }
                                disabled={disabled}
                                title={`Seat ${seatNumber} - ${statusLabel}`}
                                aria-label={`Seat ${seatNumber}, ${statusLabel}`}
                                aria-pressed={isSelected}
                                className={`h-7 w-7 rounded-t-lg rounded-b-sm text-[9px] font-bold transition sm:h-8 sm:w-8 sm:text-[10px] ${seatClass}`}
                              >
                                {index + 1}
                              </button>
                            );
                          },
                        )}
                      </div>
                    ))}

                    <p className="mt-5 text-center text-xs text-gray-500">
                      FRONT ROW · FACING THE PITCH
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <p className="rounded-lg bg-[#090B10] p-5 text-sm text-gray-400">
                Select a stand to view its seats.
              </p>
            )}
          </div>

          {/* SEAT LEGEND */}

          <div className="mt-7 flex flex-wrap gap-x-6 gap-y-3 border-t border-white/10 pt-6">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-sm bg-[#C6F36B]" />
              <span className="text-xs text-gray-400">Available</span>
            </div>

            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-sm bg-[#60A5FA]" />
              <span className="text-xs text-gray-400">Selected</span>
            </div>

            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-sm bg-red-600" />
              <span className="text-xs text-gray-400">Sold</span>
            </div>

            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-sm bg-amber-500" />
              <span className="text-xs text-gray-400">Temporarily reserved</span>
            </div>

            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-sm bg-gray-700" />
              <span className="text-xs text-gray-400">Outside capacity</span>
            </div>
          </div>

          <p className="mt-4 text-xs leading-6 text-gray-500">
            Seat availability is refreshed automatically. The server checks
            every seat again when your booking is created.
          </p>
        </div>

        {/* BOOKING SUMMARY */}

        <aside className="h-fit rounded-2xl border border-white/10 bg-[#11151D] p-6 lg:sticky lg:top-24">
          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-lg bg-[#C6F36B]/10 p-3 text-[#C6F36B]">
              <Ticket size={22} />
            </div>

            <div>
              <h2 className="font-bold">Booking Summary</h2>
              <p className="text-xs text-gray-400">
                Your selected seats
              </p>
            </div>
          </div>

          <div className="space-y-4 border-b border-white/10 pb-5">
            {selectedMatch && (
              <div>
                <p className="text-xs text-gray-500">MATCH</p>

                <p className="mt-1 text-sm font-bold text-white">
                  {selectedMatch.homeTeam} vs {selectedMatch.awayTeam}
                </p>

                <p className="mt-1 text-xs text-gray-400">
                  {formatMatchDate(selectedMatch.date)}
                </p>
              </div>
            )}

            <div className="flex justify-between gap-3 text-sm">
              <span className="text-gray-400">Stadium</span>
              <span className="text-right font-semibold">
                {stadiumName}
              </span>
            </div>

            <div className="flex justify-between text-sm">
              <span className="text-gray-400">Selected seats</span>
              <span className="font-semibold">
                {selectedSeats.length}
              </span>
            </div>
          </div>

          <div className="py-5">
            <p className="mb-3 text-xs font-bold uppercase tracking-wider text-gray-500">
              Seat Details
            </p>

            {selectedSeats.length === 0 ? (
              <div className="rounded-lg bg-[#090B10] p-4 text-sm text-gray-500">
                <Armchair size={20} className="mb-2" />
                No seats selected yet. Choose an available seat from the map.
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

          <div className="border-t border-white/10 pt-5">
            <div className="mb-5 flex items-center justify-between">
              <span className="text-sm text-gray-400">
                Total Amount
              </span>

              <span className="text-xl font-black text-[#C6F36B]">
                {formatPrice(totalPrice)}
              </span>
            </div>

            {error && (
              <div className="mb-4 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={handleContinueToCheckout}
              disabled={
                bookingLoading ||
                availabilityLoading ||
                seatAvailability === null ||
                selectedSeats.length === 0 ||
                selectedSeats.length > 10 ||
                !selectedMatch?.id ||
                !selectedStadium ||
                !stadiumConfig
              }
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#C6F36B] px-5 py-4 text-sm font-black text-[#090B10] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Check size={18} />

              {bookingLoading
                ? "Creating Your Booking..."
                : availabilityLoading
                  ? "Checking Seat Availability..."
                  : selectedSeats.length > 0
                    ? "Continue to Checkout"
                    : "Select Your Seats"}
            </button>

            {!selectedMatch && (
              <p className="mt-3 text-center text-xs text-gray-500">
                Select a match from Explore Matches before booking.
              </p>
            )}

            {selectedSeats.length > 10 && (
              <p className="mt-3 text-center text-xs text-red-400">
                A maximum of 10 seats is allowed per booking.
              </p>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}

export default SeatSelection;
