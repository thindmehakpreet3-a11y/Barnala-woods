import React, { useMemo, useState } from 'react';
import { ArrowRight, SlidersHorizontal } from 'lucide-react';
import type { ShopBrandConfig } from '../types';
import { formatInr } from '../data/catalog';

interface RoiCalculatorProps {
  brand: ShopBrandConfig;
  onOpenCustomizer: () => void;
}

export function RoiCalculator({ brand, onOpenCustomizer }: RoiCalculatorProps) {
  const [avgOrderValue, setAvgOrderValue] = useState(55000);
  const [recoveredOrders, setRecoveredOrders] = useState(3);
  const [roomBundleOrders, setRoomBundleOrders] = useState(1);

  const metrics = useMemo(() => {
    const websiteCost = 10000;
    const extraRecoveredRev = recoveredOrders * avgOrderValue;
    const extraBundleRev = roomBundleOrders * avgOrderValue * 2.1;
    const monthlyExtraRev = extraRecoveredRev + extraBundleRev;
    // Assume 35% showroom gross margin on extra furniture sales
    const monthlyExtraProfit = Math.round(monthlyExtraRev * 0.35);
    const annualExtraProfit = monthlyExtraProfit * 12;
    const paybackDays = monthlyExtraProfit > 0 ? Math.max(1, Math.round((websiteCost / monthlyExtraProfit) * 30)) : 30;
    const roiMultiple = Math.max(1, Math.round(annualExtraProfit / websiteCost));

    return { monthlyExtraRev, monthlyExtraProfit, annualExtraProfit, paybackDays, roiMultiple };
  }, [avgOrderValue, recoveredOrders, roomBundleOrders]);

  return (
    <div className="bg-[#151615] text-[#F5F5F2] rounded-2xl overflow-hidden border border-white/10">
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left: Controls */}
        <div className="lg:col-span-7 p-7 md:p-10 space-y-6">
          <div>
            <p className="text-xs text-[#C7B089] tracking-wide mb-2">
              For Furniture Showroom Owners
            </p>
            <h2 className="font-display text-3xl md:text-5xl font-medium tracking-tight leading-[1.06] text-white">
              See how quickly a ₹10,000 showroom pays back
            </h2>
            <p className="text-sm text-[#A9A7A0] mt-3 max-w-xl leading-relaxed">
              Adjust your typical order value and monthly WhatsApp follow-ups to estimate added profit
              from 3D room bundles and lost-quote recovery.
            </p>
          </div>

          <div className="space-y-5 pt-2">
            <div>
              <div className="flex justify-between text-xs mb-2">
                <span className="text-[#D4D2CA]">Average Furniture Order Value</span>
                <span className="font-mono-spec text-white font-medium">
                  {formatInr(avgOrderValue)}
                </span>
              </div>
              <input
                type="range"
                min={18000}
                max={180000}
                step={5000}
                value={avgOrderValue}
                onChange={(e) => setAvgOrderValue(Number(e.target.value))}
                className="studio-slider studio-slider-dark w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-2">
                <span className="text-[#D4D2CA]">Abandoned Quotes Recovered / Month</span>
                <span className="font-mono-spec text-white font-medium">
                  {recoveredOrders} {recoveredOrders === 1 ? 'order' : 'orders'}
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={12}
                step={1}
                value={recoveredOrders}
                onChange={(e) => setRecoveredOrders(Number(e.target.value))}
                className="studio-slider studio-slider-dark w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-2">
                <span className="text-[#D4D2CA]">Extra 3D Room Bundles Closed / Month</span>
                <span className="font-mono-spec text-white font-medium">
                  {roomBundleOrders} {roomBundleOrders === 1 ? 'suite' : 'suites'}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={8}
                step={1}
                value={roomBundleOrders}
                onChange={(e) => setRoomBundleOrders(Number(e.target.value))}
                className="studio-slider studio-slider-dark w-full"
              />
            </div>
          </div>
        </div>

        {/* Right: Live Estimated Return */}
        <div className="lg:col-span-5 bg-[#1D1F1D] border-t lg:border-t-0 lg:border-l border-white/10 p-7 md:p-10 flex flex-col justify-between gap-8">
          <div className="space-y-5">
            <div className="border-b border-white/10 pb-5">
              <div className="text-xs text-[#A9A7A0]">Estimated Extra Monthly Sales</div>
              <div className="font-display text-4xl md:text-5xl font-medium text-white tabular-nums mt-1">
                {formatInr(metrics.monthlyExtraRev)}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-5">
              <div>
                <div className="text-[11px] text-[#A9A7A0]">Est. Monthly Profit (35%)</div>
                <div className="text-xl font-semibold text-[#E8D5B5] tabular-nums mt-1">
                  {formatInr(metrics.monthlyExtraProfit)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#A9A7A0]">₹10,000 Payback</div>
                <div className="text-xl font-semibold text-white tabular-nums mt-1">
                  ~{metrics.paybackDays} days
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-white/10 flex items-baseline justify-between">
              <span className="text-xs text-[#A9A7A0]">Projected Annual Return</span>
              <span className="text-sm font-mono-spec font-medium text-[#A9C7B7]">
                {metrics.roiMultiple}× investment
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={onOpenCustomizer}
              className="w-full py-3.5 px-5 bg-[#C7B089] hover:bg-[#D4C09B] text-[#151615] text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Brand This Website for {brand.shopName === 'Kala & Timber' ? 'Your Shop' : brand.shopName}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <p className="text-[11px] text-[#8E8C84] text-center">
              One-time ₹10,000 pitch calculator · Illustrative margin estimate
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
