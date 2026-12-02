
import { Link } from "react-router-dom";

function Navbar() {
  return (
    <nav className="w-full bg-[#090B10] text-white px-8 py-5 flex items-center justify-between">

      <Link to="/" className="text-2xl font-extrabold">
        MATCH<span className="text-[#C6F36B]">DAY</span>
      </Link>

      <div className="flex items-center gap-8">
        <Link to="/matches">Explore Matches</Link>
        <Link to="/stadiums">Stadiums</Link>
        <Link to="/about">About</Link>
        <Link to="/contact">Contact</Link>
      </div>

      <div className="flex items-center gap-5">
        <Link to="/authentication">Login</Link>

        <Link
          to="/matches"
          className="bg-[#C6F36B] text-black px-5 py-3 rounded-lg font-bold"
        >
          Get Tickets
        </Link>
      </div>

    </nav>
  );
}

export default Navbar;
