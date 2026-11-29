import { BottomWave } from '../components/landing/BottomWave'
import { FaqSection } from '../components/landing/FaqSection'
import { HeroSection } from '../components/landing/HeroSection'
import { HowItWorksSection } from '../components/landing/HowItWorksSection'
import { LandingNavbar } from '../components/landing/LandingNavbar'
import { ProfilesSection } from '../components/landing/ProfilesSection'
import { ServicesSection } from '../components/landing/ServicesSection'
import { TrustFeatures } from '../components/landing/TrustFeatures'

export function HomePage() {
  return (
    <div className="landing">
      <div className="ld-wrapper">
        <LandingNavbar />
        <main>
          <HeroSection />
          <TrustFeatures />
          <HowItWorksSection />
          <ProfilesSection />
          <ServicesSection />
          <FaqSection />
        </main>
        <BottomWave />
      </div>
    </div>
  )
}
