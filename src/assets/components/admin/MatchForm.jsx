
import { useEffect, useState } from "react";
import {
  CalendarDays,
  X,
  Ticket,
  MapPin,
} from "lucide-react";

const initialStands = [
  { id: "west", name: "West Stand", category: "VIP", priceKES: 2500, capacity: 40 },
  { id: "east", name: "East Stand", category: "Premium", priceKES: 1800, capacity: 40 },
  { id: "north", name: "North Stand", category: "Regular", priceKES: 1000, capacity: 40 },
  { id: "south", name: "South Stand", category: "Economy", priceKES: 500, capacity: 40 },
];

const initialForm = {
  matchday: "",
  date: "",
  time: "",
  homeTeam: "",
  awayTeam: "",
  stadiumId: "",
  status: "scheduled",
  homeScore: "",
  awayScore: "",
  stands: initialStands,
};

export default function MatchForm({
  open,
  editingMatch,
  stadiums = [],
  saving = false,
  onClose,
  onSubmit,
}) {
  const [formData, setFormData] = useState(initialForm);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (editingMatch) {
      setFormData({
        matchday: editingMatch.matchday ?? "",
        date: editingMatch.date ?? "",
        time:
          editingMatch.time === "TBD"
            ? ""
            : editingMatch.time ?? "",
        homeTeam: editingMatch.homeTeam ?? "",
        awayTeam: editingMatch.awayTeam ?? "",
        stadiumId: editingMatch.stadiumId ?? "",
        status: editingMatch.status ?? "scheduled",
        homeScore: editingMatch.homeScore ?? "",
        awayScore: editingMatch.awayScore ?? "",
        stands:
          editingMatch.stands?.length
            ? editingMatch.stands.map((stand) => ({ ...stand }))
            : initialStands.map((stand) => ({ ...stand })),
      });
    } else {
      setFormData({
        ...initialForm,
        stands: initialStands.map((stand) => ({ ...stand })),
      });
    }

    setFormError("");
  }, [editingMatch, open]);

  if (!open) return null;

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const updateStand = (index, field, value) => {
    setFormData((previous) => ({
      ...previous,
      stands: previous.stands.map((stand, standIndex) =>
        standIndex === index
          ? {
              ...stand,
              [field]: value,
            }
          : stand
      ),
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setFormError("");

    const matchday = Number(formData.matchday);

    if (!Number.isInteger(matchday) || matchday < 1) {
      setFormError("Enter a valid matchday.");
      return;
    }

    if (!formData.date) {
      setFormError("Select the match date.");
      return;
    }

    if (!formData.homeTeam.trim() || !formData.awayTeam.trim()) {
      setFormError("Enter both participating teams.");
      return;
    }

    if (
      formData.homeTeam.trim().toLowerCase() ===
      formData.awayTeam.trim().toLowerCase()
    ) {
      setFormError("A team cannot play against itself.");
      return;
    }

    if (!formData.stadiumId) {
      setFormError("Select a stadium.");
      return;
    }

    if (!formData.stands.length) {
      setFormError("At least one ticket category is required.");
      return;
    }

    for (const stand of formData.stands) {
      const price = Number(stand.priceKES);
      const capacity = Number(stand.capacity);

      if (
        !stand.name.trim() ||
        !stand.category.trim() ||
        !Number.isSafeInteger(price) ||
        price < 0 ||
        !Number.isSafeInteger(capacity) ||
        capacity < 1
      ) {
        setFormError(
          `Check the name, category, price and capacity for ${stand.name || "a ticket category"}.`
        );
        return;
      }
    }

    let homeScore = null;
    let awayScore = null;

    if (formData.status === "finished") {
      homeScore = Number(formData.homeScore);
      awayScore = Number(formData.awayScore);

      if (
        formData.homeScore === "" ||
        formData.awayScore === "" ||
        !Number.isInteger(homeScore) ||
        !Number.isInteger(awayScore) ||
        homeScore < 0 ||
        awayScore < 0
      ) {
        setFormError("Enter valid scores for both teams.");
        return;
      }
    }

    onSubmit?.({
      matchday,
      date: formData.date,
      time: formData.time || "TBD",
      homeTeam: formData.homeTeam.trim(),
      awayTeam: formData.awayTeam.trim(),
      stadiumId: formData.stadiumId,
      status: formData.status,
      homeScore,
      awayScore,
      stands: formData.stands.map((stand) => ({
        ...stand,
        priceKES: Number(stand.priceKES),
        capacity: Number(stand.capacity),
      })),
      ...(editingMatch && {
        countsForGameweekProgress:
          editingMatch.countsForGameweekProgress,
      }),
    });
  };

  const inputClass =
    "w-full bg-[#090B10] border border-[#303846] rounded-xl px-4 py-3 text-white outline-none focus:border-[#C6F36B] transition";

  const labelClass = "block text-sm text-gray-400 mb-2";

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#11151D] border border-[#262E3D] rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">

        {/* HEADER */}
        <div className="flex items-center justify-between p-5 md:p-6 border-b border-[#262E3D]">
          <div>
            <div className="flex items-center gap-2 text-[#C6F36B] mb-2">
              <CalendarDays size={18} />
              <span className="text-xs uppercase font-bold tracking-wider">
                Fixture Administration
              </span>
            </div>

            <h2 className="text-xl font-bold text-white">
              {editingMatch ? "Edit Match" : "Add New Match"}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="text-gray-400 hover:text-white transition"
          >
            <X size={22} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 md:p-6 space-y-6">

          {formError && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl p-3 text-sm">
              {formError}
            </div>
          )}

          {/* MATCH DETAILS */}
          <section className="space-y-4">
            <h3 className="text-white font-bold">Match Details</h3>

            <div>
              <label className={labelClass}>Matchday</label>
              <input
                type="number"
                name="matchday"
                min="1"
                value={formData.matchday}
                onChange={handleChange}
                placeholder="e.g. 12"
                className={inputClass}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Home Team</label>
                <input
                  type="text"
                  name="homeTeam"
                  value={formData.homeTeam}
                  onChange={handleChange}
                  placeholder="Home team"
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className={labelClass}>Away Team</label>
                <input
                  type="text"
                  name="awayTeam"
                  value={formData.awayTeam}
                  onChange={handleChange}
                  placeholder="Away team"
                  className={inputClass}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Match Date</label>
                <input
                  type="date"
                  name="date"
                  value={formData.date}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className={labelClass}>Kickoff Time</label>
                <input
                  type="time"
                  name="time"
                  value={formData.time}
                  onChange={handleChange}
                  className={inputClass}
                />
                <p className="text-xs text-gray-500 mt-2">
                  Leave empty if not confirmed.
                </p>
              </div>
            </div>

            <div>
              <label className={labelClass}>Stadium</label>
              <select
                name="stadiumId"
                value={formData.stadiumId}
                onChange={handleChange}
                className={inputClass}
                required
              >
                <option value="">Select stadium</option>
                {stadiums.map((stadium) => (
                  <option key={stadium.id} value={stadium.id}>
                    {stadium.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Match Status</label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                className={inputClass}
              >
                <option value="scheduled">Scheduled</option>
                <option value="finished">Finished</option>
              </select>
            </div>

            {formData.status === "finished" && (
              <div>
                <label className={labelClass}>Final Score</label>
                <div className="grid grid-cols-2 gap-4">
                  <input
                    type="number"
                    name="homeScore"
                    min="0"
                    value={formData.homeScore}
                    onChange={handleChange}
                    placeholder="Home score"
                    className={inputClass}
                    required
                  />
                  <input
                    type="number"
                    name="awayScore"
                    min="0"
                    value={formData.awayScore}
                    onChange={handleChange}
                    placeholder="Away score"
                    className={inputClass}
                    required
                  />
                </div>
              </div>
            )}
          </section>

          {/* TICKET AND SEAT CONFIGURATION */}
          <section className="border-t border-[#262E3D] pt-6 space-y-4">
            <div className="flex items-center gap-2 text-[#C6F36B]">
              <Ticket size={19} />
              <h3 className="text-white font-bold">
                Ticket & Seat Configuration
              </h3>
            </div>

            <p className="text-xs text-gray-500">
              Set the ticket price and total seat capacity for each stand.
              Capacity must be validated against existing bookings before
              saving changes.
            </p>

            {formData.stands.map((stand, index) => (
              <div
                key={stand.id || index}
                className="bg-[#090B10] border border-[#303846] rounded-xl p-4 space-y-3"
              >
                <div className="flex items-center gap-2 text-white font-semibold">
                  <MapPin size={16} className="text-[#C6F36B]" />
                  {stand.name}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className={labelClass}>Stand Name</label>
                    <input
                      value={stand.name}
                      onChange={(event) =>
                        updateStand(index, "name", event.target.value)
                      }
                      className={inputClass}
                      required
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Category</label>
                    <input
                      value={stand.category}
                      onChange={(event) =>
                        updateStand(index, "category", event.target.value)
                      }
                      className={inputClass}
                      required
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Price (KES)</label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={stand.priceKES}
                      onChange={(event) =>
                        updateStand(index, "priceKES", event.target.value)
                      }
                      className={inputClass}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className={labelClass}>Seat Capacity</label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={stand.capacity}
                    onChange={(event) =>
                      updateStand(index, "capacity", event.target.value)
                    }
                    className={inputClass}
                    required
                  />
                </div>
              </div>
            ))}
          </section>

          {/* ACTIONS */}
          <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 pt-4 border-t border-[#262E3D]">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-5 py-3 rounded-xl border border-[#303846] text-gray-300 hover:text-white transition disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="px-5 py-3 rounded-xl bg-[#C6F36B] text-[#090B10] font-bold hover:bg-[#d4ff7c] transition disabled:opacity-50"
            >
              {saving
                ? "Saving..."
                : editingMatch
                  ? "Update Match"
                  : "Create Match"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
