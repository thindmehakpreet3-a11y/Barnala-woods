import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import { Lock, LogOut, ShieldCheck } from 'lucide-react';
import { OWNER_EMAIL, signInWithGoogle, signOutUser } from '../firebase';
import type { ShopBrandConfig } from '../types';

interface OwnerAuthGateProps {
  brand: ShopBrandConfig;
  authReady: boolean;
  user: User | null;
  isOwner: boolean;
  onSyncSeed?: () => void;
  cloudNeedsSeed?: boolean;
  seeding?: boolean;
  children: React.ReactNode;
}

export function OwnerAuthGate({
  brand,
  authReady,
  user,
  isOwner,
  onSyncSeed,
  cloudNeedsSeed,
  seeding,
  children,
}: OwnerAuthGateProps) {
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Sign-in cancelled or blocked by browser popup settings.',
      );
    } finally {
      setSigningIn(false);
    }
  };

  if (!authReady) {
    return (
      <section className="w-full max-w-lg mx-auto px-5 py-24 text-center">
        <div className="bg-white border border-black/10 rounded-xl p-10 text-xs text-[#5A5955]">
          Checking secure owner session...
        </div>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="w-full max-w-lg mx-auto px-5 py-16 md:py-24">
        <div className="bg-white border border-black/10 rounded-2xl p-8 md:p-10 text-center space-y-5 shadow-[0_20px_50px_-30px_rgba(23,23,22,0.18)]">
          <div className="w-12 h-12 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-[#5A5955] mb-1">{brand.shopName} · Protected Area</p>
            <h1 className="font-display text-3xl md:text-4xl font-medium text-[#171716]">
              Owner Sign-In Required
            </h1>
            <p className="text-xs text-[#5A5955] leading-relaxed mt-3">
              Customer orders, phone numbers, UTR payment verification, wholesale stock costs, and
              daily revenue graphs are protected. Sign in with your verified Google account to manage the showroom.
            </p>
          </div>

          <button
            type="button"
            disabled={signingIn}
            onClick={handleSignIn}
            className="w-full py-3 px-5 bg-[#171716] hover:bg-black text-white text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
          >
            <ShieldCheck className="w-4 h-4" />
            {signingIn ? 'Opening Google Sign-In...' : 'Sign in with Google'}
          </button>

          {authError && <p className="text-xs text-[#B42318]">{authError}</p>}

          <p className="text-[11px] text-[#787670]">
            Authorized owner: <span className="font-mono-spec">{OWNER_EMAIL}</span>
          </p>
        </div>
      </section>
    );
  }

  if (!isOwner) {
    return (
      <section className="w-full max-w-lg mx-auto px-5 py-16 md:py-24">
        <div className="bg-white border border-black/10 rounded-2xl p-8 md:p-10 text-center space-y-5">
          <div className="w-12 h-12 rounded-full bg-[#FEF3F2] text-[#B42318] flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display text-3xl font-medium text-[#171716]">
              Access Restricted
            </h1>
            <p className="text-xs text-[#5A5955] leading-relaxed mt-2">
              You are signed in as <strong>{user.email}</strong>, which is not authorized as an
              owner for {brand.shopName}.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 justify-center">
            <button
              type="button"
              onClick={handleSignIn}
              className="px-4 py-2.5 bg-[var(--accent)] text-white text-xs font-medium rounded-lg cursor-pointer"
            >
              Switch Google Account
            </button>
            <button
              type="button"
              onClick={() => signOutUser()}
              className="px-4 py-2.5 bg-[#ECECE7] text-[#171716] text-xs font-medium rounded-lg cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div>
      {/* Compact Signed-In Owner Session Bar */}
      <div className="w-full max-w-[1440px] mx-auto px-5 md:px-10 lg:px-14 pt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-[#4E4D49]">
          <ShieldCheck className="w-3.5 h-3.5 text-[#1F6F4A]" />
          <span>
            Signed in as <strong className="text-[#171716]">{user.email}</strong> · Cloud Sync Active
          </span>
        </div>
        <div className="flex items-center gap-2">
          {cloudNeedsSeed && onSyncSeed && (
            <button
              type="button"
              disabled={seeding}
              onClick={onSyncSeed}
              className="px-3 py-1.5 bg-[var(--accent)] text-white text-[11px] font-medium rounded-md cursor-pointer disabled:opacity-60"
            >
              {seeding ? 'Saving...' : 'Save Starter Data to Cloud'}
            </button>
          )}
          <button
            type="button"
            onClick={() => signOutUser()}
            className="px-3 py-1.5 bg-white border border-black/12 hover:bg-[#ECECE7] text-[#171716] text-[11px] font-medium rounded-md flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3 h-3" />
            Sign Out
          </button>
        </div>
      </div>
      {children}
    </div>
  );
}
