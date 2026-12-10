import { useState } from "react";
import {
  ArrowRight,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Send,
  ShieldCheck,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import API_BASE_URL from "../config/api";
const initialForm = {
  name: "",
  email: "",
  subject: "General enquiry",
  message: "",
};

export default function Contact() {
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (loading) return;

    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      setError("Please complete all required fields.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    const categoryMap = {
      "General enquiry": "general",
      "Booking assistance": "booking",
      "Payment issue": "payment",
      "Ticket enquiry": "ticket",
      "Feedback or suggestion": "feedback",
      Other: "other",
    };

    try {
      const response = await fetch(`${API_BASE_URL}/api/issues`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          subject: form.subject,
          category: categoryMap[form.subject] || "other",
          message: form.message.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to submit your message.");
      }

      setSuccess(
        data.message || "Your message has been submitted successfully.",
      );

      setForm(initialForm);
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };
  return (
    <main className="min-h-screen bg-[#090B10] text-white">
      {/* HERO */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(198,243,107,0.12),transparent_50%)]" />

        <div className="relative mx-auto max-w-7xl px-5 py-20 md:px-10 md:py-28 lg:px-16">
          <div className="max-w-3xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#C6F36B]/20 bg-[#C6F36B]/10 px-4 py-2 text-xs font-bold uppercase tracking-widest text-[#C6F36B]">
              <MessageCircle size={15} />
              We're Here to Help
            </div>

            <h1 className="text-4xl font-black leading-tight sm:text-5xl md:text-6xl">
              LET'S TALK
              <span className="block text-[#C6F36B]">MATCHDAY.</span>
            </h1>

            <p className="mt-3 text-sm leading-7 text-gray-400">
              Submit your enquiry directly to MATCHDAY. Our support team will
              review your message and work towards resolving it.
            </p>
          </div>
        </div>
      </section>

      {/* CONTACT CONTENT */}
      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-16 md:grid-cols-[0.8fr_1.2fr] md:px-10 md:py-24 lg:px-16">
        {/* CONTACT INFORMATION */}
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#C6F36B]">
            Contact Information
          </p>

          <h2 className="mt-4 text-3xl font-black">GET IN TOUCH</h2>

          <p className="mt-5 text-sm leading-8 text-gray-400">
            Whether you need help with a booking, want to ask a question or have
            feedback about MATCHDAY, we'd like to hear from you.
          </p>

          <div className="mt-9 space-y-5">
            <a
              href="mailto:support@matchday.co.ke"
              className="group flex items-start gap-4 rounded-xl border border-[#303846] bg-[#11151D] p-5 transition hover:border-[#C6F36B]/50"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#C6F36B]/10 text-[#C6F36B]">
                <Mail size={21} />
              </div>

              <div>
                <p className="text-sm font-bold text-white">Email Support</p>

                <p className="mt-2 text-sm text-gray-400 group-hover:text-[#C6F36B]">
                  support@matchday.co.ke
                </p>

                <p className="mt-1 text-xs text-gray-500">
                  Send us your questions and enquiries.
                </p>
              </div>
            </a>

            <div className="flex items-start gap-4 rounded-xl border border-[#303846] bg-[#11151D] p-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#C6F36B]/10 text-[#C6F36B]">
                <MapPin size={21} />
              </div>

              <div>
                <p className="text-sm font-bold text-white">Location</p>

                <p className="mt-2 text-sm text-gray-400">Kenya</p>

                <p className="mt-1 text-xs text-gray-500">
                  Supporting Kenyan football supporters.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 rounded-xl border border-[#303846] bg-[#11151D] p-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#C6F36B]/10 text-[#C6F36B]">
                <Clock size={21} />
              </div>

              <div>
                <p className="text-sm font-bold text-white">
                  Support Enquiries
                </p>

                <p className="mt-2 text-sm text-gray-400">
                  Email us whenever you need assistance.
                </p>

                <p className="mt-1 text-xs text-gray-500">
                  Response times may vary.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-8 rounded-xl border border-[#C6F36B]/20 bg-[#C6F36B]/5 p-5">
            <div className="flex items-center gap-3">
              <ShieldCheck size={21} className="text-[#C6F36B]" />

              <h3 className="text-sm font-bold text-white">
                Need Booking Assistance?
              </h3>
            </div>

            <p className="mt-3 text-sm leading-7 text-gray-400">
              Include your booking reference in your email if you're contacting
              us about an existing ticket or payment.
            </p>
          </div>
        </div>

        {/* CONTACT FORM */}
        <div className="rounded-2xl border border-[#303846] bg-[#11151D] p-6 md:p-9">
          <div className="mb-8">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#C6F36B]">
              Send an Enquiry
            </p>

            <h2 className="mt-3 text-2xl font-black">SEND US A MESSAGE</h2>

            <p className="mt-3 text-sm leading-7 text-gray-400">
              Fill in the details below and submit your enquiry directly to our
              support system. Our team will review it.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label
                htmlFor="contact-name"
                className="mb-2 block text-sm font-semibold text-gray-300"
              >
                Full Name *
              </label>

              <input
                id="contact-name"
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Enter your full name"
                required
                className="w-full rounded-lg border border-[#303846] bg-[#090B10] px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-[#C6F36B]"
              />
            </div>

            <div>
              <label
                htmlFor="contact-email"
                className="mb-2 block text-sm font-semibold text-gray-300"
              >
                Email Address *
              </label>

              <input
                id="contact-email"
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="you@example.com"
                required
                className="w-full rounded-lg border border-[#303846] bg-[#090B10] px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-[#C6F36B]"
              />
            </div>

            <div>
              <label
                htmlFor="contact-subject"
                className="mb-2 block text-sm font-semibold text-gray-300"
              >
                Subject
              </label>

              <select
                id="contact-subject"
                name="subject"
                value={form.subject}
                onChange={handleChange}
                className="w-full rounded-lg border border-[#303846] bg-[#090B10] px-4 py-3.5 text-sm text-white outline-none transition focus:border-[#C6F36B]"
              >
                <option>General enquiry</option>
                <option>Booking assistance</option>
                <option>Payment issue</option>
                <option>Ticket enquiry</option>
                <option>Feedback or suggestion</option>
                <option>Other</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="contact-message"
                className="mb-2 block text-sm font-semibold text-gray-300"
              >
                Your Message *
              </label>

              <textarea
                id="contact-message"
                name="message"
                value={form.message}
                onChange={handleChange}
                placeholder="Tell us how we can help..."
                rows={6}
                required
                className="w-full resize-y rounded-lg border border-[#303846] bg-[#090B10] px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-[#C6F36B]"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400"
              >
                {error}
              </p>
            )}
            {success && (
              <div
                role="status"
                className="flex items-start gap-3 rounded-lg border border-[#C6F36B]/20 bg-[#C6F36B]/10 px-4 py-3 text-sm text-[#C6F36B]"
              >
                <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
                <span>{success}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#C6F36B] px-6 py-4 text-sm font-bold text-black transition hover:-translate-y-0.5 hover:bg-[#b5e653] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  Submit Message
                  <Send size={17} />
                </>
              )}
            </button>

            <p className="text-center text-xs leading-6 text-gray-500">
              Your enquiry will be securely submitted to MATCHDAY for support
              review.
            </p>
          </form>
        </div>
      </section>

      {/* BOTTOM CTA */}
      <section className="border-t border-white/10 bg-[#0D1119]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-5 py-12 text-center md:flex-row md:px-10 md:text-left lg:px-16">
          <div>
            <h2 className="text-2xl font-black">
              READY TO EXPERIENCE LIVE FOOTBALL?
            </h2>

            <p className="mt-2 text-sm text-gray-400">
              Find your next match and be part of the action.
            </p>
          </div>

          <a
            href="/explore-matches"
            className="inline-flex items-center gap-2 rounded-lg bg-[#C6F36B] px-6 py-4 text-sm font-bold text-black transition hover:bg-[#b5e653]"
          >
            Explore Matches
            <ArrowRight size={18} />
          </a>
        </div>
      </section>
    </main>
  );
}
