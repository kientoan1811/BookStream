const footerData = {
  company: ['About Us', 'Careers', 'Blog'],
  support: ['Help Center', 'Contact Us', 'Shipping & Returns'],
  legal: ['Privacy Policy', 'Terms of Service', 'Cookie Policy'],
};

const Footer = () => (
  <footer className="footer">
    <div className="container">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: 18 }}>BookStream</div>
          <p style={{ color: '#6b7085' }}>
            Discover great reads, curated collections, and personalized recommendations every day.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 14 }}>
          {['Twitter', 'Facebook', 'Instagram', 'LinkedIn'].map((label) => (
            <span key={label} style={{ fontSize: 14, color: '#475569' }}>{label}</span>
          ))}
        </div>
      </div>

      <div className="footer-columns">
        {Object.entries(footerData).map(([title, links]) => (
          <div key={title}>
            <h4>{title.charAt(0).toUpperCase() + title.slice(1)}</h4>
            <ul>
              {links.map((link) => (
                <li key={link}>{link}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <p style={{ color: '#94a3b8', marginTop: 32 }}>(c) 2025 BookStream. All rights reserved.</p>
    </div>
  </footer>
);

export default Footer;
