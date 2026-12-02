
import { Link } from "react-router-dom";

import {
  Mail,
  MapPin,
  Phone,
  ArrowRight,
  Trophy,
  Ticket,
  Heart,
  AtSign,
  Globe,
} from "lucide-react";

function Footer() {
  const socialLinks = [
    {
      name: "Website",
      icon: Globe,
      link: "/",
      internal: true,
    },
    {
      name: "Email",
      icon: Mail,
      link: "mailto:support@matchday.co.ke",
    },
    {
      name: "Contact",
      icon: AtSign,
      link: "/contact",
      internal: true,
    },
  ];

  const exploreLinks = [
    { name: "Home", path: "/" },
    { name: "Explore Matches", path: "/explore-matches" },
    { name: "Stadiums", path: "/stadiums" },
    { name: "About MATCHDAY", path: "/about" },
  ];

  const supportLinks = [
    { name: "Contact Us", path: "/contact" },
    { name: "FAQs", path: "/faq" },
    { name: "Terms & Conditions", path: "/terms" },
    { name: "Privacy Policy", path: "/privacy" },
  ];

  return (
    <footer className="border-t border-[#303846] bg-[#080A0F] text-white">
      <div className="mx-auto max-w-7xl px-5 py-14 md:px-10 lg:px-16">

        {/* Main Footer */}
        <div className="grid grid-cols-1 gap-12 border-b border-[#303846] pb-12 sm:grid-cols-2 lg:grid-cols-4">

          {/* Brand */}
          <div>
            <Link to="/" className="inline-flex items-center gap-2">
              

              <span className="text-2xl font-black tracking-tight">
                MATCH<span className="text-[#C6F36B]">DAY</span>
              </span>
            </Link>

            <p className="mt-5 max-w-xs text-sm leading-7 text-gray-400">
              Bringing football fans closer to the game. Discover matches,
              choose your seats and experience Kenyan football live.
            </p>

            <p className="mt-5 text-sm font-bold tracking-wider text-[#C6F36B]">
              THE GAME IS BETTER LIVE.
            </p>

            {/* Social and Contact Links */}
            <div className="mt-7 flex gap-3">
              {socialLinks.map((social) => {
                const Icon = social.icon;

                return social.internal ? (
                  <Link
                    key={social.name}
                    to={social.link}
                    aria-label={social.name}
                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#303846] text-gray-400 transition duration-300 hover:border-[#C6F36B] hover:bg-[#C6F36B] hover:text-black"
                  >
                    <Icon size={18} />
                  </Link>
                ) : (
                  <a
                    key={social.name}
                    href={social.link}
                    aria-label={social.name}
                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#303846] text-gray-400 transition duration-300 hover:border-[#C6F36B] hover:bg-[#C6F36B] hover:text-black"
                  >
                    <Icon size={18} />
                  </a>
                );
              })}
            </div>
          </div>

          {/* Explore Links */}
          <div>
            <h3 className="mb-6 text-sm font-bold uppercase tracking-widest">
              Explore
            </h3>

            <ul className="space-y-4 text-sm text-gray-400">
              {exploreLinks.map((link) => (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    className="transition hover:text-[#C6F36B]"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Support Links */}
          <div>
            <h3 className="mb-6 text-sm font-bold uppercase tracking-widest">
              Support
            </h3>

            <ul className="space-y-4 text-sm text-gray-400">
              {supportLinks.map((link) => (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    className="transition hover:text-[#C6F36B]"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="mb-6 text-sm font-bold uppercase tracking-widest">
              Get In Touch
            </h3>

            <div className="space-y-5 text-sm text-gray-400">

              <a
                href="mailto:support@matchday.co.ke"
                className="flex items-center gap-3 transition hover:text-[#C6F36B]"
              >
                <Mail size={18} className="shrink-0 text-[#C6F36B]" />
                support@matchday.co.ke
              </a>

              <div className="flex items-center gap-3">
                <Phone size={18} className="shrink-0 text-[#C6F36B]" />
                <span>Customer Support</span>
              </div>

              <div className="flex items-center gap-3">
                <MapPin size={18} className="shrink-0 text-[#C6F36B]" />
                <span>Kenya</span>
              </div>

            </div>
          </div>
        </div>
       

        {/* Bottom Footer */}
        <div className="flex flex-col items-center justify-between gap-5 pt-8 text-center md:flex-row md:text-left">

          <p className="text-xs text-gray-500">
            © {new Date().getFullYear()} MATCHDAY. All rights reserved.
          </p>

          

          <div className="flex items-center gap-5 text-xs text-gray-500">
            <Link to="/terms" className="transition hover:text-[#C6F36B]">
              Terms
            </Link>

            <Link to="/privacy" className="transition hover:text-[#C6F36B]">
              Privacy
            </Link>
          </div>

        </div>
      </div>
    </footer>
  );
}

export default Footer;
