import React from 'react';
import { Instagram, Mail, MapPin, Phone, Clock } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { AUTHENTIC_MEDIA } from '../lib/constants';
import { SmartImage } from '../components/SmartImage';

export const AboutPage: React.FC = () => {
  const { siteConfig } = useAppData();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16">
      <div className="max-w-3xl mb-12">
        <p className="text-xs font-semibold text-[#4E632B] mb-2">About Us</p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#1F1D1E] leading-[1.06]">
          {siteConfig.businessName} — {siteConfig.tagline}
        </h1>
        <p className="mt-5 text-base text-[#625A5C] leading-relaxed whitespace-pre-line">
          {siteConfig.aboutStory}
        </p>
      </div>

      {/* Ivory Banner Showcase */}
      <div className="rounded-3xl border border-[#E8DFE0] bg-[#FCF9F7] p-8 sm:p-12 mb-12 flex items-center justify-center">
        <SmartImage
          src={siteConfig.bannerLogoUrl || AUTHENTIC_MEDIA.logoIvoryBanner}
          alt="Simply Kate's ivory brushstroke banner logo"
          className="max-h-36 w-auto object-contain logo-multiply"
          fallbackLabel={siteConfig.businessName}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        <div className="md:col-span-6 bg-white border border-[#E8DFE0] rounded-3xl p-7 sm:p-9 space-y-5">
          <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
            Business &amp; Contact Information
          </h2>
          <p className="text-sm text-[#625A5C]">
            Verified contact channels managed directly by Simply Kate&apos;s LLC.
          </p>

          <ul className="space-y-4 text-sm text-[#1F1D1E] pt-2">
            {siteConfig.instagramUrl && (
              <li className="flex items-center gap-3">
                <Instagram className="w-4 h-4 text-[#C91852] shrink-0" />
                <a
                  href={siteConfig.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#C91852] transition-colors"
                >
                  Instagram: {siteConfig.instagramHandle || '@simplykates_'}
                </a>
              </li>
            )}
            {siteConfig.contactEmail && (
              <li className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-[#C91852] shrink-0" />
                <a
                  href={`mailto:${siteConfig.contactEmail}`}
                  className="hover:text-[#C91852] transition-colors"
                >
                  {siteConfig.contactEmail}
                </a>
              </li>
            )}
            {siteConfig.contactPhone && (
              <li className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-[#C91852] shrink-0" />
                <span>{siteConfig.contactPhone}</span>
              </li>
            )}
            {siteConfig.serviceArea && (
              <li className="flex items-center gap-3">
                <MapPin className="w-4 h-4 text-[#C91852] shrink-0" />
                <span>{siteConfig.serviceArea}</span>
              </li>
            )}
            {siteConfig.operatingHours && (
              <li className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-[#C91852] shrink-0 mt-0.5" />
                <span className="whitespace-pre-line">{siteConfig.operatingHours}</span>
              </li>
            )}
            {!siteConfig.contactEmail &&
              !siteConfig.contactPhone &&
              !siteConfig.serviceArea &&
              !siteConfig.operatingHours && (
                <li className="text-sm text-[#625A5C]">
                  Additional hours, service area, and direct contact info can be
                  added anytime by an administrator in Business Information.
                </li>
              )}
          </ul>

          {siteConfig.policiesNote && (
            <div className="pt-5 border-t border-[#E8DFE0]">
              <h3 className="font-sans text-xs font-semibold text-[#1F1D1E] mb-1.5">
                Policies &amp; Notes
              </h3>
              <p className="text-sm text-[#625A5C] whitespace-pre-line leading-relaxed">
                {siteConfig.policiesNote}
              </p>
            </div>
          )}
        </div>

        <div className="md:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="rounded-3xl overflow-hidden border border-[#EBC8D3] bg-[#FDF3F5]">
            <SmartImage
              src={siteConfig.qrCardImageUrl || AUTHENTIC_MEDIA.pinkQrCard}
              alt="Simply Kate's connect and pay QR code card"
              className="w-full h-auto object-cover"
              fallbackLabel="Connect QR Card"
            />
          </div>
          <div className="rounded-3xl overflow-hidden border border-[#E8DFE0] bg-white p-6 flex flex-col items-center justify-center text-center">
            <SmartImage
              src={siteConfig.botanicalQrImageUrl || AUTHENTIC_MEDIA.botanicalQr}
              alt="Simply Kate's botanical menu QR code"
              className="w-48 h-48 object-contain"
              fallbackLabel="Botanical QR"
            />
            <p className="mt-3 text-xs text-[#625A5C]">
              Scan to share Simply Kate&apos;s
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
