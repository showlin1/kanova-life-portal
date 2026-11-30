import React, { useState, useEffect } from 'react';
import wixClient from '../wixClient';

export default function Footer() {
  const [footer, setFooter] = useState(() => wixClient.getDefaultFooterContent());

  useEffect(() => {
    let isMounted = true;
    wixClient.getFooterContent().then(data => {
      if (isMounted && data) {
        setFooter(data);
      }
    }).catch(() => {});
    return () => { isMounted = false; };
  }, []);

  const brand = footer?.brand;
  const locations = footer?.locations;
  const quickLinks = Array.isArray(footer?.quickLinks) ? footer.quickLinks : [];
  const certifications = Array.isArray(footer?.certifications) ? footer.certifications : [];

  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          {brand && (
            <>
              <a href="/" className="brand" style={{ marginBottom: '16px', display: 'inline-block' }}>
                <img
                  src={brand.imageUrl || '/images/logo-light.png'}
                  alt={brand.title || 'Kanova Life'}
                  className="brand-logo footer-logo"
                />
              </a>
              {brand.description && (
                <p style={{ maxWidth: '360px', lineHeight: 1.6, marginBottom: '16px' }}>
                  {brand.description}
                </p>
              )}
            </>
          )}
          {locations && (locations.title || locations.description) && (
            <p style={{ fontSize: '0.9rem', color: '#cbd5e1' }}>
              {locations.title && <strong>{locations.title}</strong>} {locations.description}
            </p>
          )}
        </div>

        <div>
          <h4>{footer?.quickLinksHeading || 'Quick Links'}</h4>
          <ul className="footer-links">
            {quickLinks.map((item, idx) => (
              <li key={item.id || idx}>
                <a href={item.linkUrl || '/'}>{item.title}</a>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4>{footer?.certificationsHeading || 'Certifications'}</h4>
          {certifications.map((item, idx) => (
            <p
              key={item.id || idx}
              style={idx < certifications.length - 1 ? { marginBottom: '8px' } : undefined}
            >
              {item.linkUrl ? (
                <a href={item.linkUrl} style={{ color: 'inherit', textDecoration: 'none' }}>
                  {item.title}
                </a>
              ) : (
                item.title
              )}
            </p>
          ))}
        </div>
      </div>
      {footer?.copyright && (
        <div className="container footer-bottom">
          <p>{footer.copyright}</p>
        </div>
      )}
    </footer>
  );
}
