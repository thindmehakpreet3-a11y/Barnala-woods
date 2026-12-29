import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';

interface UpiQrCodeProps {
  upiUri: string;
  size?: number;
}

export function UpiQrCode({ upiUri, size = 184 }: UpiQrCodeProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setFailed(false);
    QRCode.toCanvas(
      canvas,
      upiUri,
      {
        width: size,
        margin: 1,
        color: {
          dark: '#171716',
          light: '#FFFFFF',
        },
        errorCorrectionLevel: 'M',
      },
      (err) => {
        if (err) setFailed(true);
      },
    );
  }, [upiUri, size]);

  if (failed) {
    return (
      <div
        className="flex items-center justify-center rounded-lg border border-black/10 bg-white text-[11px] text-[#5A5955]"
        style={{ width: size, height: size }}
      >
        QR unavailable
      </div>
    );
  }

  return (
    <div className="inline-flex flex-col items-center p-2.5 bg-white rounded-xl border border-black/10 shadow-xs">
      <canvas ref={canvasRef} width={size} height={size} className="block rounded-sm" />
      <span className="mt-1.5 text-[10px] font-medium tracking-wider uppercase text-[#5A5955]">
        Scan with GPay · PhonePe · Paytm
      </span>
    </div>
  );
}
