'use client';

import { useEffect, useState } from 'react';
import TopBar from '@/components/TopBar';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Image from 'next/image';
import './donate.css';

const UPI_ID = '202610PRTv0mWpqoL4npstqrsbrp@cbin';

const WHATSAPP_NUMBER = '919398861612';

const BANK_DETAILS = [
  { label: 'Account Name', value: 'UNIVERSAL ORPHANAGE AND OLD AGE HOME' },
  { label: 'Account Number', value: '4163746690', copy: true },
  { label: 'IFSC Code', value: 'CBIN0280814', copy: true },
  { label: 'Bank Name', value: 'Central Bank of India' },
  { label: 'Branch', value: 'Secunderabad' },
];

const PRESET_AMOUNTS = [500, 1000, 2000, 5000];

const formatINR = (n) => `₹${Number(n).toLocaleString('en-IN')}`;

export default function DonatePage() {
  const [selectedAmount, setSelectedAmount] = useState(1000);
  const [customAmount, setCustomAmount] = useState('');
  const [copiedKey, setCopiedKey] = useState('');
  const [thankYou, setThankYou] = useState(null);
  const [amountError, setAmountError] = useState('');
  const [donorName, setDonorName] = useState('');
  const [utr, setUtr] = useState('');

  const amount = customAmount ? Number(customAmount) : selectedAmount;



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

  // The QR pays the bank directly, so the website cannot see whether a payment went through.
  // The donor sends their proof (UPI reference / screenshot) on WhatsApp and the home confirms it.
  const utrValid = /^\d{12}$/.test(utr);
  const whatsappText = encodeURIComponent(
    [
      'Hello Universal Home, I have made a donation through your website.',
      donorName.trim() && `Name: ${donorName.trim()}`,
      thankYou?.amount > 0 && `Amount: ${formatINR(thankYou.amount)}`,
      utr && `UPI Ref / UTR No: ${utr}`,
      'Sharing the payment screenshot. Please confirm and send the receipt.',
    ]
      .filter(Boolean)
      .join('\n')
  );

  const openConfirm = () => {
    if (!amount || amount < 1) {
      setAmountError('Please choose or enter the amount you donated.');
      return;
    }
    setThankYou({ amount });
  };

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

              <ol className="donate-steps">
                <li><span>1</span> Scan the QR below with any UPI app</li>
                <li><span>2</span> Enter <strong>{amount ? formatINR(amount) : 'your amount'}</strong> in the app and pay</li>
                <li><span>3</span> Tap the button below and send us the payment screenshot for your receipt</li>
              </ol>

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
                Scan with any UPI app (GPay, PhonePe, Paytm, BHIM, etc.)
              </p>

              <div className="upi-id-box donate-upi-box">
                <span className="donate-upi-id">{UPI_ID}</span>
                <button type="button" className="donate-copy-btn" onClick={() => handleCopy('upi', UPI_ID)}>
                  {copiedKey === 'upi' ? 'Copied!' : 'Copy'}
                </button>
              </div>

              <button type="button" className="donate-done-btn" onClick={openConfirm}>
                <i className="fas fa-receipt"></i> Paid? Get your receipt
              </button>
              <p className="donate-done-hint">Not paid yet? Complete the payment in your UPI app first.</p>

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
              <i className="fas fa-receipt"></i>
            </div>
            <h3 id="donate-thanks-title">Get Your Donation Receipt</h3>
            {thankYou.amount > 0 && (
              <p className="donate-thanks-amount">{formatINR(thankYou.amount)}</p>
            )}
            <p className="donate-thanks-text">
              Send us your payment details on WhatsApp. Once we see the amount in our bank account, we will confirm and send your 80G receipt.
            </p>

            <div className="donate-proof">
              <label htmlFor="donor-name">Your name <small>(for the receipt)</small></label>
              <input
                id="donor-name"
                type="text"
                placeholder="Full name"
                value={donorName}
                onChange={(e) => setDonorName(e.target.value.slice(0, 80))}
                autoComplete="name"
              />
              <label htmlFor="donor-utr">UPI Ref / UTR No. <small>(optional)</small></label>
              <input
                id="donor-utr"
                type="text"
                inputMode="numeric"
                placeholder="12-digit number from your UPI app"
                value={utr}
                onChange={(e) => setUtr(e.target.value.replace(/[^\d]/g, '').slice(0, 12))}
                autoComplete="off"
              />
              {utr && !utrValid && <p className="donate-error">The UPI reference number has 12 digits.</p>}
              <p className="donate-proof-hint">
                <i className="fas fa-info-circle"></i> Find it in your UPI app&apos;s payment history (also called UPI Transaction ID).
              </p>
            </div>

            <a
              className="donate-thanks-whatsapp"
              href={`https://wa.me/${WHATSAPP_NUMBER}?text=${whatsappText}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <i className="fab fa-whatsapp"></i> Send details on WhatsApp
            </a>
            <p className="donate-thanks-note">Please attach your payment screenshot in the WhatsApp chat.</p>
            <button type="button" className="donate-thanks-secondary" onClick={() => setThankYou(null)}>
              I haven&apos;t paid yet
            </button>

          </div>
        </div>
      )}

      <Footer />
    </main>
  );
}
