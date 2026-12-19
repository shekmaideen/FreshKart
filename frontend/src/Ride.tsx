export function Ride() {
  return (
    <svg className="ride" viewBox="0 0 640 395" aria-hidden="true">
      <defs>
        <linearGradient id="sun" x2="0" y2="1">
          <stop stopColor="#ffefae" />
          <stop offset="1" stopColor="#ffae4f" />
        </linearGradient>
        <linearGradient id="paint" x2=".25" y2="1">
          <stop stopColor="#ffde70" />
          <stop offset=".52" stopColor="#ffb02e" />
          <stop offset="1" stopColor="#f2751b" />
        </linearGradient>
        <linearGradient id="shell" x2=".55" y2="1">
          <stop stopColor="white" />
          <stop offset=".75" stopColor="#fff3d6" />
          <stop offset="1" stopColor="#edbe80" />
        </linearGradient>
        <linearGradient id="bike" x2=".25" y2="1">
          <stop stopColor="#5ce7ad" />
          <stop offset=".52" stopColor="#20be86" />
          <stop offset="1" stopColor="#06785a" />
        </linearGradient>
      </defs>
      <circle cx="348" cy="202" r="174" fill="url(#sun)" />
      {[192, 211].map((r) => (
        <circle
          key={r}
          cx="348"
          cy="202"
          r={r}
          stroke="#fff9ce"
          opacity=".2"
          fill="none"
        />
      ))}
      <g fill="#fff4cd" opacity=".85">
        <path d="M61 112q15-18 33-15c6-33 53-34 63-8q28-7 43 23Z" />
        <path d="M452 155q12-18 25-16 13-33 47-13 24-6 37 29Z" />
      </g>
      <path fill="#367e68" d="M80 325Q205 210 394 257T660 207V410H80Z" />
      <path fill="#195b4c" d="M0 369Q138 236 342 314Q481 199 651 252V400H0Z" />
      <g fill="none" strokeLinecap="round">
        <path
          d="M26 290Q-16 186 95 186T205 212M494 241Q606 238 568 123"
          strokeDasharray="6 10"
          stroke="#f9edbb"
          strokeWidth="3"
          opacity=".7"
        />
        <path
          stroke="#fffae6"
          strokeWidth="4"
          d="M519 56v22m-11-11h22M80 237v14m-7-7h14M598 192v14m-7-7h14"
        />
        <path
          stroke="#fff7d5"
          opacity=".7"
          strokeWidth="5"
          d="M41 301h74M74 315h77M102 329h26M524 318h66M547 331h20"
        />
      </g>
      <g transform="translate(558 95) rotate(12)">
        <path fill="#ff7746" d="M0 42C-75-25 4-65 29-20Q46 4 0 42" />
        <circle cy="-6" r="13" fill="#fff9e0" />
      </g>
      <ellipse
        cx="328"
        cy="363"
        rx="226"
        ry="13"
        fill="#052d27"
        opacity=".46"
      />
      {[207, 459].map((x) => (
        <g key={x} transform={"translate(" + x + " 315)"}>
          <circle r="49" fill="#102c31" />
          <circle r="36" fill="#365156" />
          <circle r="29" fill="#fff2cf" />
          <circle r="19" fill="#8caaa5" />
          <circle r="10" fill="#23443e" />
          <path
            d="M-41 -4a41 41 0 0 1 80 -9"
            stroke="#54726a"
            fill="none"
            strokeWidth="3"
          />
        </g>
      ))}
      <g className="rider">
        <path stroke="#263637" strokeWidth="14" d="M460 316l-43-95" />
        <path fill="url(#paint)" d="M391 297q32-86 116-25l10 18q-67-20-126 7" />
        <path
          d="M188 246h121l27 55h43q38-38 12-107l27-3q48 63-20 139h-109l-40-54h-93Z"
          fill="url(#paint)"
        />
        <path
          d="M293 322h103"
          stroke="#203936"
          strokeWidth="11"
          strokeLinecap="round"
        />
        <path fill="url(#paint)" d="M376 198l54-17 7 37-52-5Z" />
        <ellipse
          cx="432"
          cy="199"
          rx="12"
          ry="21"
          fill="#fff7d0"
          stroke="#e98422"
          strokeWidth="4"
        />
        <rect x="202" y="223" width="126" height="30" rx="14" fill="#233937" />
        <path
          d="M146 300Q146 237 224 241Q282 238 316 304L301 314H163Z"
          fill="url(#paint)"
        />
        <path
          d="M174 266q54-37 108 12"
          fill="none"
          stroke="#ffde78"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <rect x="147" y="275" width="15" height="22" rx="6" fill="#fc5d39" />
        <rect x="187" y="300" width="102" height="26" rx="13" fill="#405454" />
        <circle cx="207" cy="313" r="8" fill="#9db1a8" />
        <g transform="rotate(-5 175 187)">
          <rect
            x="118"
            y="150"
            width="117"
            height="91"
            rx="14"
            fill="url(#bike)"
          />
          <rect
            x="113"
            y="145"
            width="127"
            height="27"
            rx="10"
            fill="#58e6a6"
          />
          <path stroke="#107858" strokeWidth="4" d="M119 172h115" />
          <text
            x="176"
            y="209"
            fontFamily="Segoe UI,sans-serif"
            fontWeight="900"
            fontSize="19"
            letterSpacing="-1"
            fill="#073f32"
            textAnchor="middle"
          >
            FreshKart
          </text>
        </g>
        <path
          d="M296 208q65-7 61 36l-9 35"
          stroke="#e88b21"
          strokeWidth="19"
          fill="none"
        />
        <path d="M328 297l4-28 31 1q26 10 17 27" fill="#f45935" />
        <path
          d="M330 295h49"
          stroke="#fff7d8"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path
          fill="url(#shell)"
          d="M248 226Q219 162 270 126Q249 40 333 45Q404 55 382 134L345 160Q365 206 311 233Q270 246 248 226"
        />
        <path d="M358 125q39 21 11 35-20 3-18-24" fill="#ef492d" />
        <path d="M375 105l41 22-44 5Z" fill="#f78215" />
        <circle cx="351" cy="110" r="9" fill="#172e29" />
        <circle cx="354" cy="107" r="3" fill="white" />
        <ellipse cx="334" cy="131" rx="11" ry="6" fill="#ffb699" />
        <path d="M275 149q-34-43-83-28l14 10-34 9q69 21 103 9" fill="#ef4224" />
        <path d="M267 141q34 21 82 11l1 17q-52 17-94-9Z" fill="#ff6042" />
        <path
          d="M251 118Q226 45 298 26Q369 10 390 83l-79 11-14 40Z"
          fill="url(#bike)"
        />
        <path
          d="M272 110q-25-49 24-79M289 108Q262 62 313 26"
          stroke="#ffdb68"
          strokeWidth="6"
          fill="none"
        />
        <path
          d="M320 92l78-12"
          stroke="#104d40"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <circle cx="297" cy="113" r="25" fill="#096e58" />
        <circle cx="297" cy="113" r="17" fill="#48cf99" />
        <path
          d="M358 209l36-9"
          stroke="#173c38"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d="M282 175q-15 31 34 42 38 6 57-18 6-12-13-11l-23 1q-23-30-55-14"
          fill="url(#shell)"
          stroke="#efc68b"
          strokeWidth="2"
        />
      </g>
    </svg>
  );
}
