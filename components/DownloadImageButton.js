'use client';

/**
 * Derive a clean filename for downloading an image from a gallery or service card.
 */
function buildDownloadFilename(title, imageUrl) {
  const cleanTitle = (title || 'universal-home-image')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'universal-home-image';

  const match = typeof imageUrl === 'string' ? imageUrl.match(/\.([a-z0-9]+)(?:[?#]|$)/i) : null;
  const ext = match ? match[1].toLowerCase() : 'png';
  return `${cleanTitle}.${ext}`;
}

/**
 * Anchor-based download button for gallery and service card images.
 */
export default function DownloadImageButton({ imageUrl, title }) {
  if (!imageUrl) return null;

  const filename = buildDownloadFilename(title, imageUrl);

  return (
    <a
      href={imageUrl}
      download={filename}
      title={`Download ${title || 'image'}`}
      aria-label={`Download ${title || 'image'}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.4rem',
        padding: '0.4rem 0.85rem',
        borderRadius: '20px',
        border: '1px solid var(--primary)',
        background: 'var(--primary-light)',
        color: 'var(--primary)',
        fontSize: '0.82rem',
        fontWeight: 600,
        textDecoration: 'none',
        cursor: 'pointer',
        transition: 'all 0.2s ease',
      }}
    >
      <i className="fas fa-download" aria-hidden="true"></i>
      <span>Download</span>
    </a>
  );
}
