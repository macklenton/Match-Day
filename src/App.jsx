import { useEffect, useState } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";

import { auth } from "./assets/firebase/firebase";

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
import Checkout from "./pages/Checkout";
import CustomerDashboard from "./assets/components/CustomerDashboard";
import AdminDashboard from "./assets/components/AdminDashboard";

import About from "./pages/About";
import Contact from "./pages/Contact";
// HOMEPAGE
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

// PROTECT CHECKOUT
function ProtectedRoute({ children }) {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const location = useLocation();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setCheckingAuth(false);
    });

    return () => unsubscribe();
  }, []);

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090B10] text-white">
        <div className="text-center">
          <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-[#C6F36B] border-t-transparent" />
          <p className="text-sm text-gray-400">Checking your account...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}

function App() {
  return (
    <>
      <NavBar />

      <Routes>
        <Route path="/" element={<Home />} />

        <Route path="/explore-matches" element={<ExploreMatches />} />

        <Route path="/stadiums" element={<Stadiums />} />
        <Route path="/about" element={<About />} />

        <Route path="/contact" element={<Contact />} />

        <Route path="/login" element={<Login />} />

        <Route path="/register" element={<Register />} />
        <Route path="/customer-dashboard" element={<CustomerDashboard />} />

        <Route path="/admin/dashboard" element={<AdminDashboard />} />

        <Route
          path="/checkout"
          element={
            <ProtectedRoute>
              <Checkout />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <Footer />
    </>
  );
}

export default App;
