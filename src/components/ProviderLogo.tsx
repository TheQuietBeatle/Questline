interface ProviderSpec {
  id: string;
  label: string;
  bg: string;
  border: string;
  text: string;
}

function detectProvider(provider: string, title = '', url = ''): string {
  const hay = `${provider} ${title} ${url}`.toLowerCase();
  if (hay.includes('nvidia')) return 'nvidia';
  if (hay.includes('microsoft') || hay.includes('azure') || hay.includes('pl-300') || hay.includes('sc-900') || hay.includes('az-900')) {
    return 'microsoft';
  }
  if (hay.includes('aws') || hay.includes('amazon web services')) return 'aws';
  if (hay.includes('google cloud') || hay.includes('gcp') || hay.includes('skills.google') || hay.includes('google ')) {
    return 'google';
  }
  if (hay.includes('deloitte') || hay.includes('forage.com/simulations/deloitte')) return 'deloitte';
  if (hay.includes('ey ') || hay.includes('ernst') || hay.includes('ey-microsoft')) return 'ey';
  if (hay.includes('kpmg')) return 'kpmg';
  if (hay.includes('anthropic') || hay.includes('claude')) return 'anthropic';
  if (hay.includes('openai')) return 'openai';
  if (hay.includes('hashicorp') || hay.includes('terraform')) return 'hashicorp';
  if (hay.includes('databricks')) return 'databricks';
  if (hay.includes('oracle')) return 'oracle';
  if (hay.includes('salesforce')) return 'salesforce';
  if (hay.includes('red cross')) return 'redcross';
  if (hay.includes('coursera')) return 'coursera';
  return 'generic';
}

function getInitials(provider: string): string {
  const words = provider
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'C';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

const GENERIC_SPEC: ProviderSpec = {
  id: 'generic',
  label: 'Provider',
  bg: 'bg-[#F3F4F6]',
  border: 'border-[#E2E6EC]',
  text: 'text-[#374151]',
};

export function ProviderLogo({
  provider,
  title = '',
  url = '',
  size = 'md',
}: {
  provider: string;
  title?: string;
  url?: string;
  size?: 'sm' | 'md';
}) {
  const key = detectProvider(provider, title, url);
  const box = size === 'sm' ? 'w-7 h-7 rounded-md' : 'w-9 h-9 rounded-lg';

  if (key === 'microsoft') {
    return (
      <div
        className={`${box} bg-white border border-[#E2E6EC] flex items-center justify-center shrink-0`}
        title="Microsoft"
        aria-label="Microsoft logo"
      >
        <svg viewBox="0 0 24 24" className={size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'}>
          <rect x="2" y="2" width="9" height="9" fill="#F25022" />
          <rect x="13" y="2" width="9" height="9" fill="#7FBA00" />
          <rect x="2" y="13" width="9" height="9" fill="#00A4EF" />
          <rect x="13" y="13" width="9" height="9" fill="#FFB900" />
        </svg>
      </div>
    );
  }

  if (key === 'nvidia') {
    return (
      <div
        className={`${box} bg-[#111827] border border-[#111827] flex items-center justify-center shrink-0`}
        title="NVIDIA"
        aria-label="NVIDIA logo"
      >
        <svg viewBox="0 0 24 24" className={size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'} fill="none">
          <path
            d="M3.5 12.2C6 8.3 10.5 6.8 14.8 8.3c2.4.8 4.2 2.4 5.2 4.3-1.6 2.5-4.3 4.3-7.6 4.4-3.7.1-6.9-1.7-8.9-4.8Z"
            stroke="#76B900"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="12.2" r="2.2" fill="#76B900" />
        </svg>
      </div>
    );
  }

  if (key === 'aws') {
    return (
      <div
        className={`${box} bg-[#232F3E] border border-[#232F3E] flex flex-col items-center justify-center shrink-0`}
        title="AWS"
        aria-label="AWS logo"
      >
        <span className={`${size === 'sm' ? 'text-[8px]' : 'text-[9.5px]'} font-bold tracking-tight text-white leading-none`}>
          aws
        </span>
        <svg viewBox="0 0 24 8" className={size === 'sm' ? 'w-4 h-1.5 mt-0.5' : 'w-5 h-2 mt-0.5'} fill="none">
          <path d="M2 2c4.5 4.2 12.5 4.5 18 .6" stroke="#FF9900" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M18 1.5l2.8.8-1 2.7" stroke="#FF9900" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    );
  }

  if (key === 'google') {
    return (
      <div
        className={`${box} bg-white border border-[#E2E6EC] flex items-center justify-center shrink-0`}
        title="Google Cloud"
        aria-label="Google Cloud logo"
      >
        <svg viewBox="0 0 24 24" className={size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'} fill="none">
          <path d="M6.8 17.8h10.3a4 4 0 0 0 .9-7.9A5.5 5.5 0 0 0 7.4 8.2a4.6 4.6 0 0 0-.6 9.6Z" stroke="#4285F4" strokeWidth="2" strokeLinejoin="round" />
          <path d="M7.4 8.2A5.5 5.5 0 0 1 16 7.1" stroke="#EA4335" strokeWidth="2" strokeLinecap="round" />
          <path d="M6.8 17.8h5" stroke="#34A853" strokeWidth="2" strokeLinecap="round" />
          <path d="M2.6 13.4a4.6 4.6 0 0 1 4.2-4.6" stroke="#FBBC05" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  if (key === 'deloitte') {
    return (
      <div
        className={`${box} bg-[#111111] border border-[#111111] flex items-center justify-center shrink-0`}
        title="Deloitte"
        aria-label="Deloitte logo"
      >
        <span className={`${size === 'sm' ? 'text-[11px]' : 'text-[13px]'} font-bold text-white leading-none`}>
          D
        </span>
        <span className="w-1.5 h-1.5 rounded-full bg-[#86BC25] ml-0.5 self-end mb-1.5" />
      </div>
    );
  }

  if (key === 'ey') {
    return (
      <div
        className={`${box} bg-[#2E2E38] border border-[#2E2E38] flex flex-col items-center justify-center shrink-0 overflow-hidden`}
        title="EY"
        aria-label="EY logo"
      >
        <div className="w-4 h-1 bg-[#FFE600] -rotate-12 mb-0.5 rounded-[1px]" />
        <span className={`${size === 'sm' ? 'text-[10px]' : 'text-[11px]'} font-bold text-white leading-none tracking-wide`}>
          EY
        </span>
      </div>
    );
  }

  if (key === 'kpmg') {
    return (
      <div
        className={`${box} bg-[#00338D] border border-[#00338D] flex flex-col items-center justify-center shrink-0`}
        title="KPMG"
        aria-label="KPMG logo"
      >
        <span className={`${size === 'sm' ? 'text-[7px]' : 'text-[8px]'} font-bold tracking-wider text-white leading-none`}>
          KPMG
        </span>
      </div>
    );
  }

  if (key === 'anthropic') {
    return (
      <div
        className={`${box} bg-[#FBF7F2] border border-[#E6DACB] flex items-center justify-center shrink-0`}
        title="Anthropic / Claude"
        aria-label="Anthropic Claude logo"
      >
        <svg viewBox="0 0 24 24" className={size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'} fill="none">
          <path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4" stroke="#D97757" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  if (key === 'openai') {
    return (
      <div
        className={`${box} bg-[#111827] border border-[#111827] flex items-center justify-center shrink-0`}
        title="OpenAI"
        aria-label="OpenAI logo"
      >
        <svg viewBox="0 0 24 24" className={size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'} fill="none">
          <polygon
            points="12,3 19.8,7.5 19.8,16.5 12,21 4.2,16.5 4.2,7.5"
            stroke="#FFFFFF"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="12" r="2.6" stroke="#FFFFFF" strokeWidth="1.6" />
        </svg>
      </div>
    );
  }

  if (key === 'hashicorp') {
    return (
      <div
        className={`${box} bg-[#F5F3FF] border border-[#DDD6FE] flex items-center justify-center shrink-0`}
        title="HashiCorp Terraform"
        aria-label="Terraform logo"
      >
        <svg viewBox="0 0 24 24" className={size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'}>
          <polygon points="4,4 9.5,7.2 9.5,13.6 4,10.4" fill="#7B42BC" />
          <polygon points="10.5,7.8 16,11 16,17.4 10.5,14.2" fill="#5C4EE5" />
          <polygon points="10.5,15.2 16,18.4 16,22 10.5,18.8" fill="#5C4EE5" />
          <polygon points="17,11 21,8.7 21,15.1 17,17.4" fill="#4040B2" />
        </svg>
      </div>
    );
  }

  if (key === 'databricks') {
    return (
      <div
        className={`${box} bg-[#FFF5F3] border border-[#FFD6D0] flex items-center justify-center shrink-0`}
        title="Databricks"
        aria-label="Databricks logo"
      >
        <svg viewBox="0 0 24 24" className={size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'} fill="none">
          <path d="M4 8.5 12 4l8 4.5-8 4.5L4 8.5Z" stroke="#FF3621" strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M4 13l8 4.5 8-4.5" stroke="#FF3621" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M4 17l8 4.5 8-4.5" stroke="#FF3621" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    );
  }

  if (key === 'oracle') {
    return (
      <div
        className={`${box} bg-[#FEF2F2] border border-[#FECACA] flex items-center justify-center shrink-0`}
        title="Oracle"
        aria-label="Oracle logo"
      >
        <svg viewBox="0 0 24 14" className={size === 'sm' ? 'w-4 h-2.5' : 'w-5 h-3'} fill="none">
          <rect x="1.5" y="2" width="21" height="10" rx="5" stroke="#C74634" strokeWidth="3" />
        </svg>
      </div>
    );
  }

  if (key === 'salesforce') {
    return (
      <div
        className={`${box} bg-[#F0F9FF] border border-[#BAE6FD] flex items-center justify-center shrink-0`}
        title="Salesforce"
        aria-label="Salesforce logo"
      >
        <svg viewBox="0 0 24 24" className={size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'}>
          <path
            d="M6.8 17.5h10.8a3.6 3.6 0 0 0 .8-7.1 5 5 0 0 0-9.4-1.2 4 4 0 0 0-2.2 8.3Z"
            fill="#00A1E0"
          />
        </svg>
      </div>
    );
  }

  if (key === 'redcross') {
    return (
      <div
        className={`${box} bg-white border border-[#E2E6EC] flex items-center justify-center shrink-0`}
        title="Red Cross"
        aria-label="Red Cross logo"
      >
        <svg viewBox="0 0 24 24" className={size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'}>
          <rect x="9.5" y="4" width="5" height="16" rx="0.5" fill="#DC2626" />
          <rect x="4" y="9.5" width="16" height="5" rx="0.5" fill="#DC2626" />
        </svg>
      </div>
    );
  }

  if (key === 'coursera') {
    return (
      <div
        className={`${box} bg-[#0056D2] border border-[#0056D2] flex items-center justify-center shrink-0`}
        title="Coursera"
        aria-label="Coursera logo"
      >
        <span className={`${size === 'sm' ? 'text-[12px]' : 'text-[14px]'} font-bold text-white leading-none`}>
          C
        </span>
      </div>
    );
  }

  return (
    <div
      className={`${box} ${GENERIC_SPEC.bg} border ${GENERIC_SPEC.border} ${GENERIC_SPEC.text} flex items-center justify-center text-[11px] font-semibold font-mono shrink-0`}
      title={provider}
    >
      {getInitials(provider)}
    </div>
  );
}
