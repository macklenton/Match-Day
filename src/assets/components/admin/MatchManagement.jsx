
import { useCallback, useEffect, useState } from "react";
import {
  CalendarDays,
  Plus,
  Search,
  RefreshCw,
  CheckCircle2,
} from "lucide-react";

import { auth } from "../../firebase/firebase";
import { getMatches, getStadiums } from "../../firebase/matchService";

import MatchList from "./MatchList";
import MatchForm from "./MatchForm";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

export default function MatchManagement() {
  const [matches, setMatches] = useState([]);
  const [stadiums, setStadiums] = useState([]);

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editingMatch, setEditingMatch] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formNotice, setFormNotice] = useState("");
  const [noticeType, setNoticeType] = useState("success");

  // --------------------------------------------------
  // LOAD FIXTURES AND STADIUMS
  // --------------------------------------------------

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError("");

      const [matchData, stadiumData] = await Promise.all([
        getMatches(),
        getStadiums(),
      ]);

      setMatches(matchData);
      setStadiums(stadiumData);

      return true;
    } catch (error) {
      console.error("Failed to load match management data:", error);

      setLoadError("Unable to load fixtures. Please try again.");

      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // --------------------------------------------------
  // OPEN NEW MATCH FORM
  // --------------------------------------------------

  const handleAddMatch = () => {
    setEditingMatch(null);
    setFormNotice("");
    setFormOpen(true);
  };

  // --------------------------------------------------
  // OPEN EXISTING MATCH FOR EDITING
  // --------------------------------------------------

  const handleEditMatch = (match) => {
    setEditingMatch(match);
    setFormNotice("");
    setFormOpen(true);
  };

  // --------------------------------------------------
  // CLOSE FORM
  // --------------------------------------------------

  const handleCloseForm = () => {
    if (saving) return;

    setFormOpen(false);
    setEditingMatch(null);
    setFormNotice("");
  };

  // --------------------------------------------------
  // CREATE OR UPDATE MATCH
  // --------------------------------------------------

  const handleSubmit = async (matchData) => {
    if (saving) return;

    try {
      setSaving(true);
      setFormNotice("");
      setLoadError("");

      // Check authentication.
      const currentUser = auth.currentUser;

      if (!currentUser) {
        throw new Error("Please log in before saving a match.");
      }

      // Get Firebase authentication token.
      const token = await currentUser.getIdToken();

      // Determine whether this is a new match or an update.
      const isEditing = Boolean(editingMatch?.id);

      const endpoint = isEditing
        ? `${API_BASE_URL}/api/admin/matches/${encodeURIComponent(
            editingMatch.id
          )}`
        : `${API_BASE_URL}/api/admin/matches`;

      const response = await fetch(endpoint, {
        method: isEditing ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(matchData),
      });

      // Read response safely.
      const responseText = await response.text();

      let result;

      try {
        result = responseText ? JSON.parse(responseText) : {};
      } catch {
        throw new Error(
          `The server returned an invalid response (HTTP ${response.status}). Check that the backend route exists and that the server is running.`
        );
      }

      // Check server response.
      if (!response.ok || !result.success) {
        throw new Error(
          result.message ||
            `Unable to ${isEditing ? "update" : "create"} match. HTTP ${response.status}.`
        );
      }

      // Reload Firestore data after successful saving.
      const reloaded = await loadData();

      if (!reloaded) {
        setNoticeType("error");
        setFormNotice(
          "The match was saved, but the fixture list could not be refreshed. Click Refresh to try again."
        );
        setFormOpen(false);
        setEditingMatch(null);
        return;
      }

      // Show success message.
      setNoticeType("success");

      setFormNotice(
        isEditing
          ? "Match updated successfully!"
          : "Match created successfully!"
      );

      // Close the form.
      setFormOpen(false);
      setEditingMatch(null);

    } catch (error) {
      console.error("Match saving error:", error);

      setNoticeType("error");

      setFormNotice(
        error.message || "Something went wrong while saving the match."
      );
    } finally {
      setSaving(false);
    }
  };

  // --------------------------------------------------
  // INTERFACE
  // --------------------------------------------------

  return (
    <section className="bg-[#11151D] border border-[#262E3D] rounded-2xl p-5 md:p-6 mb-9">

      {/* HEADER */}

      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5 mb-7">
        <div>
          <div className="flex items-center gap-2 text-[#C6F36B] mb-2">
            <CalendarDays size={19} />

            <span className="text-xs font-bold uppercase tracking-wider">
              Fixture Administration
            </span>
          </div>

          <h2 className="text-xl md:text-2xl font-bold text-white">
            Match Management
          </h2>

          <p className="text-sm text-gray-400 mt-2">
            Create, update and manage MATCHDAY fixtures.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={loadData}
            disabled={loading || saving}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-[#303846] text-gray-300 hover:text-white hover:border-[#C6F36B] transition disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            type="button"
            onClick={handleAddMatch}
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#C6F36B] text-[#090B10] font-bold hover:bg-[#d4ff7c] transition disabled:opacity-50"
          >
            <Plus size={18} />
            Add Match
          </button>
        </div>
      </div>

      {/* SEARCH */}

      <div className="relative mb-6">
        <Search
          size={18}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
        />

        <input
          type="text"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search matches or teams..."
          className="w-full bg-[#090B10] border border-[#262E3D] rounded-xl py-3 pl-11 pr-4 text-white outline-none focus:border-[#C6F36B]"
        />
      </div>

      {/* LOAD ERROR */}

      {loadError && (
        <div className="mb-5 p-4 rounded-xl border border-red-500/20 bg-red-500/10 text-sm text-red-400">
          {loadError}
        </div>
      )}

      {/* SAVE NOTICE */}

      {formNotice && (
        <div
          className={`mb-5 flex items-center gap-3 p-4 rounded-xl border text-sm ${
            noticeType === "success"
              ? "border-green-500/20 bg-green-500/10 text-green-300"
              : "border-red-500/20 bg-red-500/10 text-red-300"
          }`}
        >
          {noticeType === "success" && (
            <CheckCircle2 size={19} className="shrink-0" />
          )}

          <span>{formNotice}</span>
        </div>
      )}

      {/* MATCH LIST */}

      <MatchList
        matches={matches}
        stadiums={stadiums}
        loading={loading}
        search={search}
        onEdit={handleEditMatch}
      />

      {/* MATCH FORM */}

      <MatchForm
        open={formOpen}
        editingMatch={editingMatch}
        stadiums={stadiums}
        saving={saving}
        onClose={handleCloseForm}
        onSubmit={handleSubmit}
      />

    </section>
  );
}
