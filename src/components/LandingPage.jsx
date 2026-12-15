import { gsap } from '../lib/gsapSetup';
import HeroSection from './HeroSection';
import SentinelSimulator from './SentinelSimulator';
import ModulesSection from './ModulesSection';
import DeploymentFlipStage from './DeploymentFlipStage';
import FaqAccordion from './FaqAccordion';
import { KonamiEasterEgg } from './KonamiEasterEgg';

export default function LandingPage({ onGetStarted }) {
  const scrollToSimulator = () => {
    const el = document.querySelector('#simulator');
    if (el) {
      gsap.to(window, {
        duration: 0.9,
        scrollTo: { y: el, offsetY: 72 },
        ease: 'power3.inOut',
      });
    }
  };

  return (
    <>
      <HeroSection onGetStarted={onGetStarted} onOpenSimulator={scrollToSimulator} />
      <SentinelSimulator />
      <ModulesSection />
      <DeploymentFlipStage onGetStarted={onGetStarted} />
      <FaqAccordion />
      <KonamiEasterEgg />
    </>
  );
}
