
import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";

import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "../firebase/firebase";

import {
  Menu,
  X,
  Ticket,
  LogOut,
  UserRound,
} from "lucide-react";

function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  const navigate = useNavigate();

  // Monitor Firebase authentication state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const navLinks = [
    { name: "Home", path: "/" },
    { name: "Explore Matches", path: "/explore-matches" },
    { name: "Stadiums", path: "/stadiums" },
    { name: "About Us", path: "/about" },
    { name: "Contact", path: "/contact" },
  ];

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
  };

  // Handle Firebase logout
  const handleLogout = async () => {
    try {
      setLoggingOut(true);

      await signOut(auth);

      setMobileMenuOpen(false);
      navigate("/", { replace: true });

    } catch (error) {
      console.error("Logout failed:", error);
      alert("Unable to log out. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/10 bg-[#080A0F]/95 text-white shadow-lg shadow-black/10 backdrop-blur-xl">

      <nav className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 md:px-10 lg:px-16">

        {/* BRAND LOGO */}
        <Link
          to="/"
          onClick={closeMobileMenu}
          className="group flex shrink-0 items-center gap-2"
        >
          <div>
            <h1 className="text-2xl font-black tracking-tight">
              MATCH<span className="text-[#C6F36B]">DAY</span>
            </h1>
          </div>
        </Link>

        {/* DESKTOP NAVIGATION */}
        <div className="hidden items-center gap-8 lg:flex">
          {navLinks.map((link) => (
            <NavLink
              key={link.path}
              to={link.path}
              end={link.path === "/"}
              className={({ isActive }) =>
                `relative py-2 text-sm font-semibold transition duration-300
                ${
                  isActive
                    ? "text-[#C6F36B]"
                    : "text-gray-300 hover:text-[#C6F36B]"
                }
                after:absolute after:bottom-0 after:left-0 after:h-[2px]
                after:bg-[#C6F36B] after:transition-all after:duration-300
                ${
                  isActive
                    ? "after:w-full"
                    : "after:w-0 hover:after:w-full"
                }`
              }
            >
              {link.name}
            </NavLink>
          ))}
        </div>

        {/* DESKTOP ACTIONS */}
        <div className="hidden items-center gap-4 lg:flex">

          {!authLoading && (
            currentUser ? (
              <>
                <Link
                  to="/customer-dashboard"
                  className="flex items-center gap-2 text-sm font-semibold text-gray-300 transition hover:text-[#C6F36B]"
                >
                  <UserRound size={17} />
                  My Account
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="flex items-center gap-2 rounded-lg border border-white/10 px-4 py-3 text-sm font-semibold text-gray-300 transition hover:border-red-500 hover:text-red-400 disabled:opacity-50"
                >
                  <LogOut size={17} />
                  {loggingOut ? "Logging out..." : "Logout"}
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="text-sm font-semibold text-gray-300 transition hover:text-[#C6F36B]"
              >
                Login
              </Link>
            )
          )}

          <Link
            to="/explore-matches"
            className="group flex items-center gap-2 rounded-lg bg-[#C6F36B] px-5 py-3 text-sm font-bold text-black transition duration-300 hover:-translate-y-0.5 hover:bg-[#b5e653] hover:shadow-lg hover:shadow-[#C6F36B]/20"
          >
            <Ticket size={17} />
            Get Tickets
          </Link>
        </div>

        {/* MOBILE MENU BUTTON */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label={
            mobileMenuOpen
              ? "Close navigation menu"
              : "Open navigation menu"
          }
          aria-expanded={mobileMenuOpen}
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-white transition hover:border-[#C6F36B] hover:text-[#C6F36B] lg:hidden"
        >
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>

      </nav>

      {/* MOBILE NAVIGATION */}
      {mobileMenuOpen && (
        <div className="border-t border-white/10 bg-[#080A0F] px-5 py-6 shadow-xl lg:hidden">

          <div className="flex flex-col gap-2">
            {navLinks.map((link) => (
              <NavLink
                key={link.path}
                to={link.path}
                end={link.path === "/"}
                onClick={closeMobileMenu}
                className={({ isActive }) =>
                  `rounded-lg px-4 py-3 text-sm font-semibold transition duration-300
                  ${
                    isActive
                      ? "bg-[#C6F36B]/10 text-[#C6F36B]"
                      : "text-gray-300 hover:bg-white/5 hover:text-[#C6F36B]"
                  }`
                }
              >
                {link.name}
              </NavLink>
            ))}
          </div>

          <div className="mt-5 flex flex-col gap-3 border-t border-white/10 pt-5">

            {!authLoading && (
              currentUser ? (
                <>
                  <Link
                    to="/customer-dashboard"
                    onClick={closeMobileMenu}
                    className="flex items-center justify-center gap-2 rounded-lg border border-white/10 px-4 py-3 text-sm font-semibold text-gray-300 transition hover:border-[#C6F36B] hover:text-[#C6F36B]"
                  >
                    <UserRound size={17} />
                    My Account
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="flex items-center justify-center gap-2 rounded-lg border border-white/10 px-4 py-3 text-sm font-semibold text-gray-300 transition hover:border-red-500 hover:text-red-400 disabled:opacity-50"
                  >
                    <LogOut size={17} />
                    {loggingOut ? "Logging out..." : "Logout"}
                  </button>
                </>
              ) : (
                <Link
                  to="/login"
                  onClick={closeMobileMenu}
                  className="rounded-lg border border-white/10 px-4 py-3 text-center text-sm font-semibold text-gray-300 transition hover:border-[#C6F36B] hover:text-[#C6F36B]"
                >
                  Login
                </Link>
              )
            )}

            <Link
              to="/explore-matches"
              onClick={closeMobileMenu}
              className="flex items-center justify-center gap-2 rounded-lg bg-[#C6F36B] px-4 py-3 text-sm font-bold text-black transition hover:bg-[#b5e653]"
            >
              <Ticket size={17} />
              Get Tickets
            </Link>

          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;
