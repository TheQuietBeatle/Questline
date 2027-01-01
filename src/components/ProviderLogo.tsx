import { useState } from 'react';

interface ProviderRule {
  id: string;
  label: string;
  domain: string;
  match: RegExp;
  preferVector?: boolean;
  bg?: string;
}

// Checked against `provider` first, then `title`, then `url` so issuing
// company names take precedence (e.g. "EY Microsoft AI Skills Passport" -> EY).
const PROVIDER_RULES: ProviderRule[] = [
  { id: 'nvidia', label: 'NVIDIA', domain: 'nvidia.com', match: /\bnvidia\b/i },
  {
    id: 'anthropic',
    label: 'Anthropic',
    domain: 'anthropic.com',
    match: /\b(anthropic|claude)\b/i,
  },
  { id: 'openai', label: 'OpenAI', domain: 'openai.com', match: /\bopenai\b/i },
  { id: 'ey', label: 'EY', domain: 'ey.com', match: /\b(ey|ernst\s*(?:&|and)?\s*young)\b/i },
  { id: 'deloitte', label: 'Deloitte', domain: 'deloitte.com', match: /\bdeloitte\b/i },
  { id: 'kpmg', label: 'KPMG', domain: 'kpmg.com', match: /\bkpmg\b/i },
  { id: 'pwc', label: 'PwC', domain: 'pwc.com', match: /\b(pwc|pricewaterhouse)\b/i },
  { id: 'accenture', label: 'Accenture', domain: 'accenture.com', match: /\baccenture\b/i },
  { id: 'mckinsey', label: 'McKinsey', domain: 'mckinsey.com', match: /\bmckinsey\b/i },
  { id: 'bcg', label: 'BCG', domain: 'bcg.com', match: /\b(bcg|boston consulting)\b/i },
  { id: 'bain', label: 'Bain', domain: 'bain.com', match: /\bbain\b/i },
  {
    id: 'aws',
    label: 'AWS',
    domain: 'aws.amazon.com',
    match: /\b(aws|amazon web services|amazon)\b/i,
  },
  {
    id: 'microsoft',
    label: 'Microsoft',
    domain: 'microsoft.com',
    match: /\b(microsoft|azure|pl-300|sc-900|az-900|ai-900|dp-900|power\s*bi|entra)\b/i,
  },
  {
    id: 'google',
    label: 'Google Cloud',
    domain: 'cloud.google.com',
    match: /\b(google cloud|gcp|skills\.google)\b/i,
  },
  { id: 'google_main', label: 'Google', domain: 'google.com', match: /\bgoogle\b/i },
  {
    id: 'redcross',
    label: 'Red Cross',
    domain: 'redcross.org',
    match: /\bred\s*cross\b/i,
    preferVector: true,
  },
  { id: 'ibm', label: 'IBM', domain: 'ibm.com', match: /\bibm\b/i },
  { id: 'cisco', label: 'Cisco', domain: 'cisco.com', match: /\bcisco\b/i, preferVector: true },
  { id: 'meta', label: 'Meta', domain: 'meta.com', match: /\bmeta\b/i },
  { id: 'comptia', label: 'CompTIA', domain: 'comptia.org', match: /\bcomptia\b/i },
  { id: 'isc2', label: 'ISC2', domain: 'isc2.org', match: /\b(isc2|isc²|cissp)\b/i },
  {
    id: 'linux',
    label: 'Linux Foundation',
    domain: 'linuxfoundation.org',
    match: /\b(linux foundation|lfcs|cka|ckad|cks)\b/i,
  },
  { id: 'cncf', label: 'CNCF', domain: 'cncf.io', match: /\b(cncf|kubernetes)\b/i },
  { id: 'docker', label: 'Docker', domain: 'docker.com', match: /\bdocker\b/i },
  { id: 'github', label: 'GitHub', domain: 'github.com', match: /\bgithub\b/i },
  { id: 'gitlab', label: 'GitLab', domain: 'gitlab.com', match: /\bgitlab\b/i },
  {
    id: 'huggingface',
    label: 'Hugging Face',
    domain: 'huggingface.co',
    match: /\bhugging\s*face\b/i,
  },
  {
    id: 'deeplearning',
    label: 'DeepLearning.AI',
    domain: 'deeplearning.ai',
    match: /\bdeeplearning\.?ai\b/i,
  },
  { id: 'kaggle', label: 'Kaggle', domain: 'kaggle.com', match: /\bkaggle\b/i },
  {
    id: 'hashicorp',
    label: 'HashiCorp',
    domain: 'hashicorp.com',
    match: /\b(hashicorp|terraform)\b/i,
  },
  { id: 'databricks', label: 'Databricks', domain: 'databricks.com', match: /\bdatabricks\b/i },
  { id: 'snowflake', label: 'Snowflake', domain: 'snowflake.com', match: /\bsnowflake\b/i },
  { id: 'tableau', label: 'Tableau', domain: 'tableau.com', match: /\btableau\b/i },
  { id: 'oracle', label: 'Oracle', domain: 'oracle.com', match: /\boracle\b/i },
  { id: 'salesforce', label: 'Salesforce', domain: 'salesforce.com', match: /\bsalesforce\b/i },
  { id: 'splunk', label: 'Splunk', domain: 'splunk.com', match: /\bsplunk\b/i },
  { id: 'fortinet', label: 'Fortinet', domain: 'fortinet.com', match: /\bfortinet\b/i },
  {
    id: 'paloalto',
    label: 'Palo Alto Networks',
    domain: 'paloaltonetworks.com',
    match: /\bpalo\s*alto\b/i,
  },
  { id: 'crowdstrike', label: 'CrowdStrike', domain: 'crowdstrike.com', match: /\bcrowdstrike\b/i },
  { id: 'hubspot', label: 'HubSpot', domain: 'hubspot.com', match: /\bhubspot\b/i },
  { id: 'adobe', label: 'Adobe', domain: 'adobe.com', match: /\badobe\b/i },
  { id: 'unity', label: 'Unity', domain: 'unity.com', match: /\bunity\b/i },
  { id: 'epic', label: 'Epic Games', domain: 'epicgames.com', match: /\b(epic games|unreal)\b/i },
  { id: 'mongodb', label: 'MongoDB', domain: 'mongodb.com', match: /\bmongodb\b/i },
  { id: 'redis', label: 'Redis', domain: 'redis.io', match: /\bredis\b/i },
  { id: 'elastic', label: 'Elastic', domain: 'elastic.co', match: /\belastic\b/i },
  { id: 'confluent', label: 'Confluent', domain: 'confluent.io', match: /\bconfluent\b/i },
  { id: 'stanford', label: 'Stanford', domain: 'stanford.edu', match: /\bstanford\b/i },
  { id: 'mit', label: 'MIT', domain: 'mit.edu', match: /\bmit\b/i },
  { id: 'harvard', label: 'Harvard', domain: 'harvard.edu', match: /\bharvard\b/i },
  { id: 'coursera', label: 'Coursera', domain: 'coursera.org', match: /\bcoursera\b/i },
  { id: 'udemy', label: 'Udemy', domain: 'udemy.com', match: /\budemy\b/i },
  { id: 'edx', label: 'edX', domain: 'edx.org', match: /\bedx\b/i },
  { id: 'datacamp', label: 'DataCamp', domain: 'datacamp.com', match: /\bdatacamp\b/i },
  { id: 'pluralsight', label: 'Pluralsight', domain: 'pluralsight.com', match: /\bpluralsight\b/i },
  {
    id: 'freecodecamp',
    label: 'freeCodeCamp',
    domain: 'freecodecamp.org',
    match: /\bfreecodecamp\b/i,
  },
  { id: 'codecademy', label: 'Codecademy', domain: 'codecademy.com', match: /\bcodecademy\b/i },
  { id: 'linkedin', label: 'LinkedIn', domain: 'linkedin.com', match: /\blinkedin\b/i },
  { id: 'forage', label: 'Forage', domain: 'theforage.com', match: /\bforage\b/i },
];

const AGGREGATOR_HOSTS = new Set([
  'theforage.com',
  'coursera.org',
  'udemy.com',
  'edx.org',
  'aiforgood.itu.int',
]);

function extractSafeDomain(url: string | undefined): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed.startsWith('https://')) return '';
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(host)) return '';
    return host;
  } catch {
    return '';
  }
}

function resolveProvider(
  provider: string,
  title: string,
  url: string,
): { id: string; label: string; domain: string; preferVector?: boolean; bg?: string } {
  const cleanProvider = (provider || '').trim();
  const cleanTitle = (title || '').trim();
  const urlHost = extractSafeDomain(url);

  // 1. Prefer explicit provider field match
  if (cleanProvider) {
    const byProvider = PROVIDER_RULES.find((r) => r.match.test(cleanProvider));
    if (byProvider && byProvider.id !== 'forage') {
      return byProvider;
    }
  }

  // 2. Check title (handles entries where provider is "Forage" or "Coursera" for a Deloitte/Google cert)
  if (cleanTitle) {
    const byTitle = PROVIDER_RULES.find(
      (r) => !['coursera', 'udemy', 'edx', 'forage'].includes(r.id) && r.match.test(cleanTitle),
    );
    if (byTitle) return byTitle;
  }

  // 3. Check URL hostname
  if (urlHost) {
    const byUrl = PROVIDER_RULES.find((r) => r.match.test(urlHost));
    if (byUrl) return byUrl;
  }

  // 4. Fallback to aggregator provider if that's all we matched
  if (cleanProvider) {
    const byProviderAny = PROVIDER_RULES.find((r) => r.match.test(cleanProvider));
    if (byProviderAny) return byProviderAny;
  }

  // 5. Use the certificate's own non-aggregator HTTPS hostname to fetch its real logo
  if (urlHost && !AGGREGATOR_HOSTS.has(urlHost)) {
    return {
      id: 'domain',
      label: cleanProvider || urlHost,
      domain: urlHost,
    };
  }

  return {
    id: 'generic',
    label: cleanProvider || 'Provider',
    domain: '',
  };
}

function getInitials(label: string): string {
  const words = label.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'C';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

function VectorFallback({ id, label, size }: { id: string; label: string; size: 'sm' | 'md' }) {
  const iconCls = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';

  if (id === 'microsoft') {
    return (
      <svg viewBox="0 0 24 24" className={iconCls} aria-hidden="true">
        <rect x="2" y="2" width="9" height="9" fill="#F25022" />
        <rect x="13" y="2" width="9" height="9" fill="#7FBA00" />
        <rect x="2" y="13" width="9" height="9" fill="#00A4EF" />
        <rect x="13" y="13" width="9" height="9" fill="#FFB900" />
      </svg>
    );
  }

  if (id === 'redcross') {
    return (
      <svg viewBox="0 0 24 24" className={iconCls} aria-hidden="true">
        <rect x="9.5" y="4" width="5" height="16" rx="0.5" fill="#DC2626" />
        <rect x="4" y="9.5" width="16" height="5" rx="0.5" fill="#DC2626" />
      </svg>
    );
  }

  if (id === 'cisco') {
    return (
      <svg viewBox="0 0 24 24" className={iconCls} aria-hidden="true">
        <g fill="#049FD9">
          <rect x="2" y="11" width="2" height="4" rx="1" />
          <rect x="6" y="8" width="2" height="8" rx="1" />
          <rect x="10" y="5" width="2" height="12" rx="1" />
          <rect x="14" y="8" width="2" height="8" rx="1" />
          <rect x="18" y="11" width="2" height="4" rx="1" />
        </g>
      </svg>
    );
  }

  return (
    <span className="text-2xs font-semibold tabular-nums text-[#374151]">{getInitials(label)}</span>
  );
}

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
  const resolved = resolveProvider(provider, title, url);
  const [failedUrl, setFailedUrl] = useState<string>('');

  const box = size === 'sm' ? 'w-7 h-7 rounded-md' : 'w-9 h-9 rounded-lg';
  const imgSize = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';
  const candidateUrl =
    resolved.domain && !resolved.preferVector
      ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(resolved.domain)}&sz=128`
      : '';
  const showRealLogo = Boolean(candidateUrl) && failedUrl !== candidateUrl;

  return (
    <div
      className={`${box} ${
        resolved.bg || 'bg-white'
      } border border-line flex items-center justify-center shrink-0 overflow-hidden`}
      title={resolved.label}
      aria-label={`${resolved.label} logo`}
    >
      {showRealLogo ? (
        <img
          key={candidateUrl}
          src={candidateUrl}
          alt={resolved.label}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailedUrl(candidateUrl)}
          className={`${imgSize} object-contain`}
        />
      ) : (
        <VectorFallback id={resolved.id} label={resolved.label} size={size} />
      )}
    </div>
  );
}
