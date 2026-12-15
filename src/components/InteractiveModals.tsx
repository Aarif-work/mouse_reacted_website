import { useEffect, useState, type FormEvent } from 'react';
import { Check, Minus, Plus, X } from 'lucide-react';
import { BUNNY_DEMO_VIDEO_URL } from '../bunnyRigConfig';
import { BunnyBrandIcon } from './BunnyBrandIcon';

export type ActiveModal = null | 'about' | 'shop' | 'demo';

interface PocketEdition {
  id: string;
  name: string;
  swatch: string;
  ring: string;
  price: number;
}

const EDITIONS: PocketEdition[] = [
  { id: 'blush-corduroy', name: 'Blush Rose Corduroy', swatch: '#E595A8', ring: '#D1768D', price: 38 },
  { id: 'vanilla-oat', name: 'Cream Oat Corduroy', swatch: '#EFE3D3', ring: '#D6C4AD', price: 38 },
  { id: 'soft-lilac', name: 'Dusty Lilac Corduroy', swatch: '#D8C5E4', ring: '#B89EC9', price: 40 },
];

interface InteractiveModalsProps {
  activeModal: ActiveModal;
  onClose: () => void;
  onSwitchModal: (modal: ActiveModal) => void;
}

export function InteractiveModals({
  activeModal,
  onClose,
  onSwitchModal,
}: InteractiveModalsProps) {
  const [selectedEditionId, setSelectedEditionId] = useState(EDITIONS[0].id);
  const [quantity, setQuantity] = useState(1);
  const [buddyName, setBuddyName] = useState('Mochi');
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<{
    code: string;
    editionName: string;
    quantity: number;
    total: number;
    buddyName: string;
  } | null>(null);

  useEffect(() => {
    if (!activeModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeModal, onClose]);

  if (!activeModal) return null;

  const edition = EDITIONS.find((e) => e.id === selectedEditionId) ?? EDITIONS[0];
  const total = edition.price * quantity;

  const handleAdoptSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setEmailError('Please enter a valid email address.');
      return;
    }
    setEmailError('');
    const code = `PB-${Math.floor(100000 + Math.random() * 900000)}`;
    setConfirmedOrder({
      code,
      editionName: edition.name,
      quantity,
      total,
      buddyName: buddyName.trim() || 'Pocket Buddy',
    });
  };

  const resetAndClose = () => {
    setConfirmedOrder(null);
    setEmailError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B171D]/35 p-4 backdrop-blur-[4px] transition-opacity duration-200"
      onClick={resetAndClose}
      role="dialog"
      aria-modal="true"
      aria-label={
        activeModal === 'about'
          ? 'About Pocket Buddy'
          : activeModal === 'demo'
            ? 'Watch Pocket Buddy Demo'
            : 'Adopt Pocket Buddy'
      }
    >
      <div
        className="relative w-full max-w-[540px] rounded-[28px] border border-[#ECD6DB] bg-[#FFF8F9] p-7 text-[#1D1517] shadow-[0_28px_70px_rgba(43,23,29,0.16)] sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={resetAndClose}
          aria-label="Close dialog"
          className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full border border-[#ECD6DB] bg-white/80 text-[#3B2B30] transition-colors hover:bg-[#FDEDF0] hover:text-[#1D1517]"
        >
          <X className="h-4 w-4" />
        </button>

        {activeModal === 'about' && (
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <BunnyBrandIcon className="h-9 w-9 shrink-0" />
              <h2 className="font-[var(--font-display)] text-2xl font-semibold tracking-tight text-[#1D1517]">
                About Pocket Buddy
              </h2>
            </div>

            <p className="text-[15px] leading-relaxed text-[#47363B]">
              Pocket Buddy is a soft, wide-eyed bunny companion tucked inside a
              ribbed pink corduroy crossbody pocket. Designed to keep you
              company wherever you go, its expressive blue eyes follow every
              movement around your screen in real time.
            </p>

            <div className="space-y-3 border-y border-[#ECD6DB] py-4 text-sm text-[#47363B]">
              <div className="flex items-baseline justify-between gap-4">
                <span className="font-semibold text-[#1D1517]">Material</span>
                <span>Ultra-soft plush fur · ribbed cotton corduroy</span>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <span className="font-semibold text-[#1D1517]">Dimensions</span>
                <span className="tabular-nums">18 cm tall · adjustable strap</span>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <span className="font-semibold text-[#1D1517]">Gaze Tracking</span>
                <span>Continuous 360° real-time eye &amp; head response</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onSwitchModal('shop')}
                className="inline-flex items-center justify-center rounded-full bg-[#E14F74] px-6 py-3 font-[var(--font-display)] text-[15px] font-medium text-white transition-all hover:bg-[#D13F65] active:scale-[0.98]"
              >
                Adopt Now
              </button>
              <button
                type="button"
                onClick={() => onSwitchModal('demo')}
                className="inline-flex items-center justify-center rounded-full border-[1.5px] border-[#1D1517] px-6 py-3 font-[var(--font-display)] text-[15px] font-medium text-[#1D1517] transition-all hover:bg-[#1D1517] hover:text-white active:scale-[0.98]"
              >
                Watch Demo
              </button>
            </div>
          </div>
        )}

        {activeModal === 'demo' && (
          <div className="space-y-4">
            <div className="pr-10">
              <h2 className="font-[var(--font-display)] text-2xl font-semibold tracking-tight text-[#1D1517]">
                Pocket Buddy in Motion
              </h2>
              <p className="mt-1 text-sm text-[#58444A]">
                Movement study showcasing natural gaze and subtle head tracking.
              </p>
            </div>

            <div className="overflow-hidden rounded-2xl border border-[#ECD6DB] bg-[#F5D6DC]">
              <video
                src={BUNNY_DEMO_VIDEO_URL}
                controls
                autoPlay
                loop
                playsInline
                className="aspect-video w-full object-cover"
              />
            </div>

            <div className="flex items-center justify-between gap-4 pt-1">
              <span className="text-xs text-[#6B545B]">
                Close to continue tracking with your live cursor
              </span>
              <button
                type="button"
                onClick={() => onSwitchModal('shop')}
                className="inline-flex items-center justify-center rounded-full bg-[#E14F74] px-5 py-2.5 font-[var(--font-display)] text-sm font-medium text-white transition-all hover:bg-[#D13F65] active:scale-[0.98]"
              >
                Adopt Now
              </button>
            </div>
          </div>
        )}

        {activeModal === 'shop' && !confirmedOrder && (
          <form onSubmit={handleAdoptSubmit} className="space-y-5" noValidate>
            <div className="pr-10">
              <h2 className="font-[var(--font-display)] text-2xl font-semibold tracking-tight text-[#1D1517]">
                Adopt Your Pocket Buddy
              </h2>
              <p className="mt-1 text-sm text-[#58444A]">
                Pick your corduroy pocket color and personalize the name tag.
              </p>
            </div>

            <div className="space-y-2.5">
              <span className="block text-sm font-semibold text-[#1D1517]">
                Pocket Edition · {edition.name}
              </span>
              <div className="grid grid-cols-3 gap-2.5">
                {EDITIONS.map((item) => {
                  const selected = item.id === selectedEditionId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedEditionId(item.id)}
                      className={`flex flex-col items-start gap-2 rounded-2xl border p-3 text-left transition-all ${
                        selected
                          ? 'border-[#E14F74] bg-[#FDEDF0]'
                          : 'border-[#ECD6DB] bg-white hover:border-[#DCAEB8]'
                      }`}
                    >
                      <span
                        className="h-6 w-6 rounded-full border"
                        style={{ backgroundColor: item.swatch, borderColor: item.ring }}
                      />
                      <span className="text-xs font-semibold leading-tight text-[#1D1517]">
                        {item.name.replace(' Corduroy', '')}
                      </span>
                      <span className="text-xs text-[#6B545B] tabular-nums">${item.price}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="text-sm font-semibold text-[#1D1517]">Name Tag</span>
                <input
                  type="text"
                  maxLength={24}
                  value={buddyName}
                  onChange={(e) => setBuddyName(e.target.value)}
                  placeholder="Mochi"
                  className="w-full rounded-xl border border-[#E5C9D0] bg-white px-3.5 py-2.5 text-sm text-[#1D1517] outline-none transition-colors focus:border-[#E14F74]"
                />
              </label>

              <div className="space-y-1.5">
                <span className="block text-sm font-semibold text-[#1D1517]">Quantity</span>
                <div className="flex h-[42px] items-center justify-between rounded-xl border border-[#E5C9D0] bg-white px-2">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[#1D1517] transition-colors hover:bg-[#FDEDF0]"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="text-sm font-semibold tabular-nums">{quantity}</span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[#1D1517] transition-colors hover:bg-[#FDEDF0]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <label className="block space-y-1.5">
              <span className="text-sm font-semibold text-[#1D1517]">
                Email for adoption receipt
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (emailError) setEmailError('');
                }}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[#E5C9D0] bg-white px-3.5 py-2.5 text-sm text-[#1D1517] outline-none transition-colors focus:border-[#E14F74]"
              />
              {emailError && (
                <span className="block text-xs font-medium text-[#C83258]">{emailError}</span>
              )}
            </label>

            <div className="flex items-center justify-between gap-4 border-t border-[#ECD6DB] pt-4">
              <div>
                <span className="block text-xs text-[#6B545B]">Total</span>
                <span className="font-[var(--font-display)] text-2xl font-semibold text-[#1D1517] tabular-nums">
                  ${total}
                </span>
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center rounded-full bg-[#E14F74] px-7 py-3 font-[var(--font-display)] text-[15px] font-medium text-white transition-all hover:bg-[#D13F65] active:scale-[0.98]"
              >
                Complete Adoption
              </button>
            </div>
          </form>
        )}

        {activeModal === 'shop' && confirmedOrder && (
          <div className="space-y-5 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FDEDF0] text-[#E14F74]">
              <Check className="h-6 w-6" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-[var(--font-display)] text-2xl font-semibold text-[#1D1517]">
                {confirmedOrder.buddyName} is reserved!
              </h2>
              <p className="text-sm text-[#58444A]">
                Adoption reference{' '}
                <span className="font-semibold text-[#1D1517] tabular-nums">
                  {confirmedOrder.code}
                </span>{' '}
                · {confirmedOrder.quantity} × {confirmedOrder.editionName} · $
                <span className="tabular-nums">{confirmedOrder.total}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={resetAndClose}
              className="inline-flex items-center justify-center rounded-full bg-[#E14F74] px-7 py-3 font-[var(--font-display)] text-[15px] font-medium text-white transition-all hover:bg-[#D13F65] active:scale-[0.98]"
            >
              Back to Pocket Buddy
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
