import { useId } from 'react';

export function ClubEmblem() {
  const id = useId();
  return (
    <svg viewBox="0 0 480 302" className="club-emblem" aria-hidden="true">
      <defs>
        <linearGradient id={id} x2=".48" y2="1">
          <stop stopColor="#fffef3" /><stop offset=".56" stopColor="#fff2d9" /><stop offset="1" stopColor="#d6ba89" />
        </linearGradient>
        <g id={id + 'chip'}>
          <circle r="41" fill="currentColor" stroke="#351e17" strokeWidth="2" />
          <circle r="35" fill="none" stroke="#ffe7ac" strokeWidth="10" strokeDasharray="12 15.49" />
          <circle r="28" stroke="#edbf72" strokeWidth="2" fill="none" />
          <circle r="22" stroke="#edbf72" strokeDasharray="2 3" fill="none" />
          <path d="M0 -16 11 0 0 16 -11 0Z" fill="#f6d794" />
        </g>
      </defs>
      <g fill="none" stroke="#e2bd73" opacity=".58">
        <circle cx="240" cy="160" r="149" strokeDasharray="1 6" strokeWidth="3" />
        <circle cx="240" cy="160" r="141" />
        <path d="M15 180H465M15 186H465" />
      </g>
      {['♥','♦','♠'].map((suit, i) => (
        <g key={suit} transform={`translate(240 257) rotate(${[-26,26,0][i]}) translate(-76 ${i === 2 ? -228 : -211})`}>
          <g className="ace" fill={i === 2 ? '#112929' : '#ae302d'} fontFamily="Georgia, serif" textAnchor="middle">
            <rect width="152" height="218" rx="13" fill={`url(#${id})`} stroke="#b29b72" />
            <rect x="6" y="6" width="140" height="206" rx="9" fill="none" stroke="#b58d4a" />
            {[0,180].map(angle => (
              <g key={angle} transform={`rotate(${angle} 76 109)`}>
                <text x="21" y="32" fontSize="26" fontWeight="bold">A</text>
                <text x="21" y="52" fontSize="21">{suit}</text>
                <path d="M45 23H68L76 16 84 23H107 M71 23L76 28 81 23" stroke="#b58d4a" fill="none" />
              </g>
            ))}
            {Array.from({ length: 18 }, (_, n) => (
              <ellipse key={n} cx="76" cy="109" rx="39" ry="58" transform={`rotate(${n * 10} 76 109)`} stroke="#ae8037" opacity=".46" fill="none" strokeWidth=".8" />
            ))}
            <text x="76" y="134" fontSize="87">{suit}</text>
          </g>
        </g>
      ))}
      {['#8a2730','#174642','#b64638'].map((color, i) => (
        <g key={color} color={color} transform={`translate(${[103,367,311][i]} ${[251,249,273][i]}) scale(1 .57)`}>
          {Array.from({ length: [3,5,1][i] }, (_, n) => (
            <use key={n} href={'#' + id + 'chip'} y={-n * 12} />
          ))}
        </g>
      ))}
    </svg>
  );
}
