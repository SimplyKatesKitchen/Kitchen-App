import React from 'react';
import type { RoutePath } from '../types';

interface NotFoundPageProps {
  navigate: (route: RoutePath) => void;
}

export const NotFoundPage: React.FC<NotFoundPageProps> = ({ navigate }) => (
  <div className="max-w-lg mx-auto px-4 py-20 text-center">
    <div className="bg-white border border-[#E8DFE0] rounded-3xl p-10">
      <p className="text-xs font-semibold text-[#C91852] mb-2">404</p>
      <h1 className="font-display text-4xl font-semibold text-[#1F1D1E] mb-3">
        Page not found
      </h1>
      <p className="text-sm text-[#625A5C] leading-relaxed mb-7">
        We couldn&apos;t find that view. Head back to explore Simply
        Kate&apos;s weekly menu, upcoming events, and catering inquiries.
      </p>
      <button
        type="button"
        onClick={() => navigate('home')}
        className="min-h-[44px] px-7 rounded-full bg-[#1F1D1E] text-white text-sm font-semibold hover:bg-[#3A3537] transition-colors"
      >
        Return Home
      </button>
    </div>
  </div>
);
