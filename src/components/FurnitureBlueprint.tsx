import React from 'react';
import type { FurnitureProduct } from '../types';
import { cmToFeetInches } from '../data/catalog';

interface FurnitureBlueprintProps {
  product: FurnitureProduct;
}

export function FurnitureBlueprint({ product }: FurnitureBlueprintProps) {
  const { id, dimensions } = product;
  const dimLabel = `${dimensions.widthCm} cm · ${cmToFeetInches(dimensions.widthCm)}`;

  const renderShape = () => {
    switch (id) {
      case 'kaveri-coffee-table':
        return (
          <>
            <rect x="38" y="68" width="204" height="16" rx="7" fill="#D5C8B3" stroke="#171716" strokeOpacity="0.72" strokeWidth="1.2" />
            <rect x="74" y="84" width="44" height="52" fill="#593E2B" stroke="#171716" strokeOpacity="0.72" strokeWidth="1.2" />
            <rect x="162" y="84" width="44" height="52" fill="#593E2B" stroke="#171716" strokeOpacity="0.72" strokeWidth="1.2" />
            <rect x="72" y="84" width="48" height="4" fill="#B99858" />
            <rect x="160" y="84" width="48" height="4" fill="#B99858" />
            <rect x="118" y="106" width="44" height="10" fill="#4A3222" />
          </>
        );
      case 'konkan-armchair':
        return (
          <>
            <path d="M98 44 Q140 24 182 44 L176 58 Q140 42 104 58 Z" fill="#3F352E" stroke="#171716" strokeOpacity="0.72" strokeWidth="1.2" />
            <rect x="102" y="56" width="6" height="32" fill="#3F352E" />
            <rect x="172" y="56" width="6" height="32" fill="#3F352E" />
            <rect x="96" y="84" width="88" height="12" rx="4" fill="#C8BFA9" stroke="#171716" strokeOpacity="0.72" strokeWidth="1.2" />
            <line x1="106" y1="96" x2="98" y2="136" stroke="#3F352E" strokeWidth="5" strokeLinecap="round" />
            <line x1="174" y1="96" x2="182" y2="136" stroke="#3F352E" strokeWidth="5" strokeLinecap="round" />
            <rect x="95" y="131" width="6" height="6" fill="#B99858" />
            <rect x="179" y="131" width="6" height="6" fill="#B99858" />
          </>
        );
      case 'nalanda-bookshelf':
        return (
          <>
            <rect x="86" y="24" width="6" height="114" fill="#242526" />
            <rect x="188" y="24" width="6" height="114" fill="#242526" />
            {[32, 56, 80, 104, 128].map((y) => (
              <rect key={y} x="82" y={y} width="116" height="6" rx="1" fill="#593E2B" stroke="#171716" strokeOpacity="0.6" strokeWidth="0.9" />
            ))}
            <line x1="92" y1="32" x2="188" y2="128" stroke="#242526" strokeOpacity="0.35" strokeWidth="1.4" />
            <line x1="188" y1="32" x2="92" y2="128" stroke="#242526" strokeOpacity="0.35" strokeWidth="1.4" />
            <rect x="122" y="38" width="4" height="18" fill="#B99858" />
            <rect x="156" y="86" width="4" height="18" fill="#B99858" />
          </>
        );
      case 'jaipur-tv-console':
        return (
          <>
            <rect x="36" y="76" width="208" height="8" rx="1.5" fill="#2B2B2D" stroke="#171716" strokeOpacity="0.7" strokeWidth="1.1" />
            <rect x="36" y="84" width="208" height="36" rx="2" fill="#8F5C30" stroke="#171716" strokeOpacity="0.72" strokeWidth="1.1" />
            <rect x="110" y="90" width="60" height="24" fill="#242526" />
            {[46, 56, 66, 76, 86, 96, 182, 192, 202, 212, 222, 232].map((x) => (
              <line key={x} x1={x} y1="86" x2={x} y2="118" stroke="#583416" strokeWidth="1.2" />
            ))}
            <rect x="64" y="92" width="18" height="3" fill="#B99858" />
            <rect x="198" y="92" width="18" height="3" fill="#B99858" />
            <rect x="52" y="120" width="6" height="18" fill="#B99858" />
            <rect x="222" y="120" width="6" height="18" fill="#B99858" />
          </>
        );
      case 'udaipur-nightstand':
        return (
          <>
            <rect x="96" y="64" width="88" height="8" rx="1.5" fill="#EAEAE6" stroke="#171716" strokeOpacity="0.7" strokeWidth="1.1" />
            <rect x="94" y="72" width="92" height="44" rx="2" fill="#8F5C30" stroke="#171716" strokeOpacity="0.72" strokeWidth="1.1" />
            <rect x="100" y="78" width="80" height="15" rx="1" fill="#7A4C25" stroke="#171716" strokeOpacity="0.45" strokeWidth="0.9" />
            <rect x="100" y="96" width="80" height="15" rx="1" fill="#7A4C25" stroke="#171716" strokeOpacity="0.45" strokeWidth="0.9" />
            <rect x="128" y="84" width="24" height="3" fill="#B99858" />
            <rect x="128" y="102" width="24" height="3" fill="#B99858" />
            <rect x="104" y="116" width="5" height="22" fill="#B99858" />
            <rect x="171" y="116" width="5" height="22" fill="#B99858" />
          </>
        );
      case 'nilgiri-desk':
        return (
          <>
            <rect x="44" y="64" width="192" height="9" rx="2" fill="#593E2B" stroke="#171716" strokeOpacity="0.72" strokeWidth="1.1" />
            <rect x="108" y="61" width="64" height="3" fill="#8D5330" />
            <rect x="66" y="73" width="60" height="14" rx="1" fill="#4B3323" stroke="#171716" strokeOpacity="0.6" strokeWidth="1" />
            <rect x="154" y="73" width="60" height="14" rx="1" fill="#4B3323" stroke="#171716" strokeOpacity="0.6" strokeWidth="1" />
            <line x1="60" y1="73" x2="54" y2="136" stroke="#242526" strokeWidth="5" />
            <line x1="220" y1="73" x2="226" y2="136" stroke="#242526" strokeWidth="5" />
            <rect x="88" y="79" width="16" height="2.5" fill="#B99858" />
            <rect x="176" y="79" width="16" height="2.5" fill="#B99858" />
            <line x1="58" y1="118" x2="222" y2="118" stroke="#242526" strokeWidth="2.5" />
          </>
        );
      case 'godavari-bench':
        return (
          <>
            <rect x="48" y="76" width="184" height="20" rx="8" fill="#294840" stroke="#171716" strokeOpacity="0.72" strokeWidth="1.1" />
            <rect x="48" y="96" width="184" height="6" fill="#593E2B" />
            <rect x="74" y="102" width="24" height="34" rx="2" fill="#593E2B" stroke="#171716" strokeOpacity="0.7" strokeWidth="1" />
            <rect x="182" y="102" width="24" height="34" rx="2" fill="#593E2B" stroke="#171716" strokeOpacity="0.7" strokeWidth="1" />
            <rect x="98" y="118" width="84" height="5" fill="#B99858" />
            <rect x="72" y="133" width="28" height="4" fill="#B99858" />
            <rect x="180" y="133" width="28" height="4" fill="#B99858" />
          </>
        );
      case 'hampi-bar-cabinet':
        return (
          <>
            <rect x="92" y="28" width="96" height="6" fill="#D5C8B3" stroke="#171716" strokeOpacity="0.7" strokeWidth="1" />
            <rect x="90" y="34" width="100" height="4" fill="#B99858" />
            <rect x="92" y="38" width="96" height="72" rx="2" fill="#3F352E" stroke="#171716" strokeOpacity="0.75" strokeWidth="1.1" />
            {[100, 110, 120, 130, 140, 150, 160, 170, 180].map((x) => (
              <line key={x} x1={x} y1="42" x2={x} y2="106" stroke="#221B17" strokeWidth="1.4" />
            ))}
            <rect x="134" y="64" width="3" height="22" fill="#B99858" />
            <rect x="143" y="64" width="3" height="22" fill="#B99858" />
            <rect x="94" y="110" width="92" height="5" fill="#B99858" />
            <rect x="102" y="115" width="5" height="23" fill="#242526" />
            <rect x="173" y="115" width="5" height="23" fill="#242526" />
          </>
        );
      case 'mysore-ottoman':
        return (
          <>
            <rect x="86" y="76" width="108" height="50" rx="14" fill="#294840" stroke="#171716" strokeOpacity="0.75" strokeWidth="1.2" />
            <line x1="86" y1="90" x2="194" y2="90" stroke="#B99858" strokeWidth="2.5" />
            <rect x="94" y="124" width="92" height="13" rx="2" fill="#B99858" stroke="#171716" strokeOpacity="0.55" strokeWidth="1" />
          </>
        );
      case 'coromandel-dresser':
        return (
          <>
            <rect x="52" y="54" width="176" height="8" rx="1.5" fill="#EAEAE6" stroke="#171716" strokeOpacity="0.72" strokeWidth="1.1" />
            <rect x="54" y="62" width="172" height="58" rx="2" fill="#C9B294" stroke="#171716" strokeOpacity="0.72" strokeWidth="1.1" />
            {[66, 84, 102].map((y) => (
              <React.Fragment key={y}>
                <rect x="60" y={y} width="76" height="14" rx="1" fill="#BCA384" stroke="#171716" strokeOpacity="0.4" strokeWidth="0.8" />
                <rect x="144" y={y} width="76" height="14" rx="1" fill="#BCA384" stroke="#171716" strokeOpacity="0.4" strokeWidth="0.8" />
                <rect x="88" y={y + 6} width="20" height="2.5" fill="#6A553E" />
                <rect x="172" y={y + 6} width="20" height="2.5" fill="#6A553E" />
              </React.Fragment>
            ))}
            <rect x="68" y="120" width="6" height="17" fill="#A28B6D" />
            <rect x="206" y="120" width="6" height="17" fill="#A28B6D" />
            <rect x="68" y="133" width="6" height="4" fill="#6A553E" />
            <rect x="206" y="133" width="6" height="4" fill="#6A553E" />
          </>
        );
      case 'lutyens-side-table':
        return (
          <>
            <ellipse cx="140" cy="54" rx="46" ry="9" fill="#D5C8B3" stroke="#171716" strokeOpacity="0.72" strokeWidth="1.2" />
            <path d="M114 62 Q132 96 124 96 L156 96 Q148 96 166 62 Z" fill="#593E2B" stroke="#171716" strokeOpacity="0.72" strokeWidth="1.1" />
            <rect x="122" y="92" width="36" height="8" rx="1" fill="#B99858" />
            <path d="M124 100 Q116 116 104 132 L176 132 Q164 116 156 100 Z" fill="#593E2B" stroke="#171716" strokeOpacity="0.72" strokeWidth="1.1" />
            <rect x="102" y="132" width="76" height="5" rx="1" fill="#B99858" />
          </>
        );
      default:
        return (
          <rect x="64" y="64" width="152" height="60" rx="6" fill="#593E2B" stroke="#171716" strokeOpacity="0.7" />
        );
    }
  };

  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-5 bg-[#EAEAE4]">
      <svg
        viewBox="0 0 280 176"
        className="w-full h-full max-w-[240px]"
        fill="none"
        aria-label={`${product.name} architectural elevation drawing`}
      >
        <line x1="24" y1="138" x2="256" y2="138" stroke="#171716" strokeOpacity="0.22" strokeWidth="1" />
        {renderShape()}
        <text
          x="140"
          y="160"
          textAnchor="middle"
          fill="#5A5955"
          fontSize="9.5"
          fontFamily="IBM Plex Mono, monospace"
        >
          {dimLabel} · 3D Model Ready
        </text>
      </svg>
    </div>
  );
}
