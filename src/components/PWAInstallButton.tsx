import React, { useState } from 'react';
import { Download, ExternalLink, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  onRunTransition?: (action: () => void) => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  onRunTransition,
}) => {
  const { isInstallable, isInstalled, isIOS, isEmbedded, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => {
          void install();
        }}
        className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-[#D4AF37]/35 bg-[#0D2B22]/75 text-xs sm:text-sm font-medium text-[#FFF8C4] hover:border-[#F5B800]/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B800]"
      >
        <Download className="w-4 h-4 text-[#F5B800]" />
        <span>Save App Icon</span>
      </button>
    );
  }

  if (isIOS || isEmbedded) {
    return (
      <>
        <button
          type="button"
          onClick={() => {
            if (onRunTransition) {
              onRunTransition(() => setShowGuide(true));
            } else {
              setShowGuide(true);
            }
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-[#D4AF37]/35 bg-[#0D2B22]/75 text-xs sm:text-sm font-medium text-[#FFF8C4] hover:border-[#F5B800]/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B800]"
        >
          <Smartphone className="w-4 h-4 text-[#F5B800]" />
          <span>Save to Home Screen</span>
        </button>

        {showGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Save Golden Apple Home Screen Icon"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
            onClick={() => setShowGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-2xl border border-[#D4AF37]/60 bg-gradient-to-b from-[#0D2B22] to-[#060908] p-5 text-left shadow-2xl space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src="/apple-touch-icon.png"
                    alt="3D Golden Apple Home Screen Icon"
                    className="w-12 h-12 rounded-xl border border-[#D4AF37]/60 shrink-0 shadow-md"
                  />
                  <div>
                    <h3 className="font-display text-base font-bold text-[#FFF8C4]">
                      Save to Home Screen
                    </h3>
                    <p className="text-xs text-[#D8CFAF]">36 Candles &amp; A Cold Case</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Close"
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#D8CFAF] hover:text-[#FFF8C4] hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {isEmbedded && (
                <div className="rounded-xl border border-[#F5B800]/40 bg-[#060908]/75 p-3 text-xs text-[#F5EFE0] space-y-2">
                  <p className="leading-relaxed">
                    To save the Golden Apple icon instead of the AI Studio wrapper icon, open the direct app page first:
                  </p>
                  <a
                    href={window.location.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-[#F5B800] hover:underline"
                  >
                    <span>Open Direct App Page</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}

              <ol className="space-y-1.5 text-xs sm:text-sm text-[#D8CFAF] list-decimal list-inside">
                <li>
                  Tap the browser <span className="font-semibold text-[#FFF8C4]">Share</span> or menu button.
                </li>
                <li>
                  Select <span className="font-semibold text-[#FFF8C4]">Add to Home Screen</span> to save the 3D Golden Apple icon.
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full py-2.5 min-h-[44px] rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#F5B800] to-[#D4AF37] text-[#060908] text-xs font-bold cursor-pointer hover:brightness-110 transition-all"
              >
                Got It
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
