import { useCallback, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
} from '@vis.gl/react-google-maps';
import { Clock, MapPin, MessageCircle, Navigation, Phone } from 'lucide-react';
import type { IstStatus, RestaurantSettings } from '../types/restaurant.ts';
import {
  format12Hour,
  formatWhatsappDisplay,
  normalizeWhatsappNumber,
} from '../lib/validation.ts';

interface LocationSectionProps {
  settings: RestaurantSettings;
  istStatus: IstStatus;
  mapsQuotaExceeded: boolean;
}

const RESTAURANT_POSITION = {
  lat: 14.4345737,
  lng: 79.9946279,
};

const DIRECTIONS_URL =
  'https://www.google.com/maps/place/Guma+Gumalu+Authentic+Restaurant/@14.4345737,79.9946279,17z/data=!4m6!3m5!1s0x3a4c8de4635bb3d1:0x38d96fa88d175b93!8m2!3d14.4345737!4d79.9946279!16s%2Fg%2F11v3_nellore';

function RestaurantPinMarker({
  restaurantName,
  address,
}: {
  restaurantName: string;
  address: string;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [infoOpen, setInfoOpen] = useState(true);

  const handleOpen = useCallback(() => setInfoOpen(true), []);
  const handleClose = useCallback(() => setInfoOpen(false), []);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={RESTAURANT_POSITION}
        onClick={handleOpen}
        title={restaurantName}
      >
        <Pin background="#F57C00" borderColor="#30251E" glyphColor="#FFF8ED" scale={1.2} />
      </AdvancedMarker>

      {infoOpen && marker && (
        <InfoWindow anchor={marker} maxWidth={250} onCloseClick={handleClose}>
          <div className="p-1 text-[#30251E]">
            <p className="font-bold text-sm">{restaurantName}</p>
            <p className="text-xs text-[#30251E]/80 mt-1 leading-snug">{address}</p>
            <a
              href={DIRECTIONS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block mt-2 text-xs font-semibold text-[#D96500] underline"
            >
              Open in Google Maps
            </a>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

export function LocationSection({
  settings,
  istStatus,
  mapsQuotaExceeded,
}: LocationSectionProps) {
  const mapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  const telHref = `tel:${settings.phone.replace(/\s+/g, '')}`;
  const waDigits = normalizeWhatsappNumber(settings.whatsappNumber);
  const waEnabled = settings.whatsappNotificationsEnabled && waDigits.length >= 10;
  const waHref = waEnabled ? `https://wa.me/${waDigits}` : '';

  return (
    <section id="contact" className="py-16 sm:py-24 bg-[#FFF8ED]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold tracking-wide text-[#D96500] mb-2">
            Visit &amp; Contact
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#30251E] [text-wrap:balance]">
            Find Us in Harinathpuram, Nellore
          </h2>
          <p className="mt-2 text-base text-[#30251E]/75">
            Conveniently located near Narayana Engineering College on Muthukur Road for family dining and quick takeaway pickup.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Contact Details Card */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-[#30251E]/10 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-6">
              {/* Live IST Open/Closed Indicator */}
              <div className="pb-5 border-b border-[#30251E]/10">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#30251E]">
                    <Clock className="w-4 h-4 text-[#F57C00]" />
                    <span>Operating Hours (IST)</span>
                  </span>
                  <span
                    className={`text-xs font-bold px-2.5 py-1 rounded-md ${
                      istStatus.isOpen
                        ? 'bg-emerald-50 text-[#2E7D32]'
                        : 'bg-red-50 text-[#C62828]'
                    }`}
                  >
                    {istStatus.statusLabel}
                  </span>
                </div>
                <p className="mt-2 font-mono tabular-nums text-lg font-bold text-[#30251E]">
                  {format12Hour(settings.openTimeIst)} – {format12Hour(settings.closeTimeIst)}
                </p>
                <p className="text-xs text-[#30251E]/65 mt-0.5">{istStatus.nextNote}</p>
              </div>

              {/* Address */}
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#F57C00] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-xs font-semibold text-[#30251E]/60">Restaurant Address</h3>
                  <p className="text-sm text-[#30251E] leading-relaxed mt-1">{settings.address}</p>
                </div>
              </div>

              {/* Phone & WhatsApp */}
              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-[#F57C00] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-xs font-semibold text-[#30251E]/60">
                    {waEnabled ? 'Phone & WhatsApp' : 'Phone'}
                  </h3>
                  <p className="font-mono tabular-nums text-base font-bold text-[#30251E] mt-1">
                    {settings.phone}
                  </p>
                  {waEnabled &&
                    formatWhatsappDisplay(settings.whatsappNumber).replace(/\s+/g, '') !==
                      settings.phone.replace(/\s+/g, '') && (
                      <p className="font-mono tabular-nums text-sm font-semibold text-[#2E7D32] mt-0.5">
                        WhatsApp: {formatWhatsappDisplay(settings.whatsappNumber)}
                      </p>
                    )}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-4 border-t border-[#30251E]/10 flex flex-wrap gap-3">
              <a
                href={DIRECTIONS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#F57C00] hover:bg-[#D96500] text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <Navigation className="w-4 h-4" />
                <span>Get Directions</span>
              </a>

              <a
                href={telHref}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-[#30251E]/15 hover:bg-[#F7EFE2] text-[#30251E] text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <Phone className="w-4 h-4" />
                <span>Call Now</span>
              </a>

              {waEnabled && (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#30251E] hover:bg-[#1E1612] text-[#FFF8ED] text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4 text-[#25D366]" />
                  <span>WhatsApp</span>
                </a>
              )}
            </div>
          </div>

          {/* Interactive Google Map */}
          <div className="lg:col-span-7 rounded-2xl overflow-hidden border border-[#30251E]/10 bg-[#F7EFE2] h-[380px] lg:h-[440px] relative">
            {mapsApiKey && !mapsQuotaExceeded ? (
              <APIProvider
                apiKey={mapsApiKey}
                libraries={['marker']}
                language="en"
                region="IN"
              >
                <GoogleMap
                  mapId="DEMO_MAP_ID"
                  defaultCenter={RESTAURANT_POSITION}
                  defaultZoom={16}
                  gestureHandling="cooperative"
                  internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                  style={{ width: '100%', height: '100%' }}
                >
                  <RestaurantPinMarker
                    restaurantName={settings.restaurantName}
                    address={settings.address}
                  />
                </GoogleMap>
              </APIProvider>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
                <MapPin className="w-10 h-10 text-[#F57C00] mb-3" />
                <h3 className="font-display text-xl font-bold text-[#30251E]">
                  {settings.restaurantName}
                </h3>
                <p className="text-sm text-[#30251E]/75 max-w-md mt-2">{settings.address}</p>
                <a
                  href={DIRECTIONS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F57C00] text-white text-sm font-semibold"
                >
                  <Navigation className="w-4 h-4" />
                  <span>Open Location in Google Maps</span>
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
