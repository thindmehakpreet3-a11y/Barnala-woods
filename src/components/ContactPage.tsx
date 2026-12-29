import React, { useState } from 'react';
import { Check, MapPin, MessageCircle, Phone } from 'lucide-react';
import type { ShopBrandConfig, ShowroomAppointment } from '../types';
import {
  buildWhatsAppUrl,
  estimateDeliveryByPincode,
} from '../data/catalog';

interface ContactPageProps {
  brand: ShopBrandConfig;
  onBookAppointment: (apt: ShowroomAppointment) => void;
}

export function ContactPage({ brand, onBookAppointment }: ContactPageProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [date, setDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toISOString().slice(0, 10);
  });
  const [slot, setSlot] = useState('11:30 AM');
  const [interest, setInterest] = useState('Living Room Suite');
  const [notes, setNotes] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const [pin, setPin] = useState('560038');
  const [checkedPin, setCheckedPin] = useState('560038');
  const delivery = estimateDeliveryByPincode(checkedPin);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || phone.trim().length < 10) return;
    onBookAppointment({
      id: `APT-${Math.floor(1000 + Math.random() * 9000)}`,
      name: name.trim(),
      phone: phone.trim(),
      date,
      slot,
      interest,
      notes: notes.trim(),
      createdAt: new Date().toLocaleDateString('en-IN'),
    });
    setSubmitted(true);
    setName('');
    setPhone('');
    setNotes('');
  };

  return (
    <section className="w-full max-w-[1440px] mx-auto px-5 md:px-10 lg:px-14 py-10 md:py-16">
      <div className="pb-8 border-b border-black/10">
        <p className="text-xs text-[#5A5955] mb-2">Showroom &amp; Consultations</p>
        <h1 className="font-display text-3xl md:text-5xl font-medium tracking-tight text-[#171716]">
          Visit {brand.shopName}
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pt-10">
        {/* Left: Showroom Info & Pincode */}
        <div className="lg:col-span-5 space-y-8">
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-[var(--accent)] mt-0.5 shrink-0" />
              <div>
                <h2 className="text-sm font-semibold text-[#171716]">Flagship Showroom</h2>
                <p className="text-sm text-[#5A5955] mt-1">{brand.address}</p>
                <p className="text-xs text-[#787670] mt-1">Open daily · 10:30 AM – 8:00 PM</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Phone className="w-4 h-4 text-[var(--accent)] mt-0.5 shrink-0" />
              <div>
                <h2 className="text-sm font-semibold text-[#171716]">Direct Desk</h2>
                <p className="text-sm text-[#5A5955] mt-1 tabular-nums">{brand.phone}</p>
                <p className="text-[11px] font-mono-spec text-[#787670] mt-1">GSTIN: {brand.gstin}</p>
              </div>
            </div>
          </div>

          <a
            href={buildWhatsAppUrl(
              brand.whatsappNumber,
              `Hello ${brand.shopName}, I would like help choosing furniture and custom sizes.`,
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-3 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-medium rounded-lg"
          >
            <MessageCircle className="w-4 h-4" />
            Chat on WhatsApp
          </a>

          <div className="pt-6 border-t border-black/10 space-y-3">
            <h2 className="text-sm font-semibold text-[#171716]">Check Delivery Serviceability</h2>
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit pincode"
                className="flex-1 px-3 py-2 text-xs bg-white border border-black/12 rounded-md tabular-nums"
              />
              <button
                type="button"
                onClick={() => setCheckedPin(pin)}
                className="px-4 py-2 text-xs font-medium bg-[#ECECE7] hover:bg-[#E1E1DB] text-[#171716] rounded-md cursor-pointer"
              >
                Check
              </button>
            </div>
            {delivery.valid ? (
              <p className="text-xs text-[#1F6F4A]">
                {delivery.region} · {delivery.window} · COD &amp; assembly available
              </p>
            ) : (
              <p className="text-xs text-[#B42318]">Enter a valid 6-digit Indian pincode.</p>
            )}
          </div>
        </div>

        {/* Right: Appointment Booking Form */}
        <div className="lg:col-span-7 bg-white border border-black/10 rounded-xl p-6 md:p-8">
          <h2 className="font-display text-3xl font-medium text-[#171716] mb-1">
            Book a Private Viewing
          </h2>
          <p className="text-xs text-[#5A5955] mb-6">
            Test timber finishes, upholstery books, and custom dimensions with our showroom specialist.
          </p>

          {submitted && (
            <div className="mb-6 p-4 rounded-lg bg-[#E6ECEA] text-[#1F3A34] text-xs flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              Your showroom appointment is saved. You can review it anytime under Orders.
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#171716] mb-1">Full Name</label>
                <input
                  required
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Rohan Kulkarni"
                  className="w-full px-3 py-2.5 text-sm bg-[#F5F5F2] border border-black/12 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#171716] mb-1">Mobile Number</label>
                <input
                  required
                  type="tel"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                  placeholder="9876543210"
                  className="w-full px-3 py-2.5 text-sm bg-[#F5F5F2] border border-black/12 rounded-md tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#171716] mb-1">Preferred Date</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-[#F5F5F2] border border-black/12 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#171716] mb-1">Time Slot</label>
                <select
                  value={slot}
                  onChange={(e) => setSlot(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-[#F5F5F2] border border-black/12 rounded-md"
                >
                  <option>11:30 AM</option>
                  <option>2:00 PM</option>
                  <option>4:30 PM</option>
                  <option>6:30 PM</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#171716] mb-1">Room Focus</label>
                <select
                  value={interest}
                  onChange={(e) => setInterest(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-[#F5F5F2] border border-black/12 rounded-md"
                >
                  <option>Living Room Suite</option>
                  <option>Dining Set</option>
                  <option>Master Bedroom</option>
                  <option>Home Office</option>
                  <option>Custom Size Order</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#171716] mb-1">Notes or Dimensions</label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Share preferred wood finish, room size, or delivery timeline..."
                className="w-full px-3 py-2.5 text-sm bg-[#F5F5F2] border border-black/12 rounded-md"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-medium rounded-lg cursor-pointer"
            >
              Confirm Showroom Appointment
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
