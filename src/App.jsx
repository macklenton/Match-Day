
import { Routes, Route } from "react-router-dom";

import Footer from "./assets/components/Footer";
import Hero from "./assets/components/Hero";
import HowItWorks from "./assets/components/HowItWorks";
import KPLTable from "./assets/components/KPLTable";
import NavBar from "./assets/components/NavBar";
import StadiumExperience from "./assets/components/StadiumExperience";
import TodayMatches from "./assets/components/TodayMatches";
import UpcomingMatches from "./assets/components/UpcomingMatches";

// Import Explore page
import ExploreMatches from "./pages/ExploreMatches";

function Home() {
  return (
    <>
      <Hero />
      <KPLTable />
      <TodayMatches />
      <UpcomingMatches />
      <HowItWorks />
      <StadiumExperience />
    </>
  );
}

function App() {
  return (
    <>
      {/* Shared navigation */}
      <NavBar />

      {/* Website pages */}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route
          path="/explore-matches"
          element={<ExploreMatches />}
        />
      </Routes>

      {/* Shared footer */}
      <Footer />
    </>
  );
}

export default App;
