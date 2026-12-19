import { HomeNavbar } from "@/components/home/HomeNavbar";
import { HeroSection } from "@/components/home/HeroSection";
import { FeaturesSection } from "@/components/home/FeaturesSection";
import { HowItWorksSection } from "@/components/home/HowItWorksSection";
import { RolesSection } from "@/components/home/RolesSection";
import { DashboardPreviewSection } from "@/components/home/DashboardPreviewSection";
import { AboutSection } from "@/components/home/AboutSection";
import { CtaSection } from "@/components/home/CtaSection";
import { ContactSection } from "@/components/home/ContactSection";
import { HomeFooter } from "@/components/home/HomeFooter";

export const metadata = {
  title: "Result Management System | Smart Result Management for Modern Education",
  description:
    "Simplify academic result management with a secure, efficient, and intelligent platform. Manage students, examinations, marks, GPA calculation, and academic performance in one place.",
};

export default function HomePage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <HomeNavbar />
      <main>
        <HeroSection />
        <FeaturesSection />
        <HowItWorksSection />
        <RolesSection />
        <DashboardPreviewSection />
        <AboutSection />
        <CtaSection />
        <ContactSection />
      </main>
      <HomeFooter />
    </div>
  );
}
