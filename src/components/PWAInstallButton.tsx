import React, { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'hero' | 'subtle';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'hero' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  const buttonClass =
    variant === 'hero'
      ? 'inline-flex items-center gap-2 rounded-lg border border-white/20 bg-[#0b0f14]/70 px-5 py-3 text-sm font-medium text-white backdrop-blur-sm transition-colors hover:bg-[#18202c] whitespace-nowrap shrink-0 cursor-pointer'
      : 'inline-flex items-center gap-1.5 rounded-lg border border-[#232f3e] bg-[#121821] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-[#18202c] hover:text-white whitespace-nowrap shrink-0 cursor-pointer';

  return (
    <>
      <button onClick={handleClick} className={buttonClass}>
        <Download className="h-4 w-4" />
        Download App
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b0f14]/80 p-4 backdrop-blur-sm"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-[#2a3849] bg-[#121821] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display text-2xl font-bold text-white">
                  Install Touchline App
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  Play fullscreen offline on desktop or mobile home screen.
                </p>
              </div>
              <button
                onClick={() => setShowGuide(false)}
                className="rounded-lg border border-[#232f3e] p-1.5 text-slate-400 hover:text-white cursor-pointer"
                aria-label="Close install instructions"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-2.5 text-sm text-slate-300 list-decimal list-inside">
                <li>Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.</li>
                <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                <li>Tap <strong>Add</strong> to install Touchline.</li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-2.5 text-sm text-slate-300 list-decimal list-inside">
                <li>Open Touchline in its own browser tab (Chrome, Edge, or Brave).</li>
                <li>Click the <strong>Install</strong> icon in the address bar or browser menu.</li>
                <li>Confirm to add Touchline directly to your device apps.</li>
              </ol>
            )}

            <button
              onClick={() => setShowGuide(false)}
              className="mt-6 w-full rounded-lg bg-emerald-500 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};
