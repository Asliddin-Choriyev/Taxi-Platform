import React, { useState } from 'react';
import { X, Send, AlertCircle } from 'lucide-react';

interface SupportTicketModalProps {
  rideId?: string;
  onClose: () => void;
  onSubmitted: () => void;
}

export const SupportTicketModal: React.FC<SupportTicketModalProps> = ({
  rideId,
  onClose,
  onSubmitted
}) => {
  const [category, setCategory] = useState<string>('fare_dispute');
  const [subject, setSubject] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !description.trim()) {
      setError('Mavzu va batafsil tavsifni toʻliq kiriting');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const token = localStorage.getItem('andijon_taxi_token');

    try {
      const res = await fetch('/api/support/tickets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          category,
          subject,
          description,
          rideId: rideId || undefined
        })
      });
      const data = await res.json();

      if (data.success) {
        alert('Murojaatingiz maʼmuriyatga yuborildi. Tez orada koʻrib chiqiladi.');
        onSubmitted();
        onClose();
      } else {
        setError(data.message || 'Murojaat yuborishda xatolik yuz berdi');
      }
    } catch (err) {
      setError('Server bilan aloqa uzildi');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs">
      <div className="relative w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-slate-200">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className="text-lg font-black text-slate-900 mb-1">
          Yordam va Shikoyat yuborish
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          Xizmat sifati yoki safar boʻyicha muammolarni maʼmuriyatga bildiring
        </p>

        {error && (
          <div className="mb-4 text-xs font-semibold text-rose-700 bg-rose-50 p-2.5 rounded-xl border border-rose-200 flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Boʻlim / Kategoriya</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full text-xs p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium focus:ring-2 focus:ring-amber-400 focus:outline-none"
            >
              <option value="fare_dispute">Narx boʻyicha eʼtiroz</option>
              <option value="driver_behavior">Haydovchi muomalasi</option>
              <option value="passenger_behavior">Yoʻlovchi muomalasi</option>
              <option value="lost_item">Unutilgan buyum</option>
              <option value="service_area">Xizmat hududi taklifi</option>
              <option value="technical_issue">Ilovadagi texnik nosozlik</option>
              <option value="other">Boshqa masala</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Mavzu</label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Qisqacha mazmuni..."
              className="w-full text-xs p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium focus:ring-2 focus:ring-amber-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Batafsil tavsif</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Vaziyatni batafsil yozib bering..."
              rows={4}
              className="w-full text-xs p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium focus:ring-2 focus:ring-amber-400 focus:outline-none resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 bg-amber-400 hover:bg-amber-500 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            {isSubmitting ? 'Yuborilmoqda...' : 'Murojaatni yuborish'}
          </button>
        </form>
      </div>
    </div>
  );
};
