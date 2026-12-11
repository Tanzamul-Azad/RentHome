import { cn } from '@renthome/ui/cn';

/**
 * Our own line drawing of a Dhaka lane: six-storey blocks with grilled balconies, black water tanks,
 * a To-Let tag, power lines and a rickshaw. Decorative: the label is for screen readers only.
 * Windows light one by one and the rickshaw rolls in once (see globals.css); both stay still under
 * reduced motion.
 */

interface Block {
  x: number;
  width: number;
  top: number;
  wall: string;
  floors: number;
  columns: number;
  balconies?: boolean;
  tank?: boolean;
}

const ground = 318;

const tones = {
  light: {
    line: 'stroke-ink',
    walls: ['fill-tint-plaster', 'fill-surface', 'fill-tint-sky', 'fill-tint-warm'],
    window: 'fill-tint-sky',
    back: 'fill-subtle',
    road: 'fill-line',
    tank: 'fill-ink',
  },
  midnight: {
    line: 'stroke-on-midnight-muted',
    walls: ['fill-midnight-2', 'fill-midnight', 'fill-midnight-2', 'fill-midnight'],
    window: 'fill-midnight',
    back: 'fill-midnight-2/50',
    road: 'fill-midnight-2',
    tank: 'fill-on-midnight-muted',
  },
} as const;

function blocks(walls: readonly string[]): Block[] {
  return [
    { x: 18, width: 118, top: 118, wall: walls[0] ?? '', floors: 6, columns: 3, tank: true },
    {
      x: 146,
      width: 150,
      top: 74,
      wall: walls[1] ?? '',
      floors: 7,
      columns: 4,
      balconies: true,
      tank: true,
    },
    { x: 306, width: 108, top: 148, wall: walls[2] ?? '', floors: 5, columns: 3, balconies: true },
    { x: 424, width: 196, top: 96, wall: walls[3] ?? '', floors: 6, columns: 5, tank: true },
  ];
}

interface DhakaStreetProps {
  label: string;
  toLet: string;
  tone?: keyof typeof tones;
  className?: string;
}

export function DhakaStreet({ label, toLet, tone = 'light', className }: DhakaStreetProps) {
  const c = tones[tone];
  let lamp = 0;

  return (
    <svg
      viewBox="0 0 640 360"
      role="img"
      aria-label={label}
      className={cn('h-auto w-full', className)}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Far blocks */}
      <path
        d="M0 318V170h52v-30h60v58h70v-92h64v60h90v-40h70v70h90v-62h80v40h64v144z"
        className={c.back}
      />

      {blocks(c.walls).map((b, bi) => {
        const floorHeight = (ground - b.top - 14) / b.floors;
        const cellWidth = (b.width - 20) / b.columns;
        return (
          <g key={b.x} className={c.line} strokeWidth={1.6}>
            <rect x={b.x} y={b.top} width={b.width} height={ground - b.top} className={b.wall} />
            <path d={`M${b.x - 4} ${b.top}h${b.width + 8}`} strokeWidth={2.4} />
            {Array.from({ length: b.floors }, (_, row) => {
              const y = b.top + 12 + row * floorHeight;
              return Array.from({ length: b.columns }, (_, col) => {
                const x = b.x + 10 + col * cellWidth;
                const lit = (row * 3 + col * 7 + bi) % 5 === 0;
                return (
                  <g key={`${row}-${col}`}>
                    <rect
                      x={x + 3}
                      y={y + 4}
                      width={cellWidth - 6}
                      height={floorHeight - 12}
                      rx={1.5}
                      className={lit ? 'street-lamp fill-lamp' : c.window}
                      style={lit ? { ['--i' as string]: lamp++ } : undefined}
                    />
                    {b.balconies && (
                      <path
                        d={`M${x} ${y + floorHeight - 6}h${cellWidth}${Array.from(
                          { length: Math.floor(cellWidth / 6) },
                          (_, k) => `M${x + 3 + k * 6} ${y + floorHeight - 6}v-8`,
                        ).join('')}`}
                        strokeWidth={1.1}
                      />
                    )}
                  </g>
                );
              });
            })}
            {b.tank && (
              <g className={c.tank}>
                <rect x={b.x + b.width - 46} y={b.top - 22} width={30} height={20} rx={3} />
                <path
                  d={`M${b.x + b.width - 40} ${b.top - 2}v2M${b.x + b.width - 22} ${b.top - 2}v2`}
                />
              </g>
            )}
          </g>
        );
      })}

      {/* To-Let tag hanging from the small block's balcony */}
      <g transform="translate(330 214) rotate(-7)">
        <path d="M16 -14v10M52 -14v10" className={c.line} strokeWidth={1.2} />
        <rect x={0} y={-4} width={68} height={24} rx={3} className="fill-accent" />
        <text
          x={34}
          y={12}
          textAnchor="middle"
          className="fill-canvas font-sans text-[11px] font-medium"
          aria-hidden="true"
        >
          {toLet}
        </text>
      </g>

      {/* Power lines */}
      <g className={c.line} strokeWidth={1.1}>
        <path d="M0 64Q160 104 320 70T640 58" />
        <path d="M0 76Q170 118 330 82T640 72" />
      </g>

      {/* Road */}
      <rect x={0} y={ground} width={640} height={42} className={c.road} />
      <path d={`M0 ${ground}h640`} className={c.line} strokeWidth={2} />
      <path
        d="M40 340h40M140 340h40M240 340h40M340 340h40M440 340h40M540 340h40"
        className={c.line}
        strokeWidth={1.4}
      />

      {/* Rickshaw */}
      <g className={cn('street-ride', c.line)} strokeWidth={1.8} transform="translate(470 270)">
        <circle cx={10} cy={44} r={14} className={c.walls[1]} />
        <circle cx={66} cy={44} r={14} className={c.walls[1]} />
        <path d="M10 44l30-20h26l0 20M40 24l-6-22h-16c-10 0-14 8-14 18M60 24l14-16h10M84 8v10" />
        <path d="M2 4c6-14 34-16 40 0z" className="fill-accent" />
      </g>
    </svg>
  );
}
