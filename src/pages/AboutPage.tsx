import React from 'react';
import { Instagram, Mail, MapPin, Phone, Clock } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { AUTHENTIC_MEDIA } from '../lib/constants';
import { SmartImage } from '../components/SmartImage';

const GALLERY_MOMENTS = [
  {
    src: AUTHENTIC_MEDIA.chickenShrimpBowls,
    alt: 'Overhead lineup of seasoned chicken broccoli bowls and sesame shrimp green bean meal prep bowls',
    caption: 'Weekly chicken & shrimp bowls',
  },
  {
    src: AUTHENTIC_MEDIA.buffaloChickenTrays,
    alt: 'Kraft meal prep trays of creamy shredded buffalo chicken topped with cheese',
    caption: 'Freshly portioned kitchen batch',
  },
  {
    src: AUTHENTIC_MEDIA.holidayDrinkPickupBags,
    alt: "Simply Kate's specialty iced shake next to branded kraft pickup bags",
    caption: 'Specialty drinks & pickup bags',
  },
  {
    src: AUTHENTIC_MEDIA.tastingBoatsCrate,
    alt: 'Lemon chicken, roasted broccoli, and rice tasting boats styled on a wooden crate',
    caption: 'Styled catering tasting boats',
  },
  {
    src: AUTHENTIC_MEDIA.kateServingGuest,
    alt: "Kate serving a guest at a Simply Kate's event table",
    caption: 'Live event hospitality',
  },
  {
    src: AUTHENTIC_MEDIA.kateChalkboardTable,
    alt: "Kate arranging tasting boats beside the Simply Kate's chalkboard",
    caption: 'Pop-up service table',
  },
  {
    src: AUTHENTIC_MEDIA.katePlatingStation,
    alt: 'Kate plating warm dishes beside fresh sliced lemons',
    caption: 'Freshly plated on site',
  },
  {
    src: AUTHENTIC_MEDIA.popupSetup,
    alt: "Simply Kate's outdoor pop-up booth with branded banners",
    caption: 'Community pop-up setup',
  },
];

export const AboutPage: React.FC = () => {
  const { siteConfig } = useAppData();

  return (
    <div>
      {/* Editorial Hero Split with Founder Portrait */}
      <section className="bg-hero-blush border-b border-[#EED9DF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-6 space-y-6">
              <p className="rule-hairline text-xs font-semibold text-[#4E632B]">
                About Simply Kate&apos;s
              </p>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold text-[#1B1718] leading-[1.04]">
                {siteConfig.businessName} — {siteConfig.tagline}
              </h1>
              <p className="text-base text-[#5C5255] leading-relaxed whitespace-pre-line max-w-xl">
                {siteConfig.aboutStory}
              </p>
              <div className="pt-2">
                <SmartImage
                  src={siteConfig.bannerLogoUrl || AUTHENTIC_MEDIA.logoIvoryBanner}
                  alt="Simply Kate's ivory brushstroke banner logo"
                  className="max-h-24 w-auto object-contain logo-multiply"
                  fallbackLabel={siteConfig.businessName}
                />
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-[32px] overflow-hidden border border-white/80 bg-[#1B1718] photo-frame aspect-[4/5] max-h-[540px] w-full">
                <SmartImage
                  src={AUTHENTIC_MEDIA.kateFounderPortrait}
                  alt="Kate smiling in front of a crowd beside her Simply Kate's tasting boat display"
                  className="w-full h-full object-cover object-[50%_70%]"
                  fallbackLabel="Kate — Simply Kate's LLC"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Authentic Moments Gallery — Charcoal Editorial Band */}
      <section className="bg-charcoal-editorial text-[#FAF5F3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-20">
          <div className="max-w-2xl mb-10">
            <p className="rule-hairline text-xs font-semibold text-[#F7B9CC] mb-2">
              In the Kitchen &amp; At Events
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white">
              Real food, real community moments
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {GALLERY_MOMENTS.map((item) => (
              <figure
                key={item.src}
                className="group relative rounded-3xl overflow-hidden border border-white/10 bg-[#262122] aspect-[4/3] photo-frame-dark"
              >
                <SmartImage
                  src={item.src}
                  alt={item.alt}
                  className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-300"
                  fallbackLabel={item.caption}
                />
                <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1B1718]/85 via-[#1B1718]/35 to-transparent px-5 pt-10 pb-4 text-xs font-medium text-[#FBF7F5]">
                  {item.caption}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* Business & Contact Details */}
      <section className="bg-paper-ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-20">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-6 surface-stationery border border-[#E8DCE0] rounded-3xl p-7 sm:p-9 space-y-5">
              <h2 className="font-display text-3xl font-semibold text-[#1B1718]">
                Business &amp; Contact Information
              </h2>
              <p className="text-sm text-[#625A5C]">
                Verified contact channels managed directly by Simply Kate&apos;s LLC.
              </p>

              <ul className="space-y-4 text-sm text-[#1B1718] pt-2">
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
                  <h3 className="font-sans text-xs font-semibold text-[#1B1718] mb-1.5">
                    Policies &amp; Notes
                  </h3>
                  <p className="text-sm text-[#625A5C] whitespace-pre-line leading-relaxed">
                    {siteConfig.policiesNote}
                  </p>
                </div>
              )}
            </div>

            <div className="md:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="rounded-3xl overflow-hidden border border-[#EBC8D3] bg-[#FDF3F5] photo-frame">
                <SmartImage
                  src={siteConfig.qrCardImageUrl || AUTHENTIC_MEDIA.pinkQrCard}
                  alt="Simply Kate's connect and pay QR code card"
                  className="w-full h-auto object-cover"
                  fallbackLabel="Connect QR Card"
                />
              </div>
              <div className="rounded-3xl overflow-hidden border border-[#E8DFE0] bg-white p-6 flex flex-col items-center justify-center text-center photo-frame">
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
      </section>
    </div>
  );
};
