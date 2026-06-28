'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { NAV_LINKS } from '@/lib/landing-constants';
import { Button } from './button';
import { Menu, X } from 'lucide-react';
import { ModeToggle } from '@/components/mode-toggle';

export const Header: React.FC = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          {/* Logo */}
          <Link href="/" className="flex-shrink-0 flex items-center">
            <span className="text-2xl font-bold text-slate-900 tracking-tight">INSTITUTE</span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex space-x-8">
            {NAV_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="text-slate-600 hover:text-slate-900 font-medium transition-colors"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* CTA Button */}
          <div className="hidden md:flex items-center gap-4">
            <Link
              href="/api-docs"
              className="border-l border-slate-200 pl-4 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400 transition-colors hover:text-slate-900"
            >
              API
            </Link>
            <ModeToggle />
            <Button href="/sign-in" variant="outline" className="px-5 py-2 text-sm border-slate-300 hover:border-slate-900">
              Log In
            </Button>
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center">
            <button
              aria-label={isMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={isMenuOpen}
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="text-slate-600 hover:text-slate-900 focus:outline-none"
            >
              {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isMenuOpen && (
        <div className="md:hidden bg-white border-t border-slate-100 absolute w-full shadow-lg">
          <div className="px-4 pt-2 pb-6 space-y-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="block px-3 py-3 text-base font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-md"
                onClick={() => setIsMenuOpen(false)}
              >
                {link.label}
              </a>
            ))}
            <Link
              href="/api-docs"
              className="block px-3 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400 hover:text-slate-900 hover:bg-slate-50 rounded-md"
              onClick={() => setIsMenuOpen(false)}
            >
              API Docs
            </Link>
            <div className="pt-4">
              <Button href="/sign-in" variant="outline" className="w-full justify-center">
                Log In
              </Button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
