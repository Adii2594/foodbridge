// Inline SVG so the hero needs no external images
export default function HeroIllustration() {
  return (
    <svg viewBox="0 0 480 440" role="img" aria-label="A crate of fresh food ready to be shared" className="hero__svg">
      <circle cx="240" cy="215" r="195" fill="var(--forest-100)" />
      <circle cx="240" cy="215" r="140" fill="var(--forest-200)" opacity=".55" />
      <path d="M96 120c18-30 52-34 74-14-16 30-50 38-74 14z" fill="var(--forest-600)" opacity=".5" />
      <path d="M392 300c-22 26-58 26-76 0 22-24 58-26 76 0z" fill="var(--forest-600)" opacity=".5" />
      <ellipse cx="150" cy="262" rx="44" ry="28" fill="#e6b26a" />
      <path d="M118 256c14-8 28-8 40 0M140 246c12-6 24-4 34 4" stroke="#c98d43" strokeWidth="4" fill="none" strokeLinecap="round" />
      <circle cx="205" cy="205" r="52" fill="var(--orange-500)" />
      <circle cx="283" cy="198" r="44" fill="#d4533b" />
      <circle cx="322" cy="238" r="34" fill="#8fbf6a" />
      <path d="M205 153c-10-28 12-40 26-40 2 22-8 36-26 40z" fill="var(--forest-700)" />
      <path d="M283 154c-8-22 8-32 22-32 2 18-6 28-22 32z" fill="var(--forest-700)" />
      <rect x="100" y="256" width="280" height="124" rx="20" fill="var(--forest-800)" />
      <rect x="100" y="256" width="280" height="24" rx="12" fill="var(--forest-900)" />
      <g stroke="var(--forest-600)" strokeWidth="7" strokeLinecap="round">
        <path d="M146 304v58M196 304v58M246 304v58M296 304v58M346 304v58" />
      </g>
    </svg>
  );
}
