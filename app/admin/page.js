'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import TopBar from '@/components/TopBar';

// Hosting platforms limit upload size (Vercel: ~4.5 MB), so big phone photos are shrunk in the browser first.
// The server then converts them to WebP anyway.
const MAX_DIRECT_UPLOAD = 3 * 1024 * 1024;

async function shrinkImage(file) {
  if (file.size <= MAX_DIRECT_UPLOAD || !file.type.startsWith('image/')) return file;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const scale = Math.min(1, 2560 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
    if (!blob) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
  } catch {
    return file;
  }
}

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState('heroSlides'); // heroSlides, gallerySlides, servicesSlides, singleImages
  const [mediaData, setMediaData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [password, setPassword] = useState('');
  const [authenticated, setAuthenticated] = useState(false);

  const [checkingSession, setCheckingSession] = useState(true);
  const [loggingIn, setLoggingIn] = useState(false);

  useEffect(() => {
    fetchMedia();
    // Stay logged in across page reloads while the server session is valid
    fetch('/api/admin/session')
      .then((res) => res.json())
      .then((data) => setAuthenticated(Boolean(data.authenticated)))
      .catch(() => {})
      .finally(() => setCheckingSession(false));
  }, []);

  // If the server says the session ended, go back to the login screen
  const handleUnauthorized = (res) => {
    if (res.status !== 401) return false;
    setAuthenticated(false);
    alert('Your session has ended. Please log in again.');
    return true;
  };

  const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' });
  const [pwStatus, setPwStatus] = useState({ type: '', text: '' });
  const [pwSaving, setPwSaving] = useState(false);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwForm.next.length < 8) {
      setPwStatus({ type: 'error', text: 'New password must be at least 8 characters.' });
      return;
    }
    if (pwForm.next !== pwForm.confirm) {
      setPwStatus({ type: 'error', text: 'The two new passwords do not match.' });
      return;
    }
    setPwSaving(true);
    setPwStatus({ type: '', text: '' });
    try {
      const res = await fetch('/api/admin/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: pwForm.current, newPassword: pwForm.next }),
      });
      if (handleUnauthorized(res)) return;
      const data = await res.json();
      if (res.ok && data.success) {
        setPwForm({ current: '', next: '', confirm: '' });
        setPwStatus({ type: 'success', text: 'Password changed. Use the new password next time you log in.' });
      } else {
        setPwStatus({ type: 'error', text: data.error || 'Could not change the password.' });
      }
    } catch {
      setPwStatus({ type: 'error', text: 'Could not reach the server. Please try again.' });
    } finally {
      setPwSaving(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/session', { method: 'DELETE' }).catch(() => {});
    setAuthenticated(false);
    setPassword('');
  };

  const fetchMedia = async () => {
    try {
      const res = await fetch('/api/media');
      const data = await res.json();
      setMediaData(data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching media', error);
      setLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoggingIn(true);
    try {
      const res = await fetch('/api/admin/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (res.ok && data.authenticated) {
        setAuthenticated(true);
        setPassword('');
      } else {
        alert(data.error || 'Incorrect Password');
      }
    } catch (error) {
      alert('Could not reach the server. Please try again.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleDragEnd = async (result, sectionKey) => {
    if (!result.destination) return;

    const items = Array.from(mediaData[sectionKey]);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);

    const updatedItems = items.map((item, index) => ({
      ...item,
      order: index,
    }));

    setMediaData((prev) => ({ ...prev, [sectionKey]: updatedItems }));

    try {
      const res = await fetch('/api/media', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'REORDER', section: sectionKey, payload: updatedItems }),
      });
      handleUnauthorized(res);
    } catch (error) {
      console.error('Failed to save order', error);
    }
  };

  const handleFileUpload = async (e, sectionKey, replaceId) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('image', await shrinkImage(file));
    formData.append('section', sectionKey);
    if (replaceId) formData.append('replaceId', replaceId);

    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      if (handleUnauthorized(res)) return;
      const data = await res.json();
      if (data.success) {
        setMediaData((prev) => ({ ...prev, [sectionKey]: data.data }));
      } else {
        alert(data.error || 'Upload failed');
      }
    } catch (error) {
      console.error('Upload Error', error);
      alert('Upload failed');
    } finally {
      setUploading(false);
      e.target.value = ''; // Reset input
    }
  };

  const GALLERY_CATEGORIES = ['care', 'dining', 'facilities', 'recreation'];

  // Change a title or category locally while typing
  const editItemLocal = (sectionKey, id, changes) => {
    setMediaData((prev) => ({
      ...prev,
      [sectionKey]: prev[sectionKey].map((item) => (item.id === id ? { ...item, ...changes } : item)),
    }));
  };

  // Save a title or category to the server
  const saveItem = async (sectionKey, id, changes) => {
    try {
      const res = await fetch('/api/media', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'UPDATE_ITEM', section: sectionKey, payload: { id, ...changes } }),
      });
      if (handleUnauthorized(res)) return;
      const data = await res.json();
      if (data.success) {
        setMediaData((prev) => ({ ...prev, [sectionKey]: data.data }));
      } else {
        alert(data.error || 'Could not save');
      }
    } catch (error) {
      console.error('Save Error', error);
      alert('Could not save. Please try again.');
    }
  };

  const handleDelete = async (id, sectionKey) => {
    if (!confirm('Are you sure you want to delete this image?')) return;

    try {
      const res = await fetch('/api/media', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'DELETE', section: sectionKey, payload: { id } }),
      });
      if (handleUnauthorized(res)) return;
      const data = await res.json();
      if (data.success) {
        setMediaData((prev) => ({ ...prev, [sectionKey]: data.data }));
      }
    } catch (error) {
      console.error('Delete Error', error);
    }
  };

  const renderDraggableList = (sectionKey, title, desc) => {
    const items = mediaData[sectionKey] || [];
    return (
      <div style={{ padding: '2rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <div>
            <h2 style={{ color: 'var(--primary)', marginBottom: '0.5rem' }}>{title}</h2>
            <p style={{ color: 'var(--gray-600)' }}>{desc}</p>
          </div>
          <div style={{ position: 'relative' }}>
            <input 
              type="file" 
              accept="image/*" 
              onChange={(e) => handleFileUpload(e, sectionKey)} 
              style={{ display: 'none' }} 
              id={`upload-${sectionKey}`}
            />
            <label htmlFor={`upload-${sectionKey}`} className="btn btn-primary" style={{ cursor: 'pointer' }}>
              {uploading ? <><i className="fas fa-spinner fa-spin"></i> Uploading...</> : <><i className="fas fa-upload"></i> Upload</>}
            </label>
          </div>
        </div>

        <DragDropContext onDragEnd={(result) => handleDragEnd(result, sectionKey)}>
          <Droppable droppableId={sectionKey}>
            {(provided) => (
              <div 
                {...provided.droppableProps} 
                ref={provided.innerRef}
                style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
              >
                {items.map((item, index) => (
                  <Draggable key={item.id} draggableId={item.id} index={index}>
                    {(provided, snapshot) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.draggableProps}
                        {...provided.dragHandleProps}
                        style={{
                          ...provided.draggableProps.style,
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          background: 'white',
                          padding: '1rem',
                          borderRadius: '12px',
                          boxShadow: snapshot.isDragging ? 'var(--shadow-lg)' : 'var(--shadow-sm)',
                          border: '1px solid var(--gray-200)',
                          gap: '1rem',
                        }}
                      >
                        <div style={{ color: 'var(--gray-600)', cursor: 'grab' }}>
                          <i className="fas fa-grip-lines"></i>
                        </div>
                        <img 
                          src={item.image} 
                          alt="Thumbnail" 
                          style={{ width: '100px', height: '70px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #eee' }} 
                        />
                        <div style={{ flex: '1 1 200px' }}>
                          {sectionKey === 'heroSlides' ? (
                            <strong>{`Slide ${index + 1}`}</strong>
                          ) : (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                              <input
                                type="text"
                                className="form-input"
                                placeholder={sectionKey === 'servicesSlides' ? 'Service name (shown on the card)' : 'Photo title (shown in the gallery)'}
                                value={item.title || ''}
                                maxLength={100}
                                onChange={(e) => editItemLocal(sectionKey, item.id, { title: e.target.value })}
                                onBlur={(e) => saveItem(sectionKey, item.id, { title: e.target.value })}
                                onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                                style={{ flex: '1 1 180px', minWidth: 0, padding: '0.5rem 0.75rem' }}
                                aria-label="Title"
                              />
                              {sectionKey === 'gallerySlides' && (
                                <select
                                  className="form-input"
                                  value={GALLERY_CATEGORIES.includes(item.category) ? item.category : ''}
                                  onChange={(e) => {
                                    editItemLocal(sectionKey, item.id, { category: e.target.value });
                                    saveItem(sectionKey, item.id, { category: e.target.value });
                                  }}
                                  style={{ flex: '0 0 auto', padding: '0.5rem 0.75rem', textTransform: 'capitalize' }}
                                  aria-label="Gallery category"
                                >
                                  <option value="" disabled>Category</option>
                                  {GALLERY_CATEGORIES.map((cat) => (
                                    <option key={cat} value={cat}>{cat}</option>
                                  ))}
                                </select>
                              )}
                            </div>
                          )}
                          {!item.title && sectionKey !== 'heroSlides' && (
                            <p style={{ fontSize: '0.8rem', color: '#d97706', margin: '0.35rem 0 0' }}>Add a title so visitors (and Google) know what this photo shows.</p>
                          )}
                        </div>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleFileUpload(e, sectionKey, item.id)}
                          style={{ display: 'none' }}
                          id={`replace-${sectionKey}-${item.id}`}
                        />
                        <label
                          htmlFor={`replace-${sectionKey}-${item.id}`}
                          style={{ background: 'var(--primary)', color: 'white', padding: '0.5rem 1rem', borderRadius: '8px', cursor: uploading ? 'wait' : 'pointer', opacity: uploading ? 0.6 : 1, pointerEvents: uploading ? 'none' : 'auto' }}
                        >
                          <i className="fas fa-sync-alt"></i> Replace
                        </label>
                        <button
                          onClick={() => handleDelete(item.id, sectionKey)}
                          style={{ background: '#ef4444', color: 'white', padding: '0.5rem 1rem', borderRadius: '8px', border: 'none', cursor: 'pointer' }}
                        >
                          <i className="fas fa-trash"></i> Delete
                        </button>
                      </div>
                    )}
                  </Draggable>
                ))}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </DragDropContext>
      </div>
    );
  };

  const renderSingleImageUploader = (sectionKey, title, currentImage) => {
    return (
      <div style={{ background: 'white', padding: '1.5rem', borderRadius: '12px', border: '1px solid var(--gray-200)', marginBottom: '1.5rem' }}>
        <h3 style={{ marginBottom: '1rem' }}>{title}</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2rem', alignItems: 'flex-start' }}>
          <img src={currentImage} alt="Current" style={{ width: '200px', height: '140px', objectFit: 'cover', borderRadius: '8px', border: '2px dashed var(--gray-300)' }} />
          <div>
            <p style={{ color: 'var(--gray-600)', marginBottom: '1rem' }}>Upload a new image to replace the current photo in this section.</p>
            <input 
              type="file" 
              accept="image/*" 
              onChange={(e) => handleFileUpload(e, sectionKey)} 
              style={{ display: 'none' }} 
              id={`upload-${sectionKey}`}
            />
            <label htmlFor={`upload-${sectionKey}`} className="btn btn-primary" style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
              {uploading ? <><i className="fas fa-spinner fa-spin"></i> Uploading...</> : <><i className="fas fa-upload"></i> Replace Image</>}
            </label>
          </div>
        </div>
      </div>
    );
  };

  if (checkingSession) return <div style={{ padding: '2rem', textAlign: 'center' }}>Loading...</div>;

  if (!authenticated) {
    return (
      <main style={{ minHeight: '100vh', background: 'var(--light-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ background: 'white', padding: '3rem', borderRadius: '16px', boxShadow: 'var(--shadow-lg)', textAlign: 'center' }}>
          <h2 style={{ color: 'var(--primary)', marginBottom: '1.5rem' }}>Admin Access</h2>
          <form onSubmit={handleLogin}>
            <input 
              type="password" 
              placeholder="Enter Password"
              className="form-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{ marginBottom: '1rem', width: '250px' }}
            />
            <br />
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loggingIn}>
              {loggingIn ? 'Checking...' : 'Login'}
            </button>
          </form>
        </div>
      </main>
    );
  }

  if (loading || !mediaData) return <div style={{ padding: '2rem', textAlign: 'center' }}>Loading Admin Panel...</div>;

  return (
    <main style={{ minHeight: '100vh', background: 'var(--light-bg)' }}>
      <TopBar />
      <div style={{ background: 'white', padding: '1rem 0', borderBottom: '1px solid var(--gray-200)', boxShadow: 'var(--shadow-sm)' }}>
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h1 style={{ color: 'var(--primary)', fontSize: '1.5rem', margin: 0 }}>Dashboard</h1>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <Link href="/" className="btn btn-outline" style={{ padding: '0.5rem 1rem' }}><i className="fas fa-home"></i> Back to Site</Link>
            <button type="button" onClick={handleLogout} className="btn btn-outline" style={{ padding: '0.5rem 1rem' }}><i className="fas fa-sign-out-alt"></i> Logout</button>
          </div>
        </div>
      </div>

      <div className="container" style={{ display: 'flex', flexWrap: 'wrap', marginTop: '2rem', gap: '2rem', alignItems: 'flex-start' }}>
        
        {/* Left Sidebar Menu */}
        <div style={{ flex: '1 1 250px', maxWidth: '300px', background: 'white', borderRadius: '12px', boxShadow: 'var(--shadow-sm)', overflow: 'hidden' }}>
          <div style={{ padding: '1.5rem 1rem', background: 'var(--dark)', color: 'white' }}>
            <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Sections</h3>
          </div>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            <li 
              style={{ padding: '1rem 1.5rem', cursor: 'pointer', borderBottom: '1px solid var(--gray-100)', background: activeTab === 'heroSlides' ? 'var(--primary-light)' : 'white', fontWeight: activeTab === 'heroSlides' ? 'bold' : 'normal', color: activeTab === 'heroSlides' ? 'var(--primary)' : 'inherit' }}
              onClick={() => setActiveTab('heroSlides')}
            >
              <i className="fas fa-images" style={{ width: '24px' }}></i> Hero Slider
            </li>
            <li 
              style={{ padding: '1rem 1.5rem', cursor: 'pointer', borderBottom: '1px solid var(--gray-100)', background: activeTab === 'gallerySlides' ? 'var(--primary-light)' : 'white', fontWeight: activeTab === 'gallerySlides' ? 'bold' : 'normal', color: activeTab === 'gallerySlides' ? 'var(--primary)' : 'inherit' }}
              onClick={() => setActiveTab('gallerySlides')}
            >
              <i className="fas fa-photo-video" style={{ width: '24px' }}></i> Gallery Images
            </li>
            <li 
              style={{ padding: '1rem 1.5rem', cursor: 'pointer', borderBottom: '1px solid var(--gray-100)', background: activeTab === 'servicesSlides' ? 'var(--primary-light)' : 'white', fontWeight: activeTab === 'servicesSlides' ? 'bold' : 'normal', color: activeTab === 'servicesSlides' ? 'var(--primary)' : 'inherit' }}
              onClick={() => setActiveTab('servicesSlides')}
            >
              <i className="fas fa-hand-holding-heart" style={{ width: '24px' }}></i> Services Cards
            </li>
            <li 
              style={{ padding: '1rem 1.5rem', cursor: 'pointer', borderBottom: '1px solid var(--gray-100)', background: activeTab === 'singleImages' ? 'var(--primary-light)' : 'white', fontWeight: activeTab === 'singleImages' ? 'bold' : 'normal', color: activeTab === 'singleImages' ? 'var(--primary)' : 'inherit' }}
              onClick={() => setActiveTab('singleImages')}
            >
              <i className="fas fa-image" style={{ width: '24px' }}></i> Page Section Images
            </li>
            <li 
              style={{ padding: '1rem 1.5rem', cursor: 'pointer', background: activeTab === 'password' ? 'var(--primary-light)' : 'white', fontWeight: activeTab === 'password' ? 'bold' : 'normal', color: activeTab === 'password' ? 'var(--primary)' : 'inherit' }}
              onClick={() => setActiveTab('password')}
            >
              <i className="fas fa-key" style={{ width: '24px' }}></i> Change Password
            </li>
          </ul>
        </div>

        {/* Main Content Area */}
        <div style={{ flex: '2 1 400px', background: 'white', borderRadius: '12px', boxShadow: 'var(--shadow-sm)', minHeight: '600px', maxWidth: '100%' }}>
          {activeTab === 'heroSlides' && renderDraggableList('heroSlides', 'Hero Slider Images', 'Manage the scrolling images at the top of the homepage.')}
          {activeTab === 'gallerySlides' && renderDraggableList('gallerySlides', 'Gallery Section Images', 'Manage all photos shown in the Life at Universal Home grid.')}
          {activeTab === 'servicesSlides' && renderDraggableList('servicesSlides', 'Services Cards', 'Manage the images used for the main care service cards.')}
          
          {activeTab === 'password' && (
            <div style={{ padding: '2rem', maxWidth: '420px' }}>
              <h2 style={{ color: 'var(--primary)', marginBottom: '0.5rem' }}>Change Password</h2>
              <p style={{ color: 'var(--gray-600)', marginBottom: '1.5rem' }}>Choose a new password for this admin panel. Use at least 8 characters and keep it safe.</p>
              <form onSubmit={handleChangePassword}>
                {[
                  { key: 'current', label: 'Current password', auto: 'current-password' },
                  { key: 'next', label: 'New password', auto: 'new-password' },
                  { key: 'confirm', label: 'Type the new password again', auto: 'new-password' },
                ].map((field) => (
                  <label key={field.key} style={{ display: 'block', marginBottom: '1rem', fontWeight: 600, color: 'var(--dark)' }}>
                    {field.label}
                    <input
                      type="password"
                      className="form-input"
                      autoComplete={field.auto}
                      value={pwForm[field.key]}
                      onChange={(e) => setPwForm((prev) => ({ ...prev, [field.key]: e.target.value }))}
                      required
                      style={{ display: 'block', width: '100%', marginTop: '0.4rem' }}
                    />
                  </label>
                ))}
                {pwStatus.text && (
                  <p style={{ color: pwStatus.type === 'success' ? '#15803d' : '#dc2626', marginBottom: '1rem' }}>{pwStatus.text}</p>
                )}
                <button type="submit" className="btn btn-primary" disabled={pwSaving}>
                  {pwSaving ? 'Saving...' : 'Change Password'}
                </button>
              </form>
            </div>
          )}

          {activeTab === 'singleImages' && (
            <div style={{ padding: '2rem' }}>
              <h2 style={{ color: 'var(--primary)', marginBottom: '1.5rem' }}>Page Section Images</h2>
              {renderSingleImageUploader('aboutImage', 'About Us Section Image', mediaData.aboutImage)}
              {renderSingleImageUploader('bedsImage', 'Beds & Hygiene Image', mediaData.bedsImage)}
              {renderSingleImageUploader('foodImage', 'Food & Nutrition Image', mediaData.foodImage)}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
