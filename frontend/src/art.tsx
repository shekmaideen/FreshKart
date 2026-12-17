export function Farm() {
  return (
    <svg aria-hidden="true" viewBox="0 0 560 340" className="farm">
      <circle cx="338" cy="195" r="162" fill="#ffbc44" />
      <path
        fill="#ffdf94"
        d="M155 175q25-38 51-19 13-58 65-26 16-15 37 4l19 41M401 91q27-26 53-12 28-41 53 0l37 12"
      />
      <path fill="#81ad67" d="M0 312Q120 136 341 254Q483 148 620 182V360H0" />
      <path fill="#427c51" d="M0 318Q176 182 397 317L601 191V343H0" />
      <path d="M450 219v-41l35-28 34 28v41z" fill="#ffeed5" />
      <path
        fill="#bc402e"
        d="M440 183l45-40 45 40h-12l-33-27-33 27zm34 35v-25h21v25"
      />
      <path fill="#245d46" d="M150 340Q393 188 610 225V360Z" />
      {[0, 1, 2, 3, 4].map((i) => (
        <path
          key={i}
          d={"M" + (200 + i * 80) + " 350Q" + (316 + i * 49) + " 242 545 226"}
          stroke="#528659"
          fill="none"
          strokeWidth="5"
        />
      ))}
      <path
        fill="#102f2a"
        d="M220 211Q120 37 40 184q66-54 105 3Q40 127 34 264q43-72 120-38Q50 201 83 318q41-67 129-45Z"
      />
      <path
        d="M58 171Q135 103 192 212M54 231Q107 166 177 226M100 280Q132 226 194 240"
        fill="none"
        stroke="#499268"
        strokeWidth="6"
      />
      <path
        d="M281 98Q221 62 256 46q12-3 21 13-8-56 19-50 12 3 11 39 25-59 44-32 6 13-13 36 51-32 46 2-3 17-50 43"
        fill="#f25231"
      />
      <path d="M330 120q53 38 24 58-35 9-41-44" fill="#cf3422" />
      <path d="M340 96l55 26-57 8" fill="#f99726" />
      <path
        d="M138 202Q254 224 251 135Q251 55 311 64Q360 70 351 126Q347 153 375 202Q420 294 316 358H221Q154 293 138 202"
        fill="#fff4d7"
      />
      <path
        d="M165 225Q229 206 301 240Q292 320 207 293Q152 270 130 226Z"
        fill="#f9a23d"
      />
      <path
        d="M169 241q55 31 89 8M184 261q45 27 77 5M266 155l-6 31m23-24 1 32m15-36 8 37m12-45 13 37"
        stroke="#d97226"
        strokeWidth="6"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="321" cy="101" r="12" fill="#122c25" />
      <circle cx="325" cy="97" r="4" fill="white" />
    </svg>
  );
}
export function Cut({ p }) {
  if (p.image) return <img className="cut" src={p.image} alt={p.name} />;
  const n = p.art ?? 0;
  const shape = [
    "M-40 -17Q-38 -43 -4 -34L32 -25Q49 -12 31 26Q16 42 -23 26Q-43 19 -40 -17",
    "M-72 28C-46 -21 4 -63 51 -34C111 9 37 65 -63 44Q-79 43 -72 28",
    "M-56 -14Q-21 -14 2 -36C87 -57 87 58 10 36Q-16 12 -56 12Z",
    "M-58 -6Q-27 -67 19 -22L55 24Q69 45 36 34L-6 5Q-58 41 -58 -6",
    "M-26 -12L21 -12Q38 5 20 14H-20Q-39 3 -26 -12",
    "M-80 -19Q-114 -58 -63 -58Q-3 -100 61 -57Q104 -67 79 -6Q104 63 39 61Q-10 84 -76 41Z",
  ][n];
  return (
    <svg viewBox="0 0 340 185" className="cut" aria-label={p.name}>
      <defs>
        <linearGradient id={"pink" + n} x2=".4" y2="1">
          <stop stopColor="#ffe0ca" />
          <stop offset=".6" stopColor="#f59986" />
          <stop offset="1" stopColor="#d95c56" />
        </linearGradient>
      </defs>
      <ellipse cx="170" cy="99" rx="127" ry="78" fill="#28231a" opacity=".11" />
      <ellipse
        cx="170"
        cy="90"
        rx="127"
        ry="78"
        fill="#fffdf8"
        stroke="#fff"
        strokeWidth="6"
      />
      <ellipse
        cx="170"
        cy="90"
        rx="110"
        ry="65"
        stroke="#e5dcc9"
        fill="#f4f0e8"
      />
      {Array.from({ length: [6, 2, 3, 3, 22, 1][n] }, (_, i) => (
        <g
          key={i}
          transform={
            "translate(" +
            [
              110 + (i % 3) * 58,
              145 + i * 48,
              164,
              155,
              111 + (i % 5) * 30,
              170,
            ][n] +
            " " +
            [
              65 + Math.floor(i / 3) * 49,
              67 + i * 42,
              55 + i * 35,
              55 + i * 33,
              52 + Math.floor(i / 5) * 20,
              92,
            ][n] +
            ") rotate(" +
            [i * 47, -16, 14 - i * 15, i * 23 - 25, i * 71, -10][n] +
            ")"
          }
        >
          {n === 2 && (
            <path
              fill="#ffedce"
              stroke="#d4ab86"
              d="M-48 -7h-22q-18-14-17 7-1 18 17 7h22Z"
            />
          )}
          <path
            d={shape}
            fill={"url(#pink" + n + ")"}
            stroke="#be6656"
            strokeWidth="1.4"
          />
          <path
            d="M-18 -12Q0 -22 15 -16M-10 -4Q5 -10 19 -7"
            stroke="#fff1de"
            fill="none"
            opacity=".6"
            strokeLinecap="round"
            strokeWidth="3"
          />
        </g>
      ))}
      <g transform="translate(234 154) rotate(-45)" fill="#386343">
        <path stroke="#467744" strokeWidth="3" d="M0 0H92" />
        {Array.from({ length: 7 }, (_, i) => (
          <path
            key={i}
            transform={"translate(" + i * 11 + " 0)"}
            d="M0 0Q7 -17 24 -16L3 0 24 16Q9 16 0 0"
          />
        ))}
      </g>
      <circle
        cx="82"
        cy="62"
        r="21"
        fill="#ffcf3d"
        stroke="#fff6c1"
        strokeWidth="4"
      />
      {[0, 45, 90, 135].map((a) => (
        <path
          key={a}
          transform={"rotate(" + a + " 82 62)"}
          d="M61 62h42"
          stroke="#fff9ce"
          strokeWidth="2"
        />
      ))}
    </svg>
  );
}
