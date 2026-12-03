import { useRef, useState } from "react";

import StadiumShowcase from "../assets/components/stadiums/StadiumShowcase";
import SeatSelection from "./SeatSelection";

function Stadiums() {
  const [selectedStadium, setSelectedStadium] = useState(null);
  const seatSelectionRef = useRef(null);

  const handleSelectStadium = (stadium) => {
    setSelectedStadium(stadium);

    // Scroll to the seat selection section
    setTimeout(() => {
      seatSelectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 100);
  };

  return (
    <main className="min-h-screen bg-[#090B10]">
      <StadiumShowcase
        selectedStadium={selectedStadium}
        onSelectStadium={handleSelectStadium}
      />

      <div ref={seatSelectionRef} className="scroll-mt-24">
        <SeatSelection
          key={selectedStadium?.id || "no-stadium"}
          selectedStadium={selectedStadium}
        />
      </div>
    </main>
  );
}

export default Stadiums;
