import { useEffect, useState } from 'react';
import { MonitorDown, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../lib/usePWAInstall';

export function DesktopInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#1D4ED8] bg-[#EFF6FF] hover:bg-[#DBEAFE] border border-[#BFDBFE] rounded-lg transition-colors whitespace-nowrap"
      >
        <MonitorDown className="w-4 h-4 shrink-0" />
        <span>{isInstallable ? 'Install desktop app' : 'Run as desktop app'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Install Questline desktop app"
        >
          <div
            className="fixed inset-0 bg-[#111827]/30 backdrop-blur-[1px]"
            onClick={() => setShowGuide(false)}
          />
          <div className="relative z-10 w-full max-w-md bg-white border border-[#E2E6EC] rounded-xl p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-[#111827]">
                  Install Questline as a desktop app
                </h3>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  Lightweight standalone window — no Electron download needed.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close"
                className="p-1.5 text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6] rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-2 text-sm text-[#374151] list-decimal list-inside">
                <li>Open Questline in Safari on your own tab.</li>
                <li>Tap the <strong>Share</strong> button in the toolbar.</li>
                <li>Choose <strong>Add to Home Screen</strong>.</li>
              </ol>
            ) : (
              <div className="mt-4 space-y-3 text-sm text-[#374151]">
                <p>
                  Questline is configured as an installable desktop app (PWA). Open it in its own browser tab (Chrome, Edge, or Brave):
                </p>
                <ol className="space-y-2 list-decimal list-inside">
                  <li>
                    Click the <strong>Install</strong> icon on the right side of the address bar (or open the browser menu &rarr; <strong>Cast, save, and share</strong> &rarr; <strong>Install page as app</strong>).
                  </li>
                  <li>
                    Confirm <strong>Install</strong> — Questline gets its own taskbar/Dock icon and lightweight standalone window.
                  </li>
                  <li>
                    Cached screens and assets stay fast and launch directly from your desktop.
                  </li>
                </ol>
              </div>
            )}

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineBanner() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div className="fixed bottom-5 left-5 z-50 inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-amber-950 bg-amber-100 border border-amber-300 rounded-lg">
      <WifiOff className="w-3.5 h-3.5 text-amber-700" />
      <span>Offline mode — showing cached app shell</span>
    </div>
  );
}
