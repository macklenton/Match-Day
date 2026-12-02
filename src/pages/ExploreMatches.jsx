import ExploreHero from "../assets/components/explore/ExploreHero";
import MatchdayFixtures from "../assets/components/explore/MatchDayFixtures";

function ExploreMatches() {
  return (
    <main className="min-h-screen bg-[#090B10] px-5 py-20 text-white">
      <ExploreHero/>
      <MatchdayFixtures/>
    </main>
  );
}

export default ExploreMatches;
