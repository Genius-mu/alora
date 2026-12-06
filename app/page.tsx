import Nav from "@/components/Nav";
import Hero from "@/components/Hero";
import SceneLayer from "@/components/SceneLayer";
import Overview from "@/components/Overview";
import TowerStory from "@/components/TowerStory";
import UnitsTable from "@/components/UnitsTable";
import FloorPlans from "@/components/FloorPlans";
import Amenities from "@/components/Amenities";
import Location from "@/components/Location";
import PaymentPlan from "@/components/PaymentPlan";
import Inquiry from "@/components/Inquiry";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <main>
      <SceneLayer />
      <Nav />
      <Hero />
      <Overview />
      <TowerStory />
      <UnitsTable />
      <FloorPlans />
      <Amenities />
      <Location />
      <PaymentPlan />
      <Inquiry />
      <Footer />
    </main>
  );
}
