'use client';

import { useState, useEffect } from 'react';
import DownloadImageButton from '@/components/DownloadImageButton';

const DEFAULT_SERVICES_SLIDES = [
  {
    id: 'caregiver',
    title: '24/7 Caregiver Support',
    image: '/images/nursing-care.png',
    icon: 'fas fa-user-friends',
    desc: 'Round-the-clock dedicated caregiver support and personal assistance for all residents in a safe environment.',
    order: 0,
  },
  {
    id: 'food',
    title: 'Nutritious & Homely Meals',
    image: '/images/service-nutritious-meals.png',
    icon: 'fas fa-utensils',
    desc: 'Hygienic, warm, and freshly cooked pure vegetarian nutritious meals served four times a day with personal care.',
    order: 1,
  },
  {
    id: 'recreation',
    title: 'Recreation & Daily Worship',
    image: '/images/recreation.png',
    icon: 'fas fa-smile',
    desc: 'Daily prayers, light exercises, festival celebrations, and group activities to keep spirits high.',
    order: 2,
  },
];

const MODAL_SERVICE_KEYS = new Set(['caregiver', 'food', 'recreation']);

export default function ServicesSection({ onOpenServiceModal }) {
  const [servicesData, setServicesData] = useState(DEFAULT_SERVICES_SLIDES);

  useEffect(() => {
    const fetchMedia = async () => {
      try {
        const res = await fetch('/api/media?section=servicesSlides');
        const data = await res.json();
        if (Array.isArray(data.servicesSlides) && data.servicesSlides.length > 0) {
          setServicesData(data.servicesSlides);
        }
      } catch (error) {
        console.error('Error fetching services slides', error);
      }
    };
    fetchMedia();
  }, []);

  return (
    <section id="services" className="section">
      <div className="container">
        <div className="section-header">
          <h2 className="section-title">Our Services</h2>
        </div>

        <div className="services-grid">
          {servicesData.map((service) => (
            <div className="service-card" key={service.id}>
              <div className="service-img">
                <img src={service.image} alt={service.title || 'Care service at Universal Home'} loading="lazy" />
                {service.icon && (
                  <span className="service-icon-badge" aria-hidden="true">
                    <i className={service.icon}></i>
                  </span>
                )}
              </div>
              <div className="service-content">
                {service.title && <h3 style={{ margin: 0, marginBottom: '0.75rem' }}>{service.title}</h3>}
                {service.desc && <p>{service.desc}</p>}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginTop: 'auto', flexWrap: 'wrap' }}>
                  {onOpenServiceModal && MODAL_SERVICE_KEYS.has(service.id) ? (
                    <button
                      type="button"
                      className="btn-link"
                      onClick={() => onOpenServiceModal(service.id)}
                    >
                      <span>View Details</span>
                      <i className="fas fa-arrow-right" aria-hidden="true"></i>
                    </button>
                  ) : <span />}
                  <DownloadImageButton imageUrl={service.image} title={service.title || 'Universal Home Service'} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
