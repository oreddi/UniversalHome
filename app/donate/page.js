'use client';

import { useCallback, useEffect, useState } from 'react';
import TopBar from '@/components/TopBar';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Image from 'next/image';
import './donate.css';

const UPI_ID = '202610PRTv0mWpqoL4npstqrsbrp@cbin';
const PAYEE_NAME = 'UNIVERSAL ORPHANAGE AND OLD AGE HOME';
const MERCHANT_CODE = '8398';
const PENDING_KEY = 'uh-pending-donation';
const WHATSAPP_NUMBER = '919398861612';

const BANK_DETAILS = [
  { label: 'Account Name', value: 'UNIVERSAL ORPHANAGE AND OLD AGE HOME' },
  { label: 'Account Number', value: '4163746690', copy: true },
  { label: 'IFSC Code', value: 'CBIN0280814', copy: true },
  { label: 'Bank Name', value: 'Central Bank of India' },
  { label: 'Branch', value: 'Secunderabad' },
];

const PRESET_AMOUNTS = [500, 1000, 2000, 5000];

// Each app has its own deep-link scheme; the query string is the standard UPI one.
const UPI_APPS = [
  { id: 'phonepe', name: 'PhonePe', scheme: 'phonepe://pay', color: '#5f259f', icon: 'fas fa-mobile-alt' },
  { id: 'gpay', name: 'Google Pay', scheme: 'tez://upi/pay', color: '#1a73e8', icon: 'fab fa-google' },
  { id: 'paytm', name: 'Paytm', scheme: 'paytmmp://pay', color: '#00baf2', icon: 'fas fa-wallet' },
  { id: 'any', name: 'Other UPI App', scheme: 'upi://pay', color: '#0d6b3d', icon: 'fas fa-qrcode' },
];

const formatINR = (n) => `₹${Number(n).toLocaleString('en-IN')}`;

function buildUpiLink(scheme, amount) {
  const params = new URLSearchParams({
    pa: UPI_ID,
    pn: PAYEE_NAME,
    mc: MERCHANT_CODE,
    cu: 'INR',
    tn: 'Donation to Universal Home',
  });
  if (amount > 0) params.set('am', Number(amount).toFixed(2));
  return `${scheme}?${params.toString().replace(/\+/g, '%20')}`;
}

export default function DonatePage() {
  const [selectedAmount, setSelectedAmount] = useState(1000);
  const [customAmount, setCustomAmount] = useState('');
  const [copiedKey, setCopiedKey] = useState('');
  const [isMobile, setIsMobile] = useState(false);
  const [thankYou, setThankYou] = useState(null); // { amount, app }
  const [amountError, setAmountError] = useState('');

  const amount = customAmount ? Number(customAmount) : selectedAmount;

  useEffect(() => {
    setIsMobile(/Android|iPhone|iPad|iPod/i.test(navigator.userAgent));
  }, []);

  // When the donor comes back from the UPI app, show the thank-you message.
  const checkPendingDonation = useCallback(() => {
    if (document.visibilityState !== 'visible') return;
    let pending = null;
    try {
      pending = JSON.parse(sessionStorage.getItem(PENDING_KEY) || 'null');
    } catch {
      return;
    }
    if (!pending) return;
    // Ignore the instant "visible" flicker before the app actually opens.
    if (Date.now() - pending.startedAt < 2500) return;
    try {
      sessionStorage.removeItem(PENDING_KEY);
    } catch {}
    setThankYou({ amount: pending.amount, app: pending.app });
  }, []);

  useEffect(() => {
    checkPendingDonation();
    document.addEventListener('visibilitychange', checkPendingDonation);
    window.addEventListener('focus', checkPendingDonation);
    window.addEventListener('pageshow', checkPendingDonation);
    return () => {
      document.removeEventListener('visibilitychange', checkPendingDonation);
      window.removeEventListener('focus', checkPendingDonation);
      window.removeEventListener('pageshow', checkPendingDonation);
    };
  }, [checkPendingDonation]);

  useEffect(() => {
    document.body.style.overflow = thankYou ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [thankYou]);

  const handleCopy = (key, text) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 2000);
    });
  };

  const handleCustomChange = (e) => {
    const value = e.target.value.replace(/[^\d]/g, '').slice(0, 7);
    setCustomAmount(value);
    setAmountError('');
  };

  const handlePayWithApp = (app) => {
    if (!amount || amount < 1) {
      setAmountError('Please enter an amount of at least ₹1');
      return;
    }
    try {
      sessionStorage.setItem(
        PENDING_KEY,
        JSON.stringify({ amount, app: app.name, startedAt: Date.now() })
      );
    } catch {}
    window.location.href = buildUpiLink(app.scheme, amount);
  };

  const whatsappText = encodeURIComponent(
    `Hello Universal Home, I have donated ${thankYou?.amount ? formatINR(thankYou.amount) : ''}. Sharing the payment screenshot for the receipt.`
  );

  return (
    <main>
      <TopBar />
      <Header />

      {/* Page Banner */}
      <div className="page-banner donate-banner" style={{ background: 'linear-gradient(rgba(15, 23, 42, 0.8), rgba(15, 23, 42, 0.8)), url("/images/hero-2.png") center/cover no-repeat' }}>
        <div className="container" style={{ textAlign: 'center', color: '#fff' }}>
          <span className="section-subtitle" style={{ color: 'var(--secondary)' }}>
            MAKE AN IMPACT
          </span>
          <h1 style={{ fontSize: 'clamp(2rem, 5vw, 4rem)', marginBottom: '1rem', fontFamily: 'var(--font-heading)' }}>Support Our Elders</h1>
          <p style={{ fontSize: 'clamp(1rem, 2.5vw, 1.2rem)', maxWidth: '700px', margin: '0 auto', opacity: 0.9 }}>
            Your generosity provides nutritious meals, clothing, and a loving home for abandoned seniors and children. Every contribution matters.
          </p>
        </div>
      </div>

      <section className="section donate-section">
        <div className="container">
          <div className="donate-grid">

            {/* Right Column (shown first on mobile): Donation */}
            <div className="donate-action">
              <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1.6rem', color: 'var(--dark)', marginBottom: '0.5rem' }}>Make a Donation</h3>
                <p style={{ color: '#64748b', fontSize: '0.95rem', margin: 0 }}>Choose an amount or enter your own</p>
              </div>

              {/* Amount selection */}
              <div className="donate-amounts">
                {PRESET_AMOUNTS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    className={`amount-chip ${!customAmount && selectedAmount === amt ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedAmount(amt);
                      setCustomAmount('');
                      setAmountError('');
                    }}
                  >
                    {formatINR(amt)}
                  </button>
                ))}
              </div>

              <label htmlFor="custom-amount" className="donate-custom-label">Or enter your own amount</label>
              <div className={`donate-custom-input ${customAmount ? 'active' : ''} ${amountError ? 'error' : ''}`}>
                <span>₹</span>
                <input
                  id="custom-amount"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  placeholder="Enter amount"
                  value={customAmount}
                  onChange={handleCustomChange}
                  autoComplete="off"
                />
              </div>
              {amountError && <p className="donate-error">{amountError}</p>}

              <div className="donate-total">
                Your donation: <strong>{amount ? formatINR(amount) : '—'}</strong>
              </div>

              {/* Pay via UPI app (mobile) */}
              {isMobile && (
                <div className="donate-apps">
                  <p className="donate-apps-title">Pay instantly with</p>
                  <div className="donate-apps-grid">
                    {UPI_APPS.map((app) => (
                      <button
                        key={app.id}
                        type="button"
                        className="donate-app-btn"
                        style={{ '--app-color': app.color }}
                        onClick={() => handlePayWithApp(app)}
                      >
                        <i className={app.icon}></i>
                        <span>{app.name}</span>
                      </button>
                    ))}
                  </div>
                  <p className="donate-or"><span>or scan the QR code</span></p>
                </div>
              )}

              {/* QR card */}
              <div className="donate-qr-card">
                <Image
                  src="/images/donate-qr.jpg"
                  alt="Scan & Pay QR code for Universal Orphanage and Old Age Home (Central Bank of India)"
                  width={797}
                  height={1280}
                  sizes="(max-width: 480px) 85vw, 320px"
                  priority
                />
              </div>
              <p className="donate-qr-hint">
                {isMobile
                  ? 'Take a screenshot and scan it from your UPI app, or use the buttons above.'
                  : 'Scan with GPay, PhonePe, Paytm, BHIM or any UPI app'}
              </p>

              <div className="upi-id-box donate-upi-box">
                <span className="donate-upi-id">{UPI_ID}</span>
                <button type="button" className="donate-copy-btn" onClick={() => handleCopy('upi', UPI_ID)}>
                  {copiedKey === 'upi' ? 'Copied!' : 'Copy'}
                </button>
              </div>

              <button type="button" className="donate-done-btn" onClick={() => setThankYou({ amount, app: null })}>
                <i className="fas fa-check-circle"></i> I have completed my donation
              </button>

              {/* Direct Bank Transfer Details */}
              <div className="donate-bank">
                <h4>
                  <i className="fas fa-university" style={{ color: 'var(--primary)' }}></i> Direct Bank Transfer
                </h4>
                <div className="bank-details-container">
                  {BANK_DETAILS.map((row) => (
                    <div className="bank-detail-row" key={row.label}>
                      <strong>{row.label}:</strong>
                      <span className="bank-detail-val">
                        {row.value}
                        {row.copy && (
                          <button
                            type="button"
                            className="donate-inline-copy"
                            onClick={() => handleCopy(row.label, row.value)}
                            aria-label={`Copy ${row.label}`}
                          >
                            <i className={copiedKey === row.label ? 'fas fa-check' : 'far fa-copy'}></i>
                          </button>
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="donate-notes">
                <p>
                  <i className="fas fa-shield-alt"></i>
                  <span>All donations to Universal Home are eligible for tax deductions under Section 80G of the Income Tax Act.</span>
                </p>
                <p>
                  <i className="fas fa-lock"></i>
                  <span>Payments go directly to our Central Bank of India account. We never ask for your PIN or OTP.</span>
                </p>
              </div>
            </div>

            {/* Left Column: Information & Impact */}
            <div className="donate-info">
              <div>
                <h2 style={{ fontSize: 'clamp(1.6rem, 4vw, 2rem)', color: 'var(--dark)', marginBottom: '1rem', fontFamily: 'var(--font-heading)' }}>
                  Why Your Support Matters
                </h2>
                <p style={{ color: 'var(--gray-600)', fontSize: '1.05rem', lineHeight: 1.8, margin: 0 }}>
                  At Universal Home, we care for seniors and children who have nowhere else to go. We provide them with a dignified life, daily meals (Annadanam), clean clothing, and a safe shelter. We rely entirely on the compassion of donors like you to keep our doors open and our residents happy.
                </p>
              </div>

              <div className="donate-help-card">
                <h3>How You Can Help:</h3>
                <ul>
                  <li>
                    <i className="fas fa-utensils"></i>
                    <span><strong>Annadanam (Food Donation):</strong> Sponsor a meal or daily groceries for the residents</span>
                  </li>
                  <li>
                    <i className="fas fa-tshirt"></i>
                    <span><strong>Clothing & Essentials:</strong> Provide clean clothes, blankets, and hygiene products</span>
                  </li>
                  <li>
                    <i className="fas fa-home"></i>
                    <span><strong>Facility Maintenance:</strong> Help us maintain a safe, loving environment they can call home</span>
                  </li>
                </ul>
              </div>

              <div className="donate-photo">
                <Image src="/images/hero-1.png" alt="Happy residents" fill sizes="(max-width: 900px) 100vw, 50vw" style={{ objectFit: 'cover' }} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Thank-you modal */}
      {thankYou && (
        <div className="donate-thanks-overlay" onClick={() => setThankYou(null)} role="dialog" aria-modal="true" aria-labelledby="donate-thanks-title">
          <div className="donate-thanks-card" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="donate-thanks-close" onClick={() => setThankYou(null)} aria-label="Close">
              <i className="fas fa-times"></i>
            </button>
            <div className="donate-thanks-icon">
              <i className="fas fa-heart"></i>
            </div>
            <h3 id="donate-thanks-title">Thank You for Your Donation!</h3>
            {thankYou.amount > 0 && (
              <p className="donate-thanks-amount">{formatINR(thankYou.amount)}</p>
            )}
            <p className="donate-thanks-text">
              Your kindness brings food, shelter and a smile to our elders and children. All of us at Universal Home are truly grateful. God bless you and your family. 🙏
            </p>
            <a
              className="donate-thanks-whatsapp"
              href={`https://wa.me/${WHATSAPP_NUMBER}?text=${whatsappText}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <i className="fab fa-whatsapp"></i> Share screenshot for receipt
            </a>
            <button type="button" className="donate-thanks-secondary" onClick={() => setThankYou(null)}>
              Close
            </button>
            {thankYou.app && (
              <p className="donate-thanks-note">
                Payment didn&apos;t go through? Close this and try again with another UPI app.
              </p>
            )}
          </div>
        </div>
      )}

      <Footer />
    </main>
  );
}
