import { useState, type FormEvent } from 'react';
import { CheckCircle2, ExternalLink, Star, Utensils } from 'lucide-react';
import type { CustomerReview, RestaurantSettings } from '../types/restaurant.ts';

interface ReviewsAndAboutSectionProps {
  settings: RestaurantSettings;
  reviews: CustomerReview[];
}

function StarPicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <div>
      <span className="block text-xs font-semibold text-[#30251E] mb-1">{label}</span>
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            aria-label={`${label}: ${star} stars`}
            className="p-0.5 cursor-pointer"
          >
            <Star
              className={`w-5 h-5 ${
                star <= value ? 'fill-[#F57C00] text-[#F57C00]' : 'text-[#30251E]/25'
              }`}
            />
          </button>
        ))}
      </div>
    </div>
  );
}

export function ReviewsAndAboutSection({ settings, reviews }: ReviewsAndAboutSectionProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [overallRating, setOverallRating] = useState(5);
  const [foodQuality, setFoodQuality] = useState(5);
  const [serviceQuality, setServiceQuality] = useState(5);
  const [ambienceRating, setAmbienceRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedMsg, setSubmittedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setSubmittedMsg(null);
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: name,
          customerPhone: phone,
          overallRating,
          foodQuality,
          serviceQuality,
          ambienceRating,
          comment,
        }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setErrorMsg(data.error ?? 'Failed to submit feedback.');
      } else {
        setSubmittedMsg(
          data.message ?? 'Thank you for your feedback! Sent for management review.'
        );
        setName('');
        setPhone('');
        setComment('');
      }
    } catch {
      setErrorMsg('Network error submitting feedback.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* About Us Section */}
      <section id="about" className="py-16 sm:py-24 bg-[#FFF8ED]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 grid grid-cols-1 gap-4 min-h-[340px] lg:min-h-[440px]">
              <div className="relative rounded-2xl overflow-hidden border border-[#30251E]/10 min-h-[200px]">
                <img
                  src="/assets/aistudio/Screenshot_2026-12-17_164711_b3f2eeba.png"
                  alt="Guma Gumalu Authentic Restaurant booth seating and carved sandstone feature wall in Nellore"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="relative rounded-2xl overflow-hidden border border-[#30251E]/10 min-h-[180px]">
                <img
                  src="/assets/aistudio/image_fdcdcbe0.png"
                  alt="Guma Gumalu Authentic Restaurant family dining tables and entrance in Harinathpuram, Nellore"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-wide text-[#D96500] mb-2">
                About Us
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#30251E] [text-wrap:balance]">
                Warm Andhra Hospitality &amp; Authentic Culinary Craft
              </h2>
              <p className="mt-4 text-base text-[#30251E]/80 leading-relaxed">
                Situated along Muthukur Road in Harinathpuram near Narayana Engineering College,{' '}
                <strong>Guma Gumalu Authentic Restaurant</strong> is a welcoming gathering place for
                Nellore families, students, and food enthusiasts.
              </p>
              <p className="mt-3 text-base text-[#30251E]/80 leading-relaxed">
                Our kitchen honours time-tested Andhra and South Indian flavours alongside coastal
                seafood, comforting North Indian curries, and wok-tossed Indo-Chinese favourites. From
                signature Ulavacharu Chicken Biryani and Gongura specialities to freshly baked breads
                and crisp starters, every plate is cooked fresh to order with attentive hospitality.
              </p>

              <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-5 pt-6 border-t border-[#30251E]/10">
                <div>
                  <p className="font-display text-xl font-bold text-[#D96500]">Andhra Roots</p>
                  <p className="text-xs text-[#30251E]/75 mt-1">
                    Bold regional spices, Ulavacharu &amp; Gongura biryanis, and spicy vepudus.
                  </p>
                </div>
                <div>
                  <p className="font-display text-xl font-bold text-[#D96500]">Multi-Cuisine</p>
                  <p className="text-xs text-[#30251E]/75 mt-1">
                    South Indian, Biryani, Seafood, Chinese, and North Indian classics under one roof.
                  </p>
                </div>
                <div>
                  <p className="font-display text-xl font-bold text-[#D96500]">Family Comfort</p>
                  <p className="text-xs text-[#30251E]/75 mt-1">
                    Spacious dine-in seating, speedy takeaway, and convenient pickup pre-ordering.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Customer Reviews & Feedback Section */}
      <section id="reviews" className="py-16 sm:py-24 bg-[#F7EFE2] border-t border-[#30251E]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wide text-[#D96500] mb-2">
                Guest Voices
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#30251E] [text-wrap:balance]">
                Customer Reviews &amp; Dining Feedback
              </h2>
              <p className="mt-2 text-base text-[#30251E]/75">
                Rated approximately {settings.googleRatingText}/5 on Google Maps. Share your own dining experience or review us directly on Google.
              </p>
            </div>

            <a
              href={settings.googleReviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white border border-[#30251E]/15 hover:border-[#F57C00] text-sm font-semibold text-[#30251E] transition-colors whitespace-nowrap shrink-0"
            >
              <Star className="w-4 h-4 fill-[#FFC247] text-[#F57C00]" />
              <span>Review Us on Google</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#30251E]/55" />
            </a>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Approved Testimonials */}
            <div className="lg:col-span-7 space-y-4">
              {reviews.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#30251E]/10 p-8 text-center">
                  <Utensils className="w-8 h-8 text-[#F57C00] mx-auto mb-3 opacity-80" />
                  <h3 className="font-display text-xl font-bold text-[#30251E]">
                    Be the First Verified Guest Review Here
                  </h3>
                  <p className="mt-2 text-sm text-[#30251E]/75 max-w-md mx-auto">
                    We only publish authentic reviews submitted by real guests and approved by our management team. Share your experience using the form!
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {reviews.map((rev) => (
                    <article
                      key={rev.id}
                      className="bg-white rounded-2xl border border-[#30251E]/10 p-5 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <div className="flex items-center gap-0.5">
                            {Array.from({ length: rev.overallRating }).map((_, idx) => (
                              <Star
                                key={idx}
                                className="w-4 h-4 fill-[#F57C00] text-[#F57C00]"
                              />
                            ))}
                          </div>
                          <span className="font-mono tabular-nums text-xs text-[#30251E]/55">
                            {new Date(rev.createdAt).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                        </div>

                        <p className="text-sm text-[#30251E]/85 leading-relaxed">
                          “{rev.comment}”
                        </p>
                      </div>

                      <div className="pt-3 border-t border-[#30251E]/10 flex items-center justify-between text-xs text-[#30251E]/70">
                        <span className="font-semibold text-[#30251E]">{rev.customerName}</span>
                        <span className="font-mono tabular-nums">
                          Food {rev.foodQuality}/5 · Service {rev.serviceQuality}/5
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>

            {/* Right Feedback Form */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-[#30251E]/10 p-6 sm:p-7">
              <h3 className="font-display text-xl font-bold text-[#30251E] mb-1">
                Share Your Feedback
              </h3>
              <p className="text-xs text-[#30251E]/65 mb-5">
                Your honest feedback helps our kitchen and service team serve Nellore better.
              </p>

              {errorMsg && (
                <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-[#C62828]">
                  {errorMsg}
                </div>
              )}
              {submittedMsg && (
                <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-[#2E7D32] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{submittedMsg}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#30251E] mb-1">
                      Your Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Full name"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF8ED] border border-[#30251E]/15 text-sm focus:outline-none focus:ring-2 focus:ring-[#F57C00]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#30251E] mb-1">
                      Mobile (Optional)
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="10-digit mobile"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF8ED] border border-[#30251E]/15 text-sm focus:outline-none focus:ring-2 focus:ring-[#F57C00]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-1">
                  <StarPicker label="Overall" value={overallRating} onChange={setOverallRating} />
                  <StarPicker label="Food Quality" value={foodQuality} onChange={setFoodQuality} />
                  <StarPicker label="Service" value={serviceQuality} onChange={setServiceQuality} />
                  <StarPicker label="Ambience" value={ambienceRating} onChange={setAmbienceRating} />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#30251E] mb-1">
                    Written Feedback *
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="What dishes did you enjoy most?"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF8ED] border border-[#30251E]/15 text-sm focus:outline-none focus:ring-2 focus:ring-[#F57C00]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-xl bg-[#F57C00] hover:bg-[#D96500] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  {submitting ? 'Submitting...' : 'Submit Feedback'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
