import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import {
  Download,
  Globe,
  ArrowRight,
  ShieldCheck,
  Smartphone,
  CheckCircle2,
  Lock,
  Check,
  Copy
} from 'lucide-react';
import { Logo } from '@/components/ui/Logo';

interface DownloadPageProps {
  onOpenWebApp?: () => void;
}

export const DownloadPage: React.FC<DownloadPageProps> = ({ onOpenWebApp }) => {
  const [downloadStarted, setDownloadStarted] = useState(false);
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState(false);

  // Target download URL to encode in the QR code
  const configuredPublicUrl = (import.meta.env.VITE_PUBLIC_APP_URL as string | undefined)?.trim();
  const liveShareableUrl = configuredPublicUrl
    ? `${configuredPublicUrl.replace(/\/$/, '')}/download`
    : `${typeof window !== 'undefined' ? window.location.origin : ''}/download`;

  useEffect(() => {
    // Generate real, high-resolution scannable QR code
    QRCode.toDataURL(liveShareableUrl, {
      width: 320,
      margin: 1,
      errorCorrectionLevel: 'H',
      color: {
        dark: '#0F172A',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        setQrCodeDataUrl(url);
      })
      .catch((err) => {
        console.error('Error generating QR code:', err);
      });
  }, [liveShareableUrl]);

  const handleCopyLink = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(liveShareableUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const handleDownload = () => {
    setDownloadStarted(true);
    const link = document.createElement('a');
    link.href = '/livsync.apk';
    link.setAttribute('download', 'LivSync.apk');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => {
      setDownloadStarted(false);
    }, 3000);
  };

  return (
    <div className="min-h-screen bg-[#FAFAFB] text-[#181614] flex flex-col justify-between selection:bg-[#FAA75B] selection:text-white font-sans relative">
      <div className="pointer-events-none fixed top-0 inset-x-0 h-72 bg-gradient-to-b from-[#FCEAD7]/40 to-transparent z-0" />
      {/* Light Navbar */}
      <header className="border-b border-[#F1EFEA] bg-white/95 backdrop-blur-md sticky top-0 z-40 shadow-[0_4px_16px_rgba(24,22,20,0.03)]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Brand Logo */}
          <Logo size="sm" subtitle={false} onClick={onOpenWebApp} />

          {/* Open Web App Action Button */}
          <button
            onClick={onOpenWebApp}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#181614] hover:text-[#DD6F2E] px-3.5 py-2 rounded-xl bg-[#FDF1E4] hover:bg-[#FAD8B5]/60 transition-all active:scale-95 whitespace-nowrap shrink-0"
          >
            <Globe className="h-4 w-4 text-[#F2923E]" />
            <span>Open Web App</span>
            <ArrowRight className="h-3.5 w-3.5 text-[#DD6F2E]" />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="relative z-10 flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 md:py-14 flex flex-col items-center justify-center">
        {/* Release Pill Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FDF1E4] text-[#DD6F2E] text-xs font-bold uppercase tracking-wider mb-5">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FAA75B] opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#F2923E]" />
          </span>
          Official Android Release • Build v2.0.0
        </div>

        {/* Hero Headline & Subtitle */}
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <h1 className="text-4xl sm:text-5xl font-black text-[#181614] tracking-tight leading-tight text-balance">
            Download <span className="text-[#F2923E]">LivSync</span> for Android
          </h1>
          <p className="text-sm sm:text-base text-[#646561] max-w-xl mx-auto leading-relaxed">
            Find roommates who share your schedule, cleanliness, and lifestyle standards with deterministic compatibility scoring.
          </p>
        </div>

        {/* Central Card */}
        <div className="w-full max-w-3xl mt-10 bg-white rounded-[28px] p-6 sm:p-10 shadow-[0_14px_34px_rgba(24,22,20,0.06)] relative overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            {/* Left Column (7 cols) */}
            <div className="md:col-span-7 space-y-5 text-center md:text-left">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
                  <ShieldCheck className="h-4 w-4" /> Verified Native APK (Build v2.0)
                </div>
                <h2 className="text-2xl font-black text-[#181614] tracking-tight">
                  Choose How to Run LivSync
                </h2>
                <p className="text-xs sm:text-sm text-[#646561]">
                  Install the standalone native APK on any Android phone or tablet, or open the fast browser web application.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex flex-col sm:flex-row items-stretch gap-3">
                {/* Download APK Button */}
                <button
                  onClick={handleDownload}
                  className="flex-1 group inline-flex items-center justify-center gap-3 px-5 py-3.5 rounded-2xl bg-[#FAA75B] hover:bg-[#F2923E] text-[#181614] font-bold text-sm shadow-[0_8px_20px_rgba(250,167,91,0.32)] transition-all duration-200 active:scale-[0.98] whitespace-nowrap"
                >
                  <Download className="h-5 w-5 transition-transform group-hover:-translate-y-0.5 shrink-0" />
                  <div className="flex flex-col items-start leading-tight text-left">
                    <span>{downloadStarted ? 'Downloading...' : 'Download APK'}</span>
                    <span className="text-[11px] text-[#363E47] font-medium">
                      Official Direct APK
                    </span>
                  </div>
                </button>

                {/* View on Web Button */}
                <button
                  onClick={onOpenWebApp}
                  className="flex-1 inline-flex items-center justify-center gap-3 px-5 py-3.5 rounded-2xl bg-[#363E47] hover:bg-[#282E35] text-white font-bold text-sm transition-all duration-200 active:scale-[0.98] whitespace-nowrap"
                >
                  <Globe className="h-5 w-5 text-[#FAA75B] shrink-0" />
                  <div className="flex flex-col items-start leading-tight text-left">
                    <span>Open Web App</span>
                    <span className="text-[11px] text-[#CBD0D6] font-normal">
                      Runs in Any Browser
                    </span>
                  </div>
                </button>
              </div>

              {/* Verified Badges */}
              <div className="pt-2 flex flex-wrap items-center justify-center md:justify-start gap-x-4 gap-y-2 text-xs text-[#646561]">
                <span className="inline-flex items-center gap-1.5 font-medium whitespace-nowrap">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" /> Android 7.0+
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium whitespace-nowrap">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" /> No Google Play Required
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium whitespace-nowrap">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" /> Safe &amp; Verified
                </span>
              </div>
            </div>

            {/* Right Column: QR Code Card (5 cols) */}
            <div className="md:col-span-5 flex flex-col items-center justify-center">
              <div className="bg-[#FAFAFB] rounded-[24px] p-5 flex flex-col items-center text-center space-y-3 w-full max-w-[240px]">
                {/* QR Code Container */}
                <div className="p-3 bg-white rounded-2xl shadow-[0_6px_18px_rgba(24,22,20,0.06)] relative flex items-center justify-center">
                  <div className="w-36 h-36 flex items-center justify-center bg-white rounded-lg p-0.5 relative overflow-hidden">
                    {qrCodeDataUrl ? (
                      <img
                        src={qrCodeDataUrl}
                        alt="Scannable QR Code for LivSync Download"
                        className="w-full h-full object-contain rounded-md"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-[#FAFAFB] text-[#8E8F8B] text-xs gap-2">
                        <div className="w-6 h-6 border-2 border-[#FAA75B] border-t-transparent rounded-full animate-spin" />
                        <span>Generating QR...</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5 w-full">
                  <div className="text-xs font-bold text-[#181614] flex items-center justify-center gap-1.5">
                    <Smartphone className="h-3.5 w-3.5 text-[#F2923E]" /> Scan with Your Phone
                  </div>
                  <p className="text-[10px] text-[#646561] leading-tight">
                    Point your phone camera at this code to download directly on mobile
                  </p>

                  {/* Copy Link Button */}
                  <button
                    onClick={handleCopyLink}
                    className="w-full mt-2 py-1.5 px-2.5 rounded-xl bg-[#FDF1E4] hover:bg-[#FAD8B5]/60 text-[#DD6F2E] text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors active:scale-95"
                    title="Copy shareable download link"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-700 font-bold">Copied to Clipboard!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Share Link</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 3 Steps Installation Guide */}
        <section className="w-full max-w-3xl mt-10 space-y-4">
          <h3 className="text-xs font-bold text-[#8E8F8B] uppercase tracking-wider text-center">
            How to Install on Android in 3 Simple Steps
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {/* Step 1 */}
            <div className="bg-white rounded-[22px] p-5 space-y-2 shadow-[0_8px_22px_rgba(24,22,20,0.04)]">
              <div className="flex items-center justify-between">
                <span className="h-6 w-6 rounded-lg bg-[#FDF1E4] text-[#DD6F2E] font-bold text-xs flex items-center justify-center">
                  1
                </span>
                <Download className="h-4 w-4 text-[#8E8F8B]" />
              </div>
              <h4 className="font-bold text-xs text-[#181614]">Download APK</h4>
              <p className="text-[11px] text-[#646561] leading-relaxed">
                Click Download APK above. When browser shows file security prompt, select <strong>Download anyway</strong>.
              </p>
            </div>

            {/* Step 2 */}
            <div className="bg-white rounded-[22px] p-5 space-y-2 shadow-[0_8px_22px_rgba(24,22,20,0.04)]">
              <div className="flex items-center justify-between">
                <span className="h-6 w-6 rounded-lg bg-[#FDF1E4] text-[#DD6F2E] font-bold text-xs flex items-center justify-center">
                  2
                </span>
                <Lock className="h-4 w-4 text-[#8E8F8B]" />
              </div>
              <h4 className="font-bold text-xs text-[#181614]">Allow Installation</h4>
              <p className="text-[11px] text-[#646561] leading-relaxed">
                Open downloaded file. If Android settings prompt appears, enable <strong>Allow from this source</strong>.
              </p>
            </div>

            {/* Step 3 */}
            <div className="bg-white rounded-[22px] p-5 space-y-2 shadow-[0_8px_22px_rgba(24,22,20,0.04)]">
              <div className="flex items-center justify-between">
                <span className="h-6 w-6 rounded-lg bg-emerald-50 text-emerald-700 font-bold text-xs flex items-center justify-center">
                  3
                </span>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              </div>
              <h4 className="font-bold text-xs text-[#181614]">Launch &amp; Discover</h4>
              <p className="text-[11px] text-[#646561] leading-relaxed">
                Tap <strong>Install</strong>, open LivSync, and start exploring genuine, verified roommates in your city!
              </p>
            </div>
          </div>
        </section>

        {/* Feature Highlights Grid */}
        <section className="w-full max-w-3xl mt-10 pt-6 border-t border-[#F1EFEA] grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="p-3 bg-white rounded-2xl shadow-[0_6px_18px_rgba(24,22,20,0.04)]">
            <div className="text-lg font-black text-[#181614]">100%</div>
            <div className="text-[11px] text-[#646561]">Deterministic Scoring</div>
          </div>
          <div className="p-3 bg-white rounded-2xl shadow-[0_6px_18px_rgba(24,22,20,0.04)]">
            <div className="text-lg font-black text-emerald-600">Zero</div>
            <div className="text-[11px] text-[#646561]">Public Phone Leaks</div>
          </div>
          <div className="p-3 bg-white rounded-2xl shadow-[0_6px_18px_rgba(24,22,20,0.04)]">
            <div className="text-lg font-black text-[#DD6F2E]">~26.7 MB</div>
            <div className="text-[11px] text-[#646561]">Lightweight APK</div>
          </div>
          <div className="p-3 bg-white rounded-2xl shadow-[0_6px_18px_rgba(24,22,20,0.04)]">
            <div className="text-lg font-black text-[#363E47]">7.0+</div>
            <div className="text-[11px] text-[#646561]">Android Supported</div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#F1EFEA] bg-white py-6 text-center text-xs text-[#646561]">
        <div className="max-w-5xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>© 2026 LivSync Technologies. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[#646561] font-medium">
            <button
              type="button"
              onClick={onOpenWebApp}
              className="hover:text-[#DD6F2E] transition whitespace-nowrap"
            >
              Open Web App
            </button>
            <span className="whitespace-nowrap">Private Address Protection</span>
            <span className="whitespace-nowrap">Android 7.0+</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
