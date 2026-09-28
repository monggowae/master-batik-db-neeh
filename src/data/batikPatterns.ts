// Curated SVG pattern generators and sample images for Indonesian Batik motifs
// These generate authentic, rich batik visuals that look stunning on retina screens

export function generateKawungPattern(bg = '#4A2810', fg = '#D4A373', accent = '#F4E0C8'): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80">
    <rect width="80" height="80" fill="${bg}"/>
    <g fill="${fg}" stroke="${accent}" stroke-width="1.5">
      <ellipse cx="40" cy="20" rx="14" ry="9" transform="rotate(45 40 20)"/>
      <ellipse cx="40" cy="20" rx="14" ry="9" transform="rotate(-45 40 20)"/>
      <ellipse cx="40" cy="60" rx="14" ry="9" transform="rotate(45 40 60)"/>
      <ellipse cx="40" cy="60" rx="14" ry="9" transform="rotate(-45 40 60)"/>
      <ellipse cx="20" cy="40" rx="14" ry="9" transform="rotate(45 20 40)"/>
      <ellipse cx="20" cy="40" rx="14" ry="9" transform="rotate(-45 20 40)"/>
      <ellipse cx="60" cy="40" rx="14" ry="9" transform="rotate(45 60 40)"/>
      <ellipse cx="60" cy="40" rx="14" ry="9" transform="rotate(-45 60 40)"/>
      <circle cx="40" cy="40" r="4" fill="${accent}"/>
      <circle cx="0" cy="0" r="5" fill="${accent}"/>
      <circle cx="80" cy="0" r="5" fill="${accent}"/>
      <circle cx="0" cy="80" r="5" fill="${accent}"/>
      <circle cx="80" cy="80" r="5" fill="${accent}"/>
    </g>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function generateParangPattern(bg = '#1E293B', fg = '#38BDF8', line = '#0284C7'): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80">
    <rect width="80" height="80" fill="${bg}"/>
    <g stroke="${fg}" stroke-width="3" fill="none" stroke-linecap="round">
      <line x1="-20" y1="20" x2="60" y2="100"/>
      <line x1="0" y1="0" x2="80" y2="80"/>
      <line x1="20" y1="-20" x2="100" y2="60"/>
    </g>
    <g fill="${fg}">
      <path d="M15,25 Q30,10 40,20 Q25,35 15,25 Z"/>
      <path d="M35,45 Q50,30 60,40 Q45,55 35,45 Z"/>
      <path d="M55,65 Q70,50 80,60 Q65,75 55,65 Z"/>
      <circle cx="28" cy="22" r="3" fill="${line}"/>
      <circle cx="48" cy="42" r="3" fill="${line}"/>
      <circle cx="68" cy="62" r="3" fill="${line}"/>
    </g>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function generateMegaMendungPattern(bg = '#0F172A', cloud1 = '#DC2626', cloud2 = '#EF4444', cloud3 = '#FCA5A5'): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="90" height="70" viewBox="0 0 90 70">
    <rect width="90" height="70" fill="${bg}"/>
    <g>
      <path d="M10,35 Q25,15 45,25 Q65,10 80,30 Q90,45 75,55 Q50,60 30,50 Q10,50 10,35 Z" fill="${cloud1}" opacity="0.95"/>
      <path d="M20,35 Q32,22 45,28 Q60,18 70,32 Q78,42 66,48 Q48,52 34,44 Q22,44 20,35 Z" fill="${cloud2}"/>
      <path d="M30,35 Q38,28 45,32 Q55,26 62,34 Q66,40 58,44 Q46,46 38,40 Q30,40 30,35 Z" fill="${cloud3}"/>
    </g>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function generateSekarJagadPattern(bg = '#78350F', floral = '#F59E0B', leaf = '#10B981'): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80">
    <rect width="80" height="80" fill="${bg}"/>
    <g stroke="${leaf}" stroke-width="1.2" fill="none">
      <path d="M10,10 Q40,30 70,10"/>
      <path d="M10,70 Q40,50 70,70"/>
      <circle cx="40" cy="40" r="18" stroke="${floral}" stroke-width="2"/>
    </g>
    <g fill="${floral}">
      <circle cx="40" cy="22" r="5"/>
      <circle cx="40" cy="58" r="5"/>
      <circle cx="22" cy="40" r="5"/>
      <circle cx="58" cy="40" r="5"/>
      <circle cx="40" cy="40" r="6" fill="#FEF3C7"/>
    </g>
    <g fill="${leaf}">
      <circle cx="28" cy="28" r="3.5"/>
      <circle cx="52" cy="28" r="3.5"/>
      <circle cx="28" cy="52" r="3.5"/>
      <circle cx="52" cy="52" r="3.5"/>
    </g>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function generateLerengPattern(bg = '#18181B', gold = '#CA8A04', line = '#A16207'): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="70" height="70" viewBox="0 0 70 70">
    <rect width="70" height="70" fill="${bg}"/>
    <line x1="-10" y1="10" x2="60" y2="80" stroke="${gold}" stroke-width="4"/>
    <line x1="10" y1="-10" x2="80" y2="60" stroke="${gold}" stroke-width="4"/>
    <line x1="0" y1="35" x2="35" y2="70" stroke="${line}" stroke-width="2" stroke-dasharray="4,4"/>
    <line x1="35" y1="0" x2="70" y2="35" stroke="${line}" stroke-width="2" stroke-dasharray="4,4"/>
    <circle cx="25" cy="45" r="4" fill="${gold}"/>
    <circle cx="45" cy="25" r="4" fill="${gold}"/>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function generateTruntumPattern(bg = '#312E81', gold = '#FBBF24', diamond = '#FDE68A'): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="0 0 60 60">
    <rect width="60" height="60" fill="${bg}"/>
    <g fill="${gold}">
      <polygon points="30,18 34,26 42,30 34,34 30,42 26,34 18,30 26,26"/>
      <circle cx="30" cy="30" r="3" fill="${diamond}"/>
      <circle cx="10" cy="10" r="2"/>
      <circle cx="50" cy="10" r="2"/>
      <circle cx="10" cy="50" r="2"/>
      <circle cx="50" cy="50" r="2"/>
    </g>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function generateSidomuktiPattern(bg = '#581C87', gold = '#FCD34D', maroon = '#991B1B'): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="70" height="70" viewBox="0 0 70 70">
    <rect width="70" height="70" fill="${bg}"/>
    <polygon points="35,10 60,35 35,60 10,35" fill="${maroon}" stroke="${gold}" stroke-width="2"/>
    <g fill="${gold}">
      <circle cx="35" cy="35" r="6"/>
      <circle cx="35" cy="22" r="3"/>
      <circle cx="35" cy="48" r="3"/>
      <circle cx="22" cy="35" r="3"/>
      <circle cx="48" cy="35" r="3"/>
    </g>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function generateTambalPattern(bg = '#14532D', yellow = '#FBBF24', brown = '#78350F'): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="0 0 60 60">
    <rect width="60" height="60" fill="${bg}"/>
    <polygon points="0,0 30,0 0,30" fill="${yellow}"/>
    <polygon points="30,30 60,30 30,60" fill="${brown}"/>
    <polygon points="30,0 60,0 60,30" fill="${bg}" stroke="${yellow}" stroke-width="1.5"/>
    <circle cx="30" cy="30" r="4" fill="#FFFFFF"/>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function generateGurdaPattern(bg = '#831843', gold = '#F59E0B', orange = '#FB923C'): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80">
    <rect width="80" height="80" fill="${bg}"/>
    <g stroke="${gold}" stroke-width="2" fill="${orange}">
      <path d="M40,25 C30,10 10,25 20,45 C30,40 38,35 40,25 Z"/>
      <path d="M40,25 C50,10 70,25 60,45 C50,40 42,35 40,25 Z"/>
      <circle cx="40" cy="50" r="7" fill="${gold}"/>
    </g>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function generateCeplokPattern(bg = '#064E3B', teal = '#2DD4BF', cream = '#FEF3C7'): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="0 0 60 60">
    <rect width="60" height="60" fill="${bg}"/>
    <circle cx="30" cy="30" r="16" fill="none" stroke="${teal}" stroke-width="2.5"/>
    <circle cx="30" cy="30" r="8" fill="${cream}"/>
    <rect x="27" y="5" width="6" height="50" fill="${teal}" rx="3"/>
    <rect x="5" y="27" width="50" height="6" fill="${teal}" rx="3"/>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

// Model main image illustrations
export function generateModelImage(title: string, category: string, color: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="380" viewBox="0 0 320 380">
    <defs>
      <linearGradient id="g_${title.replace(/\s+/g, '')}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#1E293B"/>
        <stop offset="100%" stop-color="${color}"/>
      </linearGradient>
    </defs>
    <rect width="320" height="380" rx="16" fill="url(#g_${title.replace(/\s+/g, '')})"/>
    <!-- Silhouette mannequin / model wearing batik shirt -->
    <g fill="#FFFFFF" opacity="0.12">
      <circle cx="160" cy="90" r="42"/>
      <path d="M100,165 C100,140 130,135 160,135 C190,135 220,140 220,165 L245,350 L75,350 Z"/>
    </g>
    <!-- Batik ornamental collar & chest line -->
    <path d="M135,135 L160,175 L185,135" stroke="#FDE68A" stroke-width="3.5" fill="none" opacity="0.8"/>
    <line x1="160" y1="175" x2="160" y2="350" stroke="#FDE68A" stroke-width="2.5" stroke-dasharray="6,6" opacity="0.7"/>
    
    <!-- Text Badge -->
    <rect x="24" y="300" width="272" height="54" rx="8" fill="#0F172A" fill-opacity="0.85" stroke="#334155"/>
    <text x="36" y="324" font-family="'Plus Jakarta Sans', sans-serif" font-size="14" font-weight="bold" fill="#FFFFFF">${title}</text>
    <text x="36" y="342" font-family="'Plus Jakarta Sans', sans-serif" font-size="11" fill="#94A3B8">${category} &bull; Nusantara Collection</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

// Preset list of available batik pattern choices when admin adds or edits a motif
export const DEFAULT_BATIK_IMAGE = generateKawungPattern('#3E2723', '#D7CCC8', '#BCAAA4');

export function getSafeImage(src?: string | null, fallback = DEFAULT_BATIK_IMAGE): string {
  if (!src || typeof src !== 'string' || src.trim() === '') {
    return fallback;
  }
  return src;
}

// Preset list of available batik pattern choices when admin adds or edits a motif
export const PRESET_BATIK_PATTERNS = [
  { name: 'Kawung Coklat', image: generateKawungPattern('#3E2723', '#D7CCC8', '#BCAAA4') },
  { name: 'Parang Biru Royal', image: generateParangPattern('#0F172A', '#38BDF8', '#0284C7') },
  { name: 'Mega Mendung Indigo', image: generateMegaMendungPattern('#091E3A', '#2563EB', '#60A5FA', '#BFDBFE') },
  { name: 'Mega Mendung Crimson', image: generateMegaMendungPattern('#1C0D13', '#DC2626', '#EF4444', '#FCA5A5') },
  { name: 'Sekar Jagad Emas', image: generateSekarJagadPattern('#451A03', '#F59E0B', '#10B981') },
  { name: 'Lereng Hitam Klasik', image: generateLerengPattern('#18181B', '#EAB308', '#A16207') },
  { name: 'Truntum Bintang Emas', image: generateTruntumPattern('#1E1B4B', '#F59E0B', '#FEF08A') },
  { name: 'Sidomukti Kraton', image: generateSidomuktiPattern('#4C0519', '#FBBF24', '#881337') },
  { name: 'Tambal Pekalongan', image: generateTambalPattern('#14532D', '#FBBF24', '#78350F') },
  { name: 'Gurda Prabu Merah', image: generateGurdaPattern('#831843', '#F59E0B', '#FB923C') },
  { name: 'Ceplok Indigo Keraton', image: generateCeplokPattern('#064E3B', '#2DD4BF', '#FEF3C7') },
  { name: 'Parang Rusak Emas', image: generateParangPattern('#3E1F07', '#F59E0B', '#CA8A04') },
];

