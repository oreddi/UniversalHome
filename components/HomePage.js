'use client';

import { useState } from 'react';
import TopBar from '@/components/TopBar';
import Header from '@/components/Header';
import HeroSlider from '@/components/HeroSlider';
import HighlightsBar from '@/components/HighlightsBar';
import CareGuideSection from '@/components/CareGuideSection';
import HowWeHelpSection from '@/components/HowWeHelpSection';
import DonationSection from '@/components/DonationSection';
import GallerySection from '@/components/GallerySection';
import TestimonialsSection from '@/components/TestimonialsSection';
import FaqSection from '@/components/FaqSection';
import ContactSection from '@/components/ContactSection';
import Footer from '@/components/Footer';

import ServiceDetailModal from '@/components/ServiceDetailModal';
import VideoTourModal from '@/components/VideoTourModal';

export default function HomePage({ heroSlides }) {

  const [isVideoOpen, setIsVideoOpen] = useState(false);
  const [activeServiceModal, setActiveServiceModal] = useState(null);

  return (
    <main>
      <TopBar />
      <Header />
      
      {/* Hero Section */}
      <HeroSlider
        initialSlides={heroSlides}
        onOpenVideoModal={() => setIsVideoOpen(true)}
      />
      <HighlightsBar />

      {/* 1. What Happens at Universal Home (In-Place Interactive Care Guide) */}
      <CareGuideSection onOpenVideoModal={() => setIsVideoOpen(true)} />

      {/* 1b. Impact & How Your Support Changes Lives */}
      <HowWeHelpSection />

      {/* 2. Campus Life Gallery & Testimonials */}
      <GallerySection />
      <TestimonialsSection />

      {/* 3. FAQ & Contact */}
      <FaqSection />
      <ContactSection />

      {/* 4. Donation Section at the very end */}
      <DonationSection />

      <Footer />

      {/* Modals & Overlays */}

      <VideoTourModal isOpen={isVideoOpen} onClose={() => setIsVideoOpen(false)} />
      <ServiceDetailModal
        serviceKey={activeServiceModal}
        onClose={() => setActiveServiceModal(null)}
      />
    </main>
  );
}
