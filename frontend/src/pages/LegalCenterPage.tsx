import { useState } from 'react';
import {
  ArrowLeft,
  Cookie,
  FileText,
  Mail,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { Button } from '@/components/ui/Button';

export type LegalTab =
  | 'privacy'
  | 'cookies'
  | 'terms'
  | 'community'
  | 'safety'
  | 'deletion'
  | 'contact';

interface LegalCenterPageProps {
  initialTab?: LegalTab;
  onBack: () => void;
}

const TABS: { id: LegalTab; label: string; Icon: typeof ShieldCheck }[] = [
  { id: 'privacy', label: 'Privacy Policy', Icon: ShieldCheck },
  { id: 'cookies', label: 'Cookie Notice', Icon: Cookie },
  { id: 'terms', label: 'Terms of Service', Icon: FileText },
  { id: 'community', label: 'Community Guidelines', Icon: Users },
  { id: 'safety', label: 'Safety Guidelines', Icon: ShieldAlert },
  { id: 'deletion', label: 'Data & Deletion', Icon: Trash2 },
  { id: 'contact', label: 'Grievance & Contact', Icon: Mail },
];

export function LegalCenterPage({ initialTab = 'privacy', onBack }: LegalCenterPageProps) {
  const [activeTab, setActiveTab] = useState<LegalTab>(initialTab);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#222222] pb-16">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#EBEBEB]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Logo size="sm" subtitle="Trust, Privacy & Legal" />
          <Button
            variant="outline"
            size="sm"
            leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}
            onClick={onBack}
          >
            Back to LivSync
          </Button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        <div className="p-3.5 rounded-2xl bg-[#FFF1F3] border border-[#FF385C]/25 text-xs text-[#222222]">
          <strong>Legal Review Notice:</strong> These policy documents accurately reflect LivSync&apos;s current technical behaviour and include placeholders marked <code className="font-mono font-semibold">[REQUIRES LEGAL REVIEW]</code> that must be reviewed by qualified legal counsel prior to commercial launch.
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Sidebar Tabs */}
          <nav
            aria-label="Legal and policy sections"
            className="md:col-span-4 bg-white rounded-2xl border border-[#EBEBEB] p-2 space-y-1"
          >
            {TABS.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-left transition ${
                    active
                      ? 'bg-[#FF385C] text-white'
                      : 'text-[#3F3F3F] hover:bg-[#F8FAFC] hover:text-[#222222]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          {/* Content Card */}
          <article className="md:col-span-8 bg-white rounded-2xl border border-[#EBEBEB] p-5 sm:p-7 space-y-4 text-sm text-[#3F3F3F] leading-relaxed">
            {activeTab === 'privacy' && (
              <>
                <h1 className="text-xl font-extrabold text-[#222222]">Privacy Policy</h1>
                <p className="text-xs text-[#6A6A6A]">Effective Date: [INSERT DATE — REQUIRES LEGAL REVIEW]</p>
                <h2 className="text-sm font-bold text-[#222222]">1. Data We Collect</h2>
                <ul className="list-disc pl-5 space-y-1 text-xs">
                  <li><strong>Account &amp; Profile Data:</strong> Email address, display name, optional phone number, age, gender, city, occupation, bio, and profile photo.</li>
                  <li><strong>Lifestyle &amp; Compatibility Preferences:</strong> Sleep schedule, cleanliness, noise, guest policy, dietary/smoking/pet preferences, budget, interests, and dealbreakers.</li>
                  <li><strong>Listings &amp; Private Addresses:</strong> Room photos, rent/deposit details, public neighborhood, and optional private street address (revealed only to confirmed visit participants).</li>
                  <li><strong>Communications &amp; Households:</strong> Direct messages, image attachments, connection requests, living group memberships, and shared household expenses/chores.</li>
                  <li><strong>Trust &amp; Moderation Data:</strong> Verification submissions, safety reports, and block lists.</li>
                </ul>
                <h2 className="text-sm font-bold text-[#222222]">2. Purpose &amp; Third-Party Processors</h2>
                <p className="text-xs">
                  Data is used strictly to operate roommate matching, discovery, messaging, household coordination, and trust moderation. Infrastructure processors include <strong>Supabase</strong> (Auth, PostgreSQL, Storage, Realtime), <strong>Vercel</strong> (web hosting), and <strong>OpenStreetMap / Nominatim</strong> (map tiles &amp; optional locality geocoding).
                </p>
                <h2 className="text-sm font-bold text-[#222222]">3. Location &amp; Privacy-First Maps</h2>
                <p className="text-xs">
                  Browser geolocation is requested only when you click <em>Detect my location</em>. Public map pins apply deterministic neighborhood jitter and a 450m privacy circle so exact flat addresses are never exposed publicly.
                </p>
                <h2 className="text-sm font-bold text-[#222222]">4. Security Practices &amp; Limitations</h2>
                <p className="text-xs">
                  LivSync enforces HTTPS/HSTS, PostgreSQL Row-Level Security (RLS), magic-byte image validation, and private signed URLs for sensitive attachments. No online system can guarantee absolute security; please report suspected vulnerabilities immediately.
                </p>
              </>
            )}

            {activeTab === 'cookies' && (
              <>
                <h1 className="text-xl font-extrabold text-[#222222]">Cookie &amp; Browser Storage Notice</h1>
                <p className="text-xs">
                  LivSync does <strong>not</strong> use third-party advertising trackers. Essential browser storage (<code className="font-mono">localStorage</code> / <code className="font-mono">sessionStorage</code>) is used for:
                </p>
                <ul className="list-disc pl-5 space-y-1 text-xs">
                  <li><strong>Authentication Session:</strong> Supabase session tokens to keep you signed in.</li>
                  <li><strong>User Preferences:</strong> Selected city, recent cities, and your cookie consent choice (<code className="font-mono">livsync_cookie_consent_v1</code>).</li>
                  <li><strong>Demo Mode:</strong> Temporary sandbox state (<code className="font-mono">livsync_*</code> keys) cleared automatically on real sign-in/sign-out.</li>
                </ul>
              </>
            )}

            {activeTab === 'terms' && (
              <>
                <h1 className="text-xl font-extrabold text-[#222222]">Terms of Service</h1>
                <p className="text-xs text-[#6A6A6A]">[REQUIRES LEGAL REVIEW PRIOR TO COMMERCIAL LAUNCH]</p>
                <ul className="list-disc pl-5 space-y-1.5 text-xs">
                  <li><strong>Platform Role:</strong> LivSync is a roommate and shared-living discovery platform, not a real-estate broker, landlord, or escrow agent.</li>
                  <li><strong>Eligibility &amp; Accuracy:</strong> You must be at least 18 years old and provide accurate profile, rent, and availability information.</li>
                  <li><strong>Prohibited Conduct:</strong> Fraudulent listings, impersonation, scraping, harassment, or attempting to bypass RLS/verification controls results in immediate account termination.</li>
                </ul>
              </>
            )}

            {activeTab === 'community' && (
              <>
                <h1 className="text-xl font-extrabold text-[#222222]">Community Guidelines</h1>
                <ul className="list-disc pl-5 space-y-1.5 text-xs">
                  <li>Be respectful and transparent about house rules, budgets, and shared-living expectations.</li>
                  <li>Zero tolerance for discrimination, hate speech, spam, or unsolicited commercial solicitation in feeds or DMs.</li>
                  <li>Respect privacy: never share another member&apos;s phone number, address, or chat screenshots without consent.</li>
                </ul>
              </>
            )}

            {activeTab === 'safety' && (
              <>
                <h1 className="text-xl font-extrabold text-[#222222]">Safety Guidelines</h1>
                <ul className="list-disc pl-5 space-y-1.5 text-xs">
                  <li>Always schedule an in-person or live video flat tour before committing to a room or transferring any deposit.</li>
                  <li>Look for verified badges, which appear only after moderation approval—never trust unverified claims of verification.</li>
                  <li>Use LivSync&apos;s built-in <strong>Report</strong> and <strong>Block</strong> actions on any profile, listing, or community post if something feels unsafe.</li>
                </ul>
              </>
            )}

            {activeTab === 'deletion' && (
              <>
                <h1 className="text-xl font-extrabold text-[#222222]">Data Retention &amp; Account Deletion</h1>
                <p className="text-xs">
                  You can export a JSON archive of your account data or permanently delete your account at any time from <strong>Profile → Privacy &amp; Data Rights</strong>.
                </p>
                <ul className="list-disc pl-5 space-y-1 text-xs">
                  <li><strong>Atomic Deletion:</strong> Invokes <code className="font-mono">delete_my_account()</code> to purge your <code className="font-mono">auth.users</code> record, cascading across profiles, preferences, listings, saved items, and deleting your uploaded files in <code className="font-mono">livsync-media</code> and <code className="font-mono">livsync-private</code>.</li>
                  <li><strong>Retention:</strong> Active accounts retain data until deleted; moderation audit logs may retain anonymized reference IDs as required by law <code className="font-mono">[SPECIFY RETENTION DAYS — REQUIRES LEGAL REVIEW]</code>.</li>
                </ul>
              </>
            )}

            {activeTab === 'contact' && (
              <>
                <h1 className="text-xl font-extrabold text-[#222222]">Contact &amp; Grievance Information</h1>
                <p className="text-xs">
                  In accordance with India&apos;s Digital Personal Data Protection (DPDP) Act and IT Rules <code className="font-mono">[REQUIRES LEGAL REVIEW]</code>:
                </p>
                <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#EBEBEB] text-xs space-y-1">
                  <p><strong>Grievance Officer:</strong> [INSERT FULL NAME — REQUIRES LEGAL REVIEW]</p>
                  <p><strong>Email:</strong> [INSERT SUPPORT/GRIEVANCE EMAIL]</p>
                  <p><strong>Registered Address:</strong> [INSERT BUSINESS ADDRESS, INDIA]</p>
                  <p><strong>Response SLA:</strong> Within 24–72 hours for urgent safety reports; within statutory timelines for data rights requests.</p>
                </div>
              </>
            )}
          </article>
        </div>
      </main>
    </div>
  );
}
