
import { Link } from "react-router-dom";
import heroImage from "../../images/hero.bg.jpg"
function Hero() {
  return (
    <section className="relative min-h-[650px] flex items-center overflow-hidden">

      {/* Background image */}
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage:` url${heroImage}`     ,
        }}
      ></div>

      {/* Dark overlay */}
      <div className="absolute inset-0 bg-black/65"></div>

      {/* Hero content */}
      <div className="relative z-10 max-w-7xl mx-auto w-full px-8 py-24">

        <div className="max-w-3xl">

          <p className="text-[#C6F36B] uppercase tracking-[5px] font-semibold text-sm mb-6">
            Experience Football Live
          </p>

          <h1 className="text-white text-5xl md:text-7xl font-extrabold leading-tight mb-6">
            THE GAME IS
            <br />
            BETTER <span className="text-[#C6F36B]">LIVE.</span>
          </h1>

          <p className="text-gray-300 text-lg md:text-xl leading-relaxed max-w-xl mb-10">
            Feel the energy. Experience the passion.
            Be part of every unforgettable moment in Kenyan football.
          </p>

          <Link
            to="/matches"
            className="inline-flex items-center gap-3 bg-[#C6F36B] text-[#090B10] px-8 py-4 rounded-lg font-bold text-base hover:bg-[#d5ff82] transition duration-300"
          >
            Explore Matches
            
          </Link>

        </div>
      </div>

      {/* Bottom gradient */}
      <div className="absolute bottom-0 left-0 w-full h-32 bg-gradient-to-t from-[#090B10] to-transparent"></div>

    </section>
  );
}

export default Hero;
