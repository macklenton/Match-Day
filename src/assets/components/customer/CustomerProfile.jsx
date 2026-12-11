
import { UserRound, Mail, Phone } from "lucide-react";

export default function CustomerProfile({
  profile,
  displayText = (value, fallback) => value || fallback,
}) {
  const phoneLabel =
    profile?.phoneSource === "payment"
      ? "M-Pesa number used"
      : "Phone number";

  const profileDetails = [
    {
      label: "Full name",
      value: profile?.name,
      icon: UserRound,
    },
    {
      label: "Email address",
      value: profile?.email,
      icon: Mail,
    },
    {
      label: phoneLabel,
      value: profile?.phone,
      icon: Phone,
    },
  ];

  return (
    <section>
      <div className="mb-6">
        <h1 className="text-2xl font-black text-white">
          My Profile
        </h1>

        <p className="mt-2 text-sm text-slate-400">
          Your MATCHDAY account information.
        </p>
      </div>

      <div className="max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 p-6">
        <div className="mb-7 flex h-20 w-20 items-center justify-center rounded-full bg-lime-400/10 text-lime-400">
          <UserRound size={38} />
        </div>

        <div className="divide-y divide-slate-800">
          {profileDetails.map(({ label, value, icon: Icon }) => (
            <div
              key={label}
              className="flex items-center gap-4 py-5"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-lime-400">
                <Icon size={20} />
              </div>

              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
                  {label}
                </p>

                <p className="mt-2 break-all text-sm font-semibold text-white">
                  {displayText(value, "Not available")}
                </p>
              </div>
            </div>
          ))}
        </div>

        {profile?.phoneSource === "payment" && (
          <p className="mt-4 rounded-xl border border-amber-400/20 bg-amber-400/5 p-3 text-xs leading-5 text-amber-300">
            This number was retrieved from your latest M-Pesa
            payment. It is not yet saved as a separate account
            phone number.
          </p>
        )}

        {!profile?.phone && (
          <p className="mt-4 text-xs text-slate-500">
            No phone number is available. Complete an M-Pesa
            payment to make its number available here.
          </p>
        )}
      </div>
    </section>
  );
}
