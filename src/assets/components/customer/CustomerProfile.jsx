
import { UserRound } from "lucide-react";

// --------------------------------------------------
// CUSTOMER PROFILE
// --------------------------------------------------

export default function CustomerProfile({
  profile,
  displayText,
}) {
  const profileDetails = [
    ["Full name", profile?.name],
    ["Email address", profile?.email],
    ["Phone number", profile?.phone],
  ];

  return (
    <section>
      {/* PAGE HEADING */}

      <div className="mb-6">
        <h1 className="text-2xl font-black text-white">
          My Profile
        </h1>

        <p className="mt-2 text-sm text-slate-400">
          Your MATCHDAY account information.
        </p>
      </div>

      {/* PROFILE INFORMATION */}

      <div className="max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 p-6">

        {/* PROFILE ICON */}

        <div className="mb-7 flex h-20 w-20 items-center justify-center rounded-full bg-lime-400/10 text-lime-400">
          <UserRound size={38} />
        </div>

        {/* CUSTOMER DETAILS */}

        {profileDetails.map(([label, value]) => (
          <div
            key={label}
            className="border-b border-slate-800 py-5 last:border-0"
          >
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
              {label}
            </p>

            <p className="mt-2 break-all text-sm font-semibold text-white">
              {displayText(value, "Not available")}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
