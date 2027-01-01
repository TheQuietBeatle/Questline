import { BrandLockup } from './Brand';

/** The route from the sign-in art: events above the line, study below. */
const STOPS = [
  { x: 128, y: 398, label: 'Workshop', side: 'above' },
  { x: 236, y: 318, label: 'Lab report', side: 'below' },
  { x: 398, y: 268, label: 'Hackathon', side: 'above' },
  { x: 520, y: 168, label: 'Cloud exam', side: 'below' },
] as const;

function RouteArt() {
  return (
    <svg
      viewBox="0 0 680 520"
      className="w-full h-auto"
      role="img"
      aria-label="A stitched route passing a workshop, a lab report, a hackathon and an exam, ending at a first job offer"
    >
      <path
        d="M-60 440C40 440 60 404 128 398S200 330 236 318S350 300 398 268S470 176 520 168S600 150 640 78"
        fill="none"
        stroke="var(--color-shell-line)"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray="18 13"
      />
      <path
        d="M-60 440C40 440 60 404 128 398S200 330 236 318"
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
            fill="var(--color-shell)"
            stroke={i < 2 ? 'var(--color-thread)' : 'var(--color-shell-faint)'}
            strokeWidth="4"
          />
          <text
            x={stop.side === 'above' ? stop.x + 8 : stop.x - 8}
            y={stop.side === 'above' ? stop.y - 26 : stop.y + 40}
            textAnchor={stop.side === 'above' ? 'end' : 'start'}
            fontSize="18"
            fontWeight="500"
            fill="var(--color-shell-text)"
          >
            {stop.label}
          </text>
        </g>
      ))}
      <path d="M640 30L658 66L640 102L622 66Z" fill="var(--color-thread)" />
      <text x="606" y="48" textAnchor="end" fontSize="18" fontWeight="700" fill="#FFFFFF">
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
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-[minmax(420px,5fr)_7fr] bg-canvas">
      <main className="flex flex-col p-6 sm:p-10 lg:p-14">
        <BrandLockup className="h-9 w-auto self-start text-ink" />

        <div className="my-auto py-14 max-w-md">
          <h1 className="text-4xl sm:text-5xl font-bold text-ink tracking-[-0.03em] leading-[1.04]">
            One line from class to career.
          </h1>
          <p className="mt-5 text-lg text-muted leading-relaxed">
            Your classes, certificates, projects and deadlines on one line, so you can see what
            comes next.
          </p>

          {error && (
            <p
              role="alert"
              className="mt-6 text-sm text-danger bg-danger-soft border border-danger-line rounded-lg px-3.5 py-2.5"
            >
              {error}
            </p>
          )}
          <button
            type="button"
            onClick={onSignIn}
            disabled={signingIn}
            className="mt-8 w-full sm:w-auto inline-flex items-center justify-center gap-3 px-6 py-3.5 text-base font-semibold text-on-accent bg-accent hover:bg-accent-hover rounded-lg transition-colors disabled:opacity-60"
          >
            <span>{signingIn ? 'Signing in…' : 'Continue with Google'}</span>
          </button>
          <p className="mt-4 text-sm text-faint">Only you can see what you save.</p>
        </div>
      </main>

      <div className="hidden lg:flex items-center overflow-hidden bg-shell">
        <RouteArt />
      </div>
    </div>
  );
}
