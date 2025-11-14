import type { ReactNode } from 'react';
import Header from './Header';
import Footer from './Footer';

const Layout = ({ children }: { children: ReactNode }) => (
  <div className="layout-shell">
    <Header />
    <main>
      <div className="container">{children}</div>
    </main>
    <Footer />
  </div>
);

export default Layout;
