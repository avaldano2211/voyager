import type { ReactNode } from "react";
import type { SceneName } from "@/lib/trips";

// Flat landscapes in the style of old travel posters. Each one is drawn on an
// 800 by 500 canvas with the subject near the middle, so it can be cropped both
// as a tall poster and as a wide banner.

const SKY: Record<SceneName, string> = {
  playa: "#ffd59a",
  ciudad: "#f7b7a3",
  montana: "#c3e2dc",
  desierto: "#f9b567",
  nieve: "#1b2c5a",
  carretera: "#f3c6cf",
};

function Sun({ x, y, r, color, glow }: { x: number; y: number; r: number; color: string; glow: string }) {
  return (
    <g className="scene-sun">
      <circle cx={x} cy={y} r={r * 2.3} fill={glow} opacity=".28" />
      <circle cx={x} cy={y} r={r * 1.6} fill={glow} opacity=".4" />
      <circle cx={x} cy={y} r={r} fill={color} />
    </g>
  );
}

function Pine({ x, y, s, color }: { x: number; y: number; s: number; color: string }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${s})`}
      fill={color}
      d="M0-70 16-42H9L24-20H14L31 4H4V16H-4V4H-31L-14-20H-24L-9-42H-16Z"
    />
  );
}

function Building({ x, top, w, color, light }: { x: number; top: number; w: number; color: string; light?: string }) {
  const windows: ReactNode[] = [];
  if (light)
    for (let row = 0; top + 16 + row * 24 < 400; row++)
      for (let col = 0; col < Math.floor((w - 12) / 16); col++)
        // A fixed pattern that looks random, so server and browser agree.
        if ((row * 7 + col * 5 + x) % 4 !== 0)
          windows.push(
            <rect key={`${row}-${col}`} x={x + 10 + col * 16} y={top + 16 + row * 24} width="7" height="11" fill={light} />,
          );
  return (
    <>
      <rect x={x} y={top} width={w} height={500 - top} fill={color} />
      {windows}
    </>
  );
}

const DRAWINGS: Record<SceneName, ReactNode> = {
  playa: (
    <>
      <Sun x={430} y={245} r={62} color="#ff7347" glow="#ffab72" />
      <path fill="#1f8596" d="M0 268H800V500H0Z" />
      <path fill="#ffb27a" d="M388 276h84v5h-84zM372 292h108v5H372zM396 308h66v5h-66zM380 325h92v4h-92z" />
      <path fill="#2f9fab" d="M0 318q50-9 100 0t100 0 100 0 100 0 100 0 100 0 100 0 100 0V500H0Z" />
      <path fill="#dff3ec" d="M0 372q90-26 200-8t220 4 190-14 190 6V500H0Z" />
      <path fill="#f6dfb0" d="M0 386q90-24 200-8t220 4 190-14 190 6V500H0Z" />
      <path fill="#f2f6ee" d="M548 226l34 58h-34zM542 212v72h-38z" />
      <path fill="#14424c" d="M496 288h98l-14 16h-70z" />
      <path fill="#14424c" d="M258 440q-4-130 34-222l9 4q-30 90-22 218z" />
      <g fill="#14424c" transform="translate(296 218)">
        <path d="M0 0Q-44-50-112-20Q-54-26 0 8Z" />
        <path d="M0 0Q-60-14-104 46Q-50 6 0 10Z" />
        <path d="M0 0Q-34 30-36 88Q-12 34 8 8Z" />
        <path d="M0 0Q12-60 78-66Q28-36 8 8Z" />
        <path d="M0 0Q56-34 108 8Q52-8 2 10Z" />
        <path d="M0 0Q52 6 72 66Q40 20 0 10Z" />
      </g>
      <path fill="#d9534a" d="M424 400q56-54 112 0z" />
      <path fill="#fff1d6" d="M461 400q19-54 38 0z" />
      <path fill="#14424c" d="M478 370h4v66h-4z" />
      <path fill="#1d5c66" d="M388 428h74l10 8h-84z" />
    </>
  ),
  ciudad: (
    <>
      <Sun x={452} y={196} r={66} color="#fff0cb" glow="#ffd7ae" />
      <g>
        <Building x={0} top={262} w={90} color="#c9788a" />
        <Building x={104} top={224} w={70} color="#c9788a" />
        <Building x={190} top={250} w={88} color="#c9788a" />
        <Building x={300} top={206} w={64} color="#c9788a" />
        <Building x={380} top={246} w={100} color="#c9788a" />
        <Building x={500} top={218} w={74} color="#c9788a" />
        <Building x={590} top={256} w={96} color="#c9788a" />
        <Building x={700} top={230} w={100} color="#c9788a" />
      </g>
      <Building x={40} top={304} w={92} color="#8b4266" light="#f3a77f" />
      <Building x={146} top={268} w={76} color="#8b4266" light="#f3a77f" />
      <path fill="#8b4266" d="M332 176l5-58 5 58 20 48v276h-50V224z" />
      <Building x={246} top={312} w={74} color="#8b4266" light="#f3a77f" />
      <path fill="#8b4266" d="M404 318a52 52 0 0 1 104 0v182H404zM453 246h6v26h-6z" />
      <Building x={530} top={284} w={82} color="#8b4266" light="#f3a77f" />
      <Building x={640} top={310} w={120} color="#8b4266" light="#f3a77f" />
      <path fill="#3b2250" d="M0 386H800V500H0Z" />
      <path fill="#3b2250" d="M0 360h60v40H0zM210 352l34-20 34 20v50h-68zM372 366h70v40h-70zM556 346l30-18 30 18v60h-60zM706 356h94v40h-94z" />
      <path fill="#57336b" d="M0 430H800V500H0Z" />
      <path fill="#f3a77f" opacity=".75" d="M400 440h104v4H400zM420 454h70v4h-70zM384 468h124v4H384z" />
      <path fill="#3b2250" d="M0 424h800v8H0z" />
    </>
  ),
  montana: (
    <>
      <Sun x={300} y={176} r={54} color="#fff7d9" glow="#eef3d3" />
      <path fill="#8fbfbf" d="M0 330L110 226 190 290 320 196 430 300 560 210 680 300 800 232V500H0Z" />
      <path fill="#4f8b93" d="M120 420L424 122 700 420Z" />
      <path fill="#3d737d" d="M424 122L700 420H470L446 300 462 220Z" />
      <path fill="#f7fbf4" d="M424 122L340 204l26-6 20 22 24-26 20 28 18-22 30 18 16-20z" />
      <path fill="#2f6069" d="M0 372L120 296 260 392 380 340 540 412 660 316 800 388V500H0Z" />
      <path fill="#a9d4d2" d="M250 416q170-24 330 2l60 22H190z" />
      <path fill="#1d444c" d="M0 430q200-34 400 6t400-16V500H0Z" />
      <Pine x={70} y={432} s={1.15} color="#1d444c" />
      <Pine x={130} y={436} s={0.8} color="#1d444c" />
      <Pine x={206} y={438} s={1.3} color="#16363d" />
      <Pine x={262} y={446} s={0.9} color="#16363d" />
      <Pine x={560} y={446} s={1.05} color="#16363d" />
      <Pine x={612} y={438} s={1.5} color="#16363d" />
      <Pine x={690} y={436} s={0.95} color="#1d444c" />
      <Pine x={750} y={434} s={1.3} color="#1d444c" />
    </>
  ),
  desierto: (
    <>
      <Sun x={384} y={204} r={70} color="#fff3cd" glow="#ffd98d" />
      <path fill="#e88a4a" d="M0 300h60l14-62h86l16 62h104l10-36h52l8 36h110l18-92h110l20 92h192v200H0Z" />
      <path fill="#d56a3c" d="M478 300l18-92h34l-10 92z" />
      <path fill="#cf5f38" d="M0 340Q160 268 330 334T800 300V500H0Z" />
      <path fill="#ab422f" d="M0 400Q220 306 440 384T800 350V500H0Z" />
      <path fill="#7e2b2b" d="M0 458Q180 380 400 436T800 410V500H0Z" />
      <g fill="none" stroke="#3f2a33" strokeLinecap="round">
        <path strokeWidth="22" d="M528 446V286" />
        <path strokeWidth="15" d="M528 384h-40v-46M528 362h38v-52" />
        <path strokeWidth="14" d="M268 440v-76" />
        <path strokeWidth="10" d="M268 412h24v-26" />
      </g>
    </>
  ),
  nieve: (
    <>
      <path fill="#2b5f86" opacity=".7" d="M0 190Q160 60 340 140T800 60V150Q600 240 400 210T0 290Z" />
      <path fill="#4fb59b" opacity=".65" d="M0 160Q200 60 380 130T800 90V130Q600 190 400 176T0 230Z" />
      <path fill="#a5e6c0" opacity=".55" d="M0 150Q200 76 400 132T800 100V112Q600 156 400 148T0 172Z" />
      <g fill="#fff">
        {[[70, 60], [150, 100], [232, 44], [330, 74], [452, 48], [520, 96], [610, 36], [700, 70], [290, 178], [660, 176], [560, 190]].map(
          ([x, y]) => (
            <circle key={x} cx={x} cy={y} r={x % 3 === 0 ? 2.6 : 1.8} />
          ),
        )}
      </g>
      <path fill="#7f9cc9" d="M0 320L120 226 230 306 362 196 500 310 640 220 800 322V500H0Z" />
      <path fill="#dfeaf7" d="M362 196l-52 44 24-4 16 16 20-16 22 14 18-18zM640 220l-40 26 20 2 18 12 20-14 24 6zM120 226l-34 26 18 0 14 12 16-14 20 2z" />
      <path fill="#b9cdea" d="M0 356Q200 296 420 350T800 330V500H0Z" />
      <Pine x={220} y={380} s={1.2} color="#21406b" />
      <Pine x={270} y={388} s={0.9} color="#21406b" />
      <Pine x={560} y={382} s={1.35} color="#21406b" />
      <Pine x={612} y={386} s={0.95} color="#21406b" />
      <Pine x={90} y={384} s={1.1} color="#21406b" />
      <Pine x={716} y={384} s={1.15} color="#21406b" />
      <path fill="#eef4fb" d="M0 404Q240 350 460 394T800 380V500H0Z" />
      <path fill="#6d3b35" d="M350 346h108v60H350z" />
      <path fill="#fff" d="M334 352l70-50 70 50-8 8-62-42-62 42z" />
      <path fill="#4d2a2a" d="M356 350l48-32 48 32z" />
      <path fill="#ffd36b" d="M366 364h22v20h-22zM420 364h22v20h-22z" />
      <path fill="#4d2a2a" d="M396 372h16v34h-16z" />
    </>
  ),
  carretera: (
    <>
      <Sun x={400} y={232} r={64} color="#ff8661" glow="#ffb7a0" />
      <path fill="#a7a1c9" d="M0 290Q100 214 210 268T420 262 620 250 800 276V500H0Z" />
      <path fill="#6f9a86" d="M0 312Q190 262 400 312T800 296V500H0Z" />
      <path fill="#477c6b" d="M0 356Q190 288 396 318L404 318Q620 290 800 350V500H0Z" />
      <path fill="#3a4156" d="M392 316H408Q426 356 560 500H240Q374 356 392 316Z" />
      <path fill="#ffe3a8" d="M399 326h2l1 12h-4zM398 350h5l2 20h-9zM395 386h10l4 32H391zM389 438h22l6 50h-34z" />
      <path fill="#2f5d51" d="M0 430Q120 396 250 440L200 500H0ZM800 424Q680 394 556 436L612 500H800Z" />
      <Pine x={176} y={436} s={1.3} color="#234a41" />
      <Pine x={238} y={408} s={0.8} color="#234a41" />
      <Pine x={120} y={430} s={1} color="#234a41" />
      <Pine x={604} y={436} s={1.4} color="#234a41" />
      <Pine x={560} y={402} s={0.75} color="#234a41" />
      <Pine x={684} y={428} s={1.1} color="#234a41" />
    </>
  ),
};

export function Scene({ name, className = "" }: { name: SceneName; className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 800 500"
      preserveAspectRatio="xMidYMid slice"
      className={`block size-full ${className}`}
    >
      <rect width="800" height="500" fill={SKY[name]} />
      {DRAWINGS[name]}
    </svg>
  );
}
