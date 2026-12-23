import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { FaqSection } from "@/components/landing/FaqSection";
import { FinalCtaSection } from "@/components/landing/FinalCtaSection";
import { HeroSection } from "@/components/landing/HeroSection";
import { HowItWorksSection } from "@/components/landing/HowItWorksSection";
import { InteractiveScenarioDemo } from "@/components/landing/InteractiveScenarioDemo";
import { MethodologySection } from "@/components/landing/MethodologySection";
import { OptimizationLeversSection } from "@/components/landing/OptimizationLeversSection";
import { ProvidersSection } from "@/components/landing/ProvidersSection";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <ProvidersSection />
        <InteractiveScenarioDemo />
        <HowItWorksSection />
        <OptimizationLeversSection />
        <MethodologySection />
        <FaqSection />
        <FinalCtaSection />
      </main>
      <Footer />
    </div>
  );
}
