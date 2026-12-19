import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'hero' | 'card';
  onOpenReleaseHub?: () => void;
}

export function PWAInstallButton({ variant = 'header', onOpenReleaseHub }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const label =
    variant === 'header'
      ? 'Install App'
      : variant === 'hero'
      ? 'Install v1.0 App'
      : 'Install on This Device';

  const btnClass =
    variant === 'header'
      ? 'btn-3d btn-3d-lime px-3 py-1.5 text-xs'
      : variant === 'hero'
      ? 'btn-3d btn-3d-lime px-5 py-3 text-sm'
      : 'btn-3d btn-3d-dark w-full py-2.5 text-xs';

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    if (isIOS) {
      setShowGuide(true);
      return;
    }
    if (onOpenReleaseHub) {
      onOpenReleaseHub();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button type="button" onClick={handleClick} className={btnClass}>
        {isIOS ? (
          <Share className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        ) : (
          <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        )}
        <span>{isIOS ? 'Install on iPhone' : label}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-guide-title"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white border border-[#E4E6EC] p-6 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#3C4DE0] font-semibold">
                  TetherLab v1.0.0
                </p>
                <h3
                  id="install-guide-title"
                  className="font-display text-lg font-bold text-[#0F0F0F] mt-0.5"
                >
                  {isIOS ? 'Install on iPhone / iPad' : 'Install TetherLab App'}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close install guide"
                onClick={() => setShowGuide(false)}
                className="p-1.5 rounded-lg text-[#6E6E78] hover:text-[#0F0F0F] hover:bg-[#F2F4F8]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2.5 text-sm text-[#27272A] list-decimal pl-5 leading-relaxed">
                <li>
                  Tap the <strong>Share</strong> button in Safari&apos;s bottom toolbar.
                </li>
                <li>
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </li>
                <li>
                  Tap <strong>Add</strong> — TetherLab opens full-screen like a native app and
                  works offline.
                </li>
              </ol>
            ) : (
              <div className="space-y-3 text-sm text-[#27272A] leading-relaxed">
                <p>
                  <strong>Android (Chrome):</strong> Tap the <strong>⋮ Menu</strong> button and
                  select <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                </p>
                <p>
                  <strong>Windows (Edge / Chrome):</strong> Click the <strong>Install</strong> icon
                  in the address bar, or download the portable{' '}
                  <strong>TetherLab-v1.0.0-Windows-Portable.zip</strong> bundle from the{' '}
                  <strong>Windows &amp; App</strong> tab.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="btn-3d btn-3d-dark w-full py-2.5 text-xs"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
