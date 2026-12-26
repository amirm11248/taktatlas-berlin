// A schematic Berlin streetscape. The sign follows the selected proposal.
export default function Skyline({
  line,
  panorama = false,
}: {
  line: string;
  panorama?: boolean;
}) {
  const buildings = [
    [65, 95, 115],
    [160, 110, 142],
    [270, 98, 94],
    [368, 123, 136],
    [491, 118, 107],
    [609, 125, 165],
    [734, 95, 142],
  ];
  return (
    <svg
      className="skyline"
      aria-hidden="true"
      viewBox="0 0 820 470"
      fill="none"
    >
      <defs>
        <pattern
          id="windows"
          width="23"
          height="31"
          patternUnits="userSpaceOnUse"
        >
          <path fill="#38536a" d="M3 5h11v18H3z" />
          <path stroke="white" opacity=".8" d="M8 5v18M3 11h11" />
        </pattern>
        <g id="tree">
          <path d="M0 0v-95" stroke="#183640" strokeWidth="7" />
          <path
            fill="#17756b"
            d="M0-148c-22 0-42 71-42 92a42 42 0 0084 0c0-21-19-92-42-92"
          />
          <path
            fill="#10554f"
            d="M0-148v134a42 42 0 0042-42c0-21-19-92-42-92"
          />
          <path
            d="M0 0v-112m0 65-19-23m19 6 18-21"
            stroke="#173840"
            strokeWidth="4"
          />
        </g>
        <g id="wheel">
          <circle r="27" fill="#162233" />
          <circle r="15" fill="#bfced5" />
          <circle r="8" fill="#4a5860" />
          <circle r="3" fill="#fff" />
        </g>
        <path
          id="cloud"
          d="M0 0q1-19 27-19 17-44 62-15 18-6 28 12 33-1 35 22Z"
          fill="#fff"
        />
      </defs>
      {panorama && (
        <g className="outer-clouds">
          {[-870, -430, -50, 830, 1200, 1540].map((x, i) => (
            <use key={x} href="#cloud" x={x} y={65 + 65 * (i % 2)} />
          ))}
        </g>
      )}
      <circle className="sunrise" cx="542" cy="197" r="141" fill="#ffda16" />
      <g className="drift">
        <use href="#cloud" x="146" y="146" />
        <use href="#cloud" x="624" y="92" />
        <use href="#cloud" transform="translate(465 121) scale(.5)" />
      </g>
      <path
        d="M238 74q8-2 12 6 4-9 13-9m15-22q7-3 11 4 2-7 11-8m-7 56q6-2 10 5 5-7 10-7"
        stroke="#182d3b"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <g className="far-city">
        {panorama &&
          Array.from({ length: 42 }, (_, i) => (
            <rect
              key={i}
              x={i * 72 - 1040}
              y={172 + ((i * 61) % 110)}
              width={66}
              height={180}
              fill="#abd0d9"
            />
          ))}
        <path
          fill="#99c6d3"
          d="M28 369v-90h47v-49h48v37h54V150h47v72h83v-44h50v94h60v-70h28v-28h41v54h96v-75h51v96h60v-42h89v160z"
        />
        <g transform="translate(355 0)">
          <path fill="#fdfcf1" d="M-16 324-5 116H5L17 324z" />
          <path fill="#49647c" d="M0 116H6L18 324H0Z" />
          <path d="M0 8v105" stroke="#fff" strokeWidth="5" />
          <path
            d="M0 8v105"
            stroke="#e84f39"
            strokeWidth="5"
            strokeDasharray="9 9"
          />
          <path d="M-6 77h12v40h-12z" fill="#324451" />
          <circle cy="124" r="32" fill="#425e77" />
          <path d="M-32 124a32 32 0 0164 0" fill="#fff" />
          <path d="M-28 109h56M-32 120h64" stroke="#1b344c" strokeWidth="6" />
          <path d="M-19 133h38" stroke="#a9c5d6" strokeWidth="5" />
        </g>
      </g>
      <g className="houses">
        {panorama &&
          [-1600, -800, 760, 1560].map((x, i) => (
            <use key={i} href="#houses-row" x={x} />
          ))}
        <g id="houses-row">
          {buildings.map(([x, w, h], i) => (
            <g key={x} transform={`translate(${x} ${355 - h})`}>
              <path
                d={`M-4 0l17-26h${w - 26}l17 26Z`}
                fill={i % 2 ? "#965546" : "#af6542"}
              />
              <path d="M20-12v-28h11v28" fill="#985144" />
              <rect
                width={w}
                height={h}
                fill={["#f5edd6", "#ed9169", "#ffd69c", "#fffae7"][i % 4]}
              />
              <rect
                x="10"
                y="6"
                width={w - 19}
                height={h - 7}
                fill="url(#windows)"
              />
              <path d={`M0 0H${w}`} stroke="#fff" strokeWidth="5" />
            </g>
          ))}
        </g>
        {panorama && (
          <g>
            <rect x="-2000" y="350" width="4800" height="22" fill="#326054" />
            {[
              -1200, -890, -620, -565, -280, -90, -24, 784, 870, 1080, 1138,
              1320, 1690,
            ].map((x, i) => (
              <use
                key={x}
                href="#tree"
                transform={`translate(${x} 367) scale(${1 + (i % 3) * 0.33})`}
              />
            ))}
            {[-780, -235, 925, 1250].map((x) => (
              <g key={x} transform={`translate(${x} 0)`}>
                <path
                  d="M0 370V202q0-30 30-30h24"
                  stroke="#304050"
                  strokeWidth="5"
                />
                <rect
                  x="31"
                  y="166"
                  width="42"
                  height="11"
                  rx="5"
                  fill="#304050"
                />
                <path d="M37 179H68" stroke="white" strokeWidth="4" />
              </g>
            ))}
          </g>
        )}
        <use href="#tree" transform="translate(666 368) scale(1.43)" />
        <use href="#tree" transform="translate(729 371) scale(.89)" />
        <use href="#tree" transform="translate(135 366) scale(1.14)" />
        <use href="#tree" transform="translate(69 370) scale(.74)" />
      </g>
      {panorama && (
        <g>
          <rect x="-2000" width="4800" y="361" height="21" fill="#fff9df" />
          <rect x="-2000" width="4800" y="382" height="62" fill="#354660" />
          <rect x="-2000" width="4800" y="444" height="26" fill="#6098b2" />
          <path
            d="M-1967 428H2810"
            stroke="white"
            strokeDasharray="58 41"
            strokeWidth="4"
          />
          <path
            d="M-1967 453H2810"
            stroke="#c6e8ed"
            strokeDasharray="127 66 44 31"
            strokeWidth="3"
          />
        </g>
      )}
      <path fill="#fff9df" d="M23 361H820v21H23z" />
      <path fill="#354660" d="M0 382H820v62H0z" />
      <path
        stroke="#fff"
        strokeWidth="4"
        strokeDasharray="58 41"
        d="M13 428H820"
      />
      <path fill="#6098b2" d="M18 444H820v26H18z" />
      <path
        d="M100 453h124m27 6h150m103-7h93m42 9h146"
        stroke="#d3f0f8"
        strokeWidth="4"
      />
      <g fill="#18384b">
        <path d="M580 375V219" stroke="#243445" strokeWidth="6" />
        <circle
          cx="580"
          cy="213"
          r="24"
          fill="#ffd623"
          stroke="#16705a"
          strokeWidth="5"
        />
        <path
          d="M572 200v26m16-26v26m-16-13h16"
          stroke="#16705a"
          strokeWidth="6"
        />
      </g>
      {panorama && (
        <g className="traveller">
          <ellipse
            cx="538"
            cy="374"
            rx="19"
            ry="3"
            fill="#34455b"
            opacity=".3"
          />
          <path
            d="M531 337l-6 34h-6m23-34 7 34h6"
            stroke="#182f44"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <path d="M534 302q-13 0-13 18v22h26v-23q0-17-13-17" fill="#cd4b32" />
          <path d="M526 315q-11 0-11 13v9h12z" fill="#192d3e" />
          <circle cx="537" cy="297" r="10" fill="#905039" />
          <path d="M527 300q-7-16 8-16 10 0 13 9h-10l-6 10" fill="#253041" />
        </g>
      )}
      <g className="coach">
        <g id="vehicle">
          <ellipse
            cx="371"
            cy="409"
            rx="211"
            ry="7"
            fill="#14243a"
            opacity=".65"
          />
          <rect x="229" y="237" width="222" height="19" rx="9" fill="#fff" />
          <path
            d="M165 265q0-16 16-16h343q19 0 23 22l13 73v41H165Z"
            fill="#ffd313"
          />
          <path d="M165 264h362q9 0 11 12l12 59H165Z" fill="#182939" />
          {Array.from({ length: 6 }, (_, i) => (
            <g key={i} transform={`translate(${174 + i * 45},273)`}>
              <rect width="39" height="52" rx="2" fill="#7397ae" />
              <path fill="#b8e4ed" d="M0 0h39L0 41z" opacity=".5" />
              {i !== 2 && (
                <path
                  d="M5 52q0-17 13-17a10 10 0 1110 0q10 3 10 17"
                  fill="#293d53"
                />
              )}
            </g>
          ))}
          <path d="M310 269h54v110h-54Zm143 0h48v110h-48Z" fill="#142537" />
          <path
            d="M324 275v92m26 0v-92m116 0v92m22 0v-92"
            stroke="#58788a"
            strokeWidth="17"
          />
          <path d="M510 273h20l10 52h-30z" fill="#c6ecfa" />
          <text x="205" y="361" fill="#101820" fontSize="22" fontWeight="850">
            {line}
          </text>
          <rect x="165" y="376" width="396" height="11" rx="4" fill="#17283c" />
          <path d="M541 362h19" stroke="white" strokeWidth="10" />
          <path d="M165 350h9" stroke="#cc4125" strokeWidth="21" />
          <use href="#wheel" x="252" y="383" />
          <use href="#wheel" x="418" y="383" />
        </g>
      </g>
      {panorama && <use className="scheduled" href="#vehicle" />}
      {panorama && (
        <g className="front-trees">
          {[-985, -675, -455, 1210, 1420, 1720].map((x) => (
            <use
              key={x}
              href="#tree"
              transform={`translate(${x} 535) scale(2.4)`}
            />
          ))}
        </g>
      )}
    </svg>
  );
}
