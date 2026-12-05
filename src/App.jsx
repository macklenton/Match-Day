import { Routes, Route } from "react-router-dom";

import Footer from "./assets/components/Footer";
import Hero from "./assets/components/Hero";
import HowItWorks from "./assets/components/HowItWorks";
import KPLTable from "./assets/components/KPLTable";
import NavBar from "./assets/components/NavBar";
import StadiumExperience from "./assets/components/StadiumExperience";
import TodayMatches from "./assets/components/TodayMatches";
import UpcomingMatches from "./assets/components/UpcomingMatches";
import ExploreMatches from "./pages/ExploreMatches";
import Stadiums from "./pages/Stadiums";

import Register from "./pages/Register";
import Login from "./pages/Login";
function Home() {
  return (
    <>
      <Hero />
      <KPLTable />
      <TodayMatches />
      <UpcomingMatches />
      <HowItWorks />
      <StadiumExperience />
      <Login />
      <Register />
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
        <Route path="/explore-matches" element={<ExploreMatches />} />
        <Route path="/stadiums" element={<Stadiums />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Routes>

      {/* Shared footer */}
      <Footer />
    </>
  );
}

export default App;
