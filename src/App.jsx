import Hero from "./assets/components/Hero";
import HowItWorks from "./assets/components/HowItWorks";
import KPLTable from "./assets/components/KPLTable";
import NavBar from "./assets/components/NavBar";
import TodayMatches from "./assets/components/TodayMatches";
import UpcomingMatches from "./assets/components/UpcomingMatches";

;

function App(){

  return(
    <>
    <NavBar />
    <Hero />
    <KPLTable/>
    <TodayMatches/>
    <UpcomingMatches/>
    <HowItWorks/>
  
    </>
    

  )
}
export default App;