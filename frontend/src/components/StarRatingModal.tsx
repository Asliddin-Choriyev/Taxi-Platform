import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { Star, X, Check } from 'lucide-react';

interface StarRatingModalProps {
  rideId: string;
  driverName?: string;
  token?: string | null;
  onClose: () => void;
  onRated: () => void;
}

export const StarRatingModal: React.FC<StarRatingModalProps> = ({
  rideId,
  driverName,
  token: propToken,
  onClose,
  onRated
}) => {
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    const token = propToken || localStorage.getItem('andijon_taxi_token');

    try {
      const res = await fetch(`/api/rides/${rideId}/rate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ rating, comment })
      });
      const data = await res.json();

      if (data.success) {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 }
        });
        onRated();
      } else {
        setError(data.message || 'Baholashda xatolik yuz berdi');
      }
    } catch (err) {
      setError('Server bilan aloqa uzildi');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs">
      <div className="relative w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 text-center animate-in fade-in zoom-in-95 duration-200">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-500 mx-auto flex items-center justify-center text-3xl mb-3 shadow-inner">
          ⭐
        </div>

        <h3 className="text-lg font-black text-slate-900 mb-1">
          Safarni baholang
        </h3>
        <p className="text-xs text-slate-500 mb-5">
          {driverName ? `${driverName} bilan safaringiz qanday oʻtdi?` : 'Safaringiz qanday oʻtdi?'}
        </p>

        {error && (
          <div className="mb-4 text-xs font-semibold text-rose-700 bg-rose-50 p-2.5 rounded-xl border border-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Star selector */}
          <div className="flex items-center justify-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                type="button"
                key={star}
                onClick={() => setRating(star)}
                className="p-1 transition-transform hover:scale-110 focus:outline-none"
              >
                <Star
                  className={`w-8 h-8 ${
                    star <= rating
                      ? 'fill-amber-400 text-amber-400 drop-shadow-sm'
                      : 'text-slate-200 hover:text-amber-200'
                  }`}
                />
              </button>
            ))}
          </div>

          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Qoʻshimcha fikr va izohlaringiz (ixtiyoriy)..."
            rows={3}
            className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-400 bg-slate-50 text-slate-800 resize-none"
          />

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 bg-amber-400 hover:bg-amber-500 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Check className="w-4 h-4" />
            {isSubmitting ? 'Yuborilmoqda...' : 'Bahoni yuborish'}
          </button>
        </form>
      </div>
    </div>
  );
};
