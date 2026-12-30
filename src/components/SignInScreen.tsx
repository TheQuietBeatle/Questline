import { ArrowRight, BookOpen, CalendarDays, Compass, Layers } from 'lucide-react';
import { BANNER_IMAGE } from '../lib/sampleData';

export function SignInScreen({
  onSignIn,
  signingIn,
  error,
}: {
  onSignIn: () => void;
  signingIn: boolean;
  error: string;
}) {
  return (
    <div className="min-h-screen bg-[#F5F6F8] flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-5xl bg-white border border-[#E2E6EC] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-7 p-8 sm:p-12 flex flex-col justify-between">
          <div>
            <div className="text-lg font-bold tracking-[-0.02em] text-[#111827] font-[var(--font-display)]">
              Questline
            </div>

            <h1 className="mt-10 text-3xl sm:text-4xl font-semibold text-[#111827] tracking-[-0.025em] leading-[1.15]">
              Every character, kit piece, and deadline in one stitched workspace.
            </h1>
            <p className="mt-4 text-[15px] text-[#525B6B] leading-relaxed max-w-xl">
              Track LARP character sheets, gear weight and packing lists, upcoming weekend events, reading progress, certificates, and class or project deadlines — paired with a rolling 30-day calendar and AI quest briefings.
            </p>

            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5 pt-6 border-t border-dashed border-[#D6DCE5]">
              <div className="flex items-start gap-3">
                <Compass className="w-4 h-4 text-[#1D4ED8] mt-1 shrink-0" />
                <div>
                  <div className="text-sm font-semibold text-[#111827]">Characters &amp; Loadout</div>
                  <p className="text-xs text-[#6B7280] mt-0.5">Stats, vitals, skills, gear weight, and packing checks.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CalendarDays className="w-4 h-4 text-[#1D4ED8] mt-1 shrink-0" />
                <div>
                  <div className="text-sm font-semibold text-[#111827]">30-Day Rolling Agenda</div>
                  <p className="text-xs text-[#6B7280] mt-0.5">LARP weekends, workshops, exams, and due dates together.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <BookOpen className="w-4 h-4 text-[#1D4ED8] mt-1 shrink-0" />
                <div>
                  <div className="text-sm font-semibold text-[#111827]">Books &amp; Certificates</div>
                  <p className="text-xs text-[#6B7280] mt-0.5">Track pages read, study hours, and target dates.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Layers className="w-4 h-4 text-[#1D4ED8] mt-1 shrink-0" />
                <div>
                  <div className="text-sm font-semibold text-[#111827]">AI Quest Advisor</div>
                  <p className="text-xs text-[#6B7280] mt-0.5">Summaries, prep priorities, and fresh character hooks.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-10">
            {error && (
              <p className="mb-3 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                {error}
              </p>
            )}
            <button
              type="button"
              onClick={onSignIn}
              disabled={signingIn}
              className="inline-flex items-center justify-center gap-2.5 px-5 py-3 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors disabled:opacity-60"
            >
              <span>{signingIn ? 'Signing in...' : 'Continue with Google'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <p className="mt-3 text-xs text-[#6B7280]">
              Your sheets, gear, and schedules sync privately to your account across devices.
            </p>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[260px] lg:min-h-full bg-[#E8ECF1]">
          <img
            src={BANNER_IMAGE}
            alt="Stitched leather field journal, brass compass, fountain pen, and planning cards on pale stone"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#111827]/70 via-[#111827]/15 to-transparent flex items-end p-8">
            <div className="text-white">
              <p className="text-sm font-medium">Built for campaigns and semesters alike</p>
              <p className="text-xs text-white/80 mt-1">
                One clear ledger for weekend events and everyday goals.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
