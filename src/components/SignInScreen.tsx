import { BrandLockup } from './Brand';
import { GoogleMark } from './CalendarSyncDrawer';
import { Glass } from './Glass';

/** The route from the sign-in art: events above the line, study below. */
const STOPS = [
  { x: 218, y: 366, label: 'Workshop', side: 'below' },
  { x: 322, y: 306, label: 'Lab report', side: 'below' },
  { x: 436, y: 254, label: 'Hackathon', side: 'above' },
  { x: 536, y: 172, label: 'Cloud exam', side: 'below' },
] as const;

function RouteArt() {
  return (
    <svg
      viewBox="-60 0 760 520"
      preserveAspectRatio="xMaxYMid slice"
      className="absolute inset-x-0 top-0 w-full h-[46%] sm:h-full"
      role="img"
      aria-label="A stitched route passing a workshop, a lab report, a hackathon and an exam, ending at a first job offer"
    >
      <path
        d="M-60 268C20 268 92 372 218 366S288 318 322 306S400 284 436 254S496 182 536 172S606 150 640 78"
        fill="none"
        stroke="#3D5283"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray="18 13"
      />
      <path
        d="M-60 268C20 268 92 372 218 366S288 318 322 306"
        fill="none"
        stroke="var(--color-thread)"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray="18 13"
      />
      {STOPS.map((stop, i) => (
        <g key={stop.label}>
          <circle
            cx={stop.x}
            cy={stop.y}
            r="10"
            fill="var(--color-night)"
            stroke={i < 2 ? 'var(--color-thread)' : '#93A1B9'}
            strokeWidth="4"
          />
          <text
            x={stop.side === 'above' ? stop.x + 8 : stop.x - 8}
            y={stop.side === 'above' ? stop.y - 26 : stop.y + 40}
            textAnchor={stop.side === 'above' ? 'end' : 'start'}
            fontSize="14"
            fontWeight="500"
            fill="#DCE3EF"
          >
            {stop.label}
          </text>
        </g>
      ))}
      <path d="M640 30L658 66L640 102L622 66Z" fill="var(--color-thread)" />
      <text x="606" y="48" textAnchor="end" fontSize="14" fontWeight="700" fill="#FFFFFF">
        First job offer
      </text>
    </svg>
  );
}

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
    <div
      data-theme="dark"
      className="relative min-h-screen overflow-hidden bg-night flex items-end sm:items-center p-3 sm:p-8 lg:p-14"
    >
      <RouteArt />

      {/* Always dark: glass takes its tone from what is behind it. The route bends at its edge. */}
      <Glass className="relative w-full max-w-[440px] rounded-[32px] p-7 sm:p-10">
        <BrandLockup className="h-8 w-auto text-ink" />
        <h1 className="mt-10 text-[2.5rem] font-bold text-ink tracking-[-0.028em] leading-[1.06]">
          One line from class to career.
        </h1>
        <p className="mt-4 text-[1.0625rem] text-body leading-relaxed">
          Your classes, certificates, projects and deadlines on one line, so you can see what comes
          next.
        </p>

        {error && (
          <p
            role="alert"
            className="mt-6 text-sm text-danger bg-danger-soft border border-danger-line rounded-xl px-4 py-3"
          >
            {error}
          </p>
        )}
        <button
          type="button"
          onClick={onSignIn}
          disabled={signingIn}
          className="mt-8 w-full h-13 inline-flex items-center justify-center gap-3 text-base font-semibold text-ink bg-surface border border-line-strong hover:bg-raised rounded-full press disabled:opacity-60"
        >
          <GoogleMark className="w-5 h-5" />
          <span>{signingIn ? 'Signing in…' : 'Sign in with Google'}</span>
        </button>
        <p className="mt-4 text-sm text-body text-center">Only you can see what you save.</p>
      </Glass>
    </div>
  );
}
