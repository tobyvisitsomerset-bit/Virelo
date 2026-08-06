import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Logo } from '../components/Logo.tsx';
import { Button } from '../components/Button.tsx';
import { Container } from '../components/Container.tsx';

const navLinks = [
  { to: '/features', label: 'Features' },
  { to: '/pricing', label: 'Pricing' },
  { to: '/about', label: 'About' },
  { to: '/faq', label: 'FAQ' },
  { to: '/contact', label: 'Contact' },
];

function navLinkClass(isActive: boolean) {
  return `text-sm font-medium transition-colors ${isActive ? 'text-brand-500' : 'text-ink-600 hover:text-ink-900'}`;
}

export function PublicLayout() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-ink-100 bg-white/90 backdrop-blur">
        <Container className="flex h-16 items-center justify-between">
          <Link to="/" onClick={() => setMenuOpen(false)}>
            <Logo />
          </Link>

          <nav className="hidden items-center gap-8 md:flex">
            {navLinks.map((link) => (
              <NavLink key={link.to} to={link.to} className={({ isActive }) => navLinkClass(isActive)}>
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <Button to="/login" variant="ghost" size="md">
              Log in
            </Button>
            <Button to="/request-access" variant="primary" size="md">
              Request access
            </Button>
          </div>

          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-ink-200 md:hidden"
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span className="sr-only">Menu</span>
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2}>
              {menuOpen ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </Container>

        {menuOpen && (
          <div className="border-t border-ink-100 bg-white md:hidden">
            <Container className="flex flex-col gap-1 py-3">
              {navLinks.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) => `rounded-lg px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-brand-50 text-brand-600' : 'text-ink-700 hover:bg-ink-50'}`}
                >
                  {link.label}
                </NavLink>
              ))}
              <div className="mt-2 flex flex-col gap-2 px-3">
                <Button to="/login" variant="ghost" size="md">
                  Log in
                </Button>
                <Button to="/request-access" variant="primary" size="md">
                  Request access
                </Button>
              </div>
            </Container>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-ink-100 bg-ink-900 text-ink-200">
        <Container className="grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Logo variant="light" />
            <p className="mt-4 max-w-xs text-sm text-ink-400">
              The business operations platform for audits, analytics, CRM, tasks, and the AI tools that tie them together.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white">Product</h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link to="/features" className="hover:text-white">Features</Link></li>
              <li><Link to="/pricing" className="hover:text-white">Pricing</Link></li>
              <li><Link to="/request-access" className="hover:text-white">Request access</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white">Company</h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link to="/about" className="hover:text-white">About</Link></li>
              <li><Link to="/contact" className="hover:text-white">Contact</Link></li>
              <li><Link to="/faq" className="hover:text-white">FAQ</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white">Account</h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link to="/login" className="hover:text-white">Log in</Link></li>
              <li><Link to="/request-access" className="hover:text-white">Request access</Link></li>
            </ul>
          </div>
        </Container>

        <div className="border-t border-ink-800 py-6">
          <Container className="flex flex-col items-center justify-between gap-3 text-xs text-ink-500 sm:flex-row">
            <p>&copy; {new Date().getFullYear()} Virelo. All rights reserved.</p>
            <p>Built for teams who run their whole business in one place.</p>
          </Container>
        </div>
      </footer>
    </div>
  );
}
