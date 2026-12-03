import { HelpCircle } from 'lucide-react'
import { VEHICLE_TYPES, type CarZone, type VehicleType } from '../types'

interface CarZoneDiagramProps {
  selectedZone: CarZone
  vehicleType: VehicleType
  onSelectZone: (zone: CarZone) => void
  onChangeVehicleType: (vehicle: VehicleType) => void
  zoneCounts?: Partial<Record<CarZone, number>>
  compact?: boolean
}

function OpenDoors({ hasRearDoors = true }: { hasRearDoors?: boolean }) {
  return (
    <g className="stroke-stone-500 dark:stroke-stone-500 fill-stone-300/60 dark:fill-stone-800/70" strokeWidth="2">
      {/* Front-Left Open Door */}
      <polygon points="56,92 22,126 27,132 56,104" strokeLinejoin="round" />
      {/* Front-Right Open Door */}
      <polygon points="224,92 258,126 253,132 224,104" strokeLinejoin="round" />
      {hasRearDoors && (
        <>
          {/* Rear-Left Open Door */}
          <polygon points="56,166 22,200 27,206 56,178" strokeLinejoin="round" />
          {/* Rear-Right Open Door */}
          <polygon points="224,166 258,200 253,206 224,178" strokeLinejoin="round" />
        </>
      )}
    </g>
  )
}

export function CarZoneDiagram({
  selectedZone,
  vehicleType,
  onSelectZone,
  onChangeVehicleType,
  zoneCounts,
  compact = false,
}: CarZoneDiagramProps) {
  const isSelected = (zone: CarZone) =>
    selectedZone === zone || (selectedZone === 'trunk' && zone.startsWith('trunk-'))

  const zoneFill = (zone: CarZone) =>
    isSelected(zone)
      ? 'fill-amber-500/85 stroke-amber-300'
      : 'fill-stone-200/80 dark:fill-stone-800/90 stroke-stone-400 dark:stroke-stone-600 hover:fill-amber-500/25'

  const zoneText = (zone: CarZone) =>
    isSelected(zone) ? 'fill-stone-950 font-extrabold' : 'fill-stone-800 dark:fill-stone-200 font-bold'

  const countLabel = (zone: CarZone) => {
    const c = zoneCounts?.[zone] ?? 0
    return c > 0 ? ` (${c})` : ''
  }

  const renderQuadrants = (x: number, y: number, w: number, h: number, title: string) => {
    const gap = 4
    const qw = (w - gap) / 2
    const qh = (h - gap) / 2
    const quads: { id: CarZone; label: string; qx: number; qy: number }[] = [
      { id: 'trunk-fl', label: 'FL', qx: x, qy: y },
      { id: 'trunk-fr', label: 'FR', qx: x + qw + gap, qy: y },
      { id: 'trunk-rl', label: 'RL', qx: x, qy: y + qh + gap },
      { id: 'trunk-rr', label: 'RR', qx: x + qw + gap, qy: y + qh + gap },
    ]
    return (
      <g>
        {quads.map((q) => (
          <g key={q.id} onClick={() => onSelectZone(q.id)} className="cursor-pointer">
            <rect x={q.qx} y={q.qy} width={qw} height={qh} rx="6" strokeWidth="1.8" className={zoneFill(q.id)} />
            <text
              x={q.qx + qw / 2}
              y={q.qy + qh / 2 + 4}
              textAnchor="middle"
              className={`text-[10px] ${zoneText(q.id)}`}
            >
              {q.label}
              {countLabel(q.id)}
            </text>
          </g>
        ))}
        <text
          x={x + w / 2}
          y={y + h + 13}
          textAnchor="middle"
          className="fill-stone-400 text-[9px] font-bold uppercase tracking-wider"
        >
          {title}
        </text>
      </g>
    )
  }

  return (
    <div className="flex flex-col gap-2.5">
      {/* Vehicle Outline Switcher */}
      <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-stone-100 dark:bg-stone-950 p-1 border border-stone-200 dark:border-stone-800">
        {VEHICLE_TYPES.map((v) => {
          const active = vehicleType === v.id
          return (
            <button
              key={v.id}
              type="button"
              onClick={() => onChangeVehicleType(v.id)}
              className={`rounded-lg py-1.5 px-2 text-[11px] font-bold transition ${
                active
                  ? 'bg-amber-500 text-stone-950 shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
              }`}
            >
              {v.label}
            </button>
          )
        })}
      </div>

      {/* Top-Down Interactive Vehicle SVG with Open Doors & Quadrant Cargo/Bed */}
      <div className="flex flex-col items-center justify-center rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950/70 p-3">
        <svg
          viewBox="0 0 280 345"
          className={`w-full ${compact ? 'max-w-[225px]' : 'max-w-[260px]'} h-auto select-none`}
          role="img"
          aria-label="Vehicle car area diagram with open doors"
        >
          {/* Open Doors */}
          <OpenDoors hasRearDoors />

          {/* Side mirrors */}
          <rect x="42" y="76" width="12" height="16" rx="4" className="fill-stone-400 dark:fill-stone-600" />
          <rect x="226" y="76" width="12" height="16" rx="4" className="fill-stone-400 dark:fill-stone-600" />

          {vehicleType === 'truck' ? (
            <>
              {/* Truck Cab */}
              <rect
                x="56"
                y="14"
                width="168"
                height="182"
                rx="24"
                className="fill-stone-300/40 dark:fill-stone-900 stroke-stone-500 dark:stroke-stone-600"
                strokeWidth="2.5"
              />
              {/* Truck Bed */}
              <rect
                x="58"
                y="200"
                width="164"
                height="120"
                rx="12"
                className="fill-stone-300/30 dark:fill-stone-900 stroke-stone-500 dark:stroke-stone-600"
                strokeWidth="2.5"
              />
              {/* Windshield */}
              <path
                d="M 68 66 Q 140 50 212 66 L 204 84 Q 140 74 76 84 Z"
                className="fill-sky-400/25 stroke-stone-400 dark:stroke-stone-600"
                strokeWidth="1.5"
              />
              <text x="140" y="42" textAnchor="middle" className="fill-stone-400 text-[10px] font-bold tracking-widest">
                FRONT
              </text>

              {/* Driver */}
              <rect
                x="68"
                y="90"
                width="66"
                height="44"
                rx="8"
                className="fill-stone-300/50 dark:fill-stone-800/40 stroke-stone-400/60 dark:stroke-stone-700"
                strokeWidth="1.5"
                strokeDasharray="3 3"
              />
              <text x="101" y="116" textAnchor="middle" className="fill-stone-400 text-[10px] font-semibold">
                Driver
              </text>

              {/* Front Passenger */}
              <g onClick={() => onSelectZone('front')} className="cursor-pointer">
                <rect x="144" y="90" width="68" height="44" rx="8" strokeWidth="2" className={zoneFill('front')} />
                <text x="178" y="116" textAnchor="middle" className={`text-[11px] ${zoneText('front')}`}>
                  Front{countLabel('front')}
                </text>
              </g>

              {/* Cab Floor */}
              <g onClick={() => onSelectZone('floor')} className="cursor-pointer">
                <rect x="68" y="138" width="144" height="18" rx="5" strokeWidth="1.5" className={zoneFill('floor')} />
                <text x="140" y="151" textAnchor="middle" className={`text-[9.5px] ${zoneText('floor')}`}>
                  Cab Floor{countLabel('floor')}
                </text>
              </g>

              {/* Rear Cab Left & Right */}
              <g onClick={() => onSelectZone('back-left')} className="cursor-pointer">
                <rect x="68" y="160" width="68" height="30" rx="7" strokeWidth="2" className={zoneFill('back-left')} />
                <text x="102" y="179" textAnchor="middle" className={`text-[10.5px] ${zoneText('back-left')}`}>
                  Back L{countLabel('back-left')}
                </text>
              </g>

              <g onClick={() => onSelectZone('back-right')} className="cursor-pointer">
                <rect x="144" y="160" width="68" height="30" rx="7" strokeWidth="2" className={zoneFill('back-right')} />
                <text x="178" y="179" textAnchor="middle" className={`text-[10.5px] ${zoneText('back-right')}`}>
                  Back R{countLabel('back-right')}
                </text>
              </g>

              {/* Truck Bed Quadrants */}
              {renderQuadrants(68, 208, 144, 102, 'Truck Bed')}
            </>
          ) : (
            <>
              {/* 4-Door Sedan / Seats-Down Outer Body */}
              <path
                d="M 62 54 Q 62 16 140 16 Q 218 16 218 54 L 224 100 L 224 278 Q 224 322 140 322 Q 56 322 56 278 L 56 100 Z"
                className="fill-stone-300/40 dark:fill-stone-900 stroke-stone-500 dark:stroke-stone-600"
                strokeWidth="2.5"
              />

              {/* Windshield */}
              <path
                d="M 68 68 Q 140 52 212 68 L 204 86 Q 140 76 76 86 Z"
                className="fill-sky-400/25 stroke-stone-400 dark:stroke-stone-600"
                strokeWidth="1.5"
              />
              <text x="140" y="42" textAnchor="middle" className="fill-stone-400 text-[10px] font-bold tracking-widest">
                FRONT
              </text>

              {/* Driver Seat */}
              <rect
                x="68"
                y="92"
                width="66"
                height="44"
                rx="8"
                className="fill-stone-300/50 dark:fill-stone-800/40 stroke-stone-400/60 dark:stroke-stone-700"
                strokeWidth="1.5"
                strokeDasharray="3 3"
              />
              <text x="101" y="118" textAnchor="middle" className="fill-stone-400 text-[10px] font-semibold">
                Driver
              </text>

              {/* Front Passenger Seat */}
              <g onClick={() => onSelectZone('front')} className="cursor-pointer">
                <rect x="146" y="92" width="66" height="44" rx="8" strokeWidth="2" className={zoneFill('front')} />
                <text x="179" y="118" textAnchor="middle" className={`text-[11px] ${zoneText('front')}`}>
                  Front{countLabel('front')}
                </text>
              </g>

              {/* Floor */}
              <g onClick={() => onSelectZone('floor')} className="cursor-pointer">
                <rect x="68" y="141" width="144" height="19" rx="5" strokeWidth="1.5" className={zoneFill('floor')} />
                <text x="140" y="154" textAnchor="middle" className={`text-[9.5px] ${zoneText('floor')}`}>
                  Floor{countLabel('floor')}
                </text>
              </g>

              {/* Back Left */}
              <g onClick={() => onSelectZone('back-left')} className="cursor-pointer">
                <rect
                  x="68"
                  y="165"
                  width="66"
                  height={vehicleType === 'sedan-seats-down' ? '50' : '44'}
                  rx="8"
                  strokeWidth="2"
                  strokeDasharray={vehicleType === 'sedan-seats-down' ? '5 3' : undefined}
                  className={zoneFill('back-left')}
                />
                <text
                  x="101"
                  y={vehicleType === 'sedan-seats-down' ? '188' : '191'}
                  textAnchor="middle"
                  className={`text-[10.5px] ${zoneText('back-left')}`}
                >
                  Back L{countLabel('back-left')}
                </text>
                {vehicleType === 'sedan-seats-down' && (
                  <text x="101" y="202" textAnchor="middle" className="fill-stone-500 dark:fill-stone-400 text-[8px]">
                    (folded)
                  </text>
                )}
              </g>

              {/* Back Right */}
              <g onClick={() => onSelectZone('back-right')} className="cursor-pointer">
                <rect
                  x="146"
                  y="165"
                  width="66"
                  height={vehicleType === 'sedan-seats-down' ? '50' : '44'}
                  rx="8"
                  strokeWidth="2"
                  strokeDasharray={vehicleType === 'sedan-seats-down' ? '5 3' : undefined}
                  className={zoneFill('back-right')}
                />
                <text
                  x="179"
                  y={vehicleType === 'sedan-seats-down' ? '188' : '191'}
                  textAnchor="middle"
                  className={`text-[10.5px] ${zoneText('back-right')}`}
                >
                  Back R{countLabel('back-right')}
                </text>
                {vehicleType === 'sedan-seats-down' && (
                  <text x="179" y="202" textAnchor="middle" className="fill-stone-500 dark:fill-stone-400 text-[8px]">
                    (folded)
                  </text>
                )}
              </g>

              {/* Rear Cargo / Trunk Quadrants */}
              {renderQuadrants(
                68,
                vehicleType === 'sedan-seats-down' ? 222 : 216,
                144,
                92,
                vehicleType === 'sedan-seats-down' ? 'Rear Cargo' : 'Trunk',
              )}
            </>
          )}
        </svg>

        {/* No Location (?) and Other buttons */}
        <div className="mt-2.5 grid w-full grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onSelectZone('none')}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 px-3 text-xs font-bold border transition active:scale-95 ${
              selectedZone === 'none'
                ? 'bg-amber-500 text-stone-950 border-amber-500 shadow-xs'
                : 'bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-700'
            }`}
          >
            <HelpCircle className="h-3.5 w-3.5" />
            <span>No Location (?){countLabel('none')}</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectZone('other')}
            className={`rounded-xl py-2 px-3 text-xs font-bold border transition active:scale-95 ${
              selectedZone === 'other'
                ? 'bg-amber-500 text-stone-950 border-amber-500 shadow-xs'
                : 'bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-700'
            }`}
          >
            Other{countLabel('other')}
          </button>
        </div>
      </div>
    </div>
  )
}

/**
 * Compact visual vehicle badge for package cards — highlights the exact car zone
 * without needing text labels (shows ? when zone is 'none').
 */
export function MiniCarZoneIcon({ zone, vehicleType }: { zone: CarZone; vehicleType: VehicleType }) {
  if (zone === 'none') {
    return (
      <div className="flex h-24 w-20 items-center justify-center rounded-2xl border border-stone-300 dark:border-stone-700 bg-stone-100 dark:bg-stone-800 text-2xl font-black text-stone-500 dark:text-stone-300">
        ?
      </div>
    )
  }

  if (zone === 'other') {
    return (
      <div className="flex h-24 w-20 items-center justify-center rounded-2xl border border-stone-300 dark:border-stone-700 bg-stone-100 dark:bg-stone-800 text-xs font-bold text-stone-600 dark:text-stone-300">
        Other
      </div>
    )
  }

  const active = (target: CarZone) =>
    zone === target || (zone === 'trunk' && target.startsWith('trunk-'))
      ? 'fill-amber-500 stroke-amber-300'
      : 'fill-stone-300/70 dark:fill-stone-700/70 stroke-stone-400/40 dark:stroke-stone-600/40'

  return (
    <div className="flex h-28 w-24 items-center justify-center rounded-2xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 p-1">
      <svg viewBox="0 0 280 345" className="h-full w-full" aria-hidden="true">
        <OpenDoors hasRearDoors />
        {vehicleType === 'truck' ? (
          <>
            <rect
              x="56"
              y="14"
              width="168"
              height="182"
              rx="24"
              className="fill-stone-200/50 dark:fill-stone-900 stroke-stone-400 dark:stroke-stone-600"
              strokeWidth="4"
            />
            <rect
              x="58"
              y="200"
              width="164"
              height="120"
              rx="12"
              className="fill-stone-200/40 dark:fill-stone-900 stroke-stone-400 dark:stroke-stone-600"
              strokeWidth="4"
            />
          </>
        ) : (
          <path
            d="M 62 54 Q 62 16 140 16 Q 218 16 218 54 L 224 100 L 224 278 Q 224 322 140 322 Q 56 322 56 278 L 56 100 Z"
            className="fill-stone-200/50 dark:fill-stone-900 stroke-stone-400 dark:stroke-stone-600"
            strokeWidth="4"
          />
        )}

        {/* Windshield */}
        <path
          d="M 68 68 Q 140 52 212 68 L 204 84 Q 140 74 76 84 Z"
          className="fill-sky-400/30 stroke-stone-400 dark:stroke-stone-600"
          strokeWidth="2.5"
        />

        {/* Driver Seat */}
        <rect
          x="68"
          y="92"
          width="66"
          height="44"
          rx="8"
          className="fill-stone-300/40 dark:fill-stone-800/40 stroke-stone-400/50 dark:stroke-stone-700"
          strokeWidth="2"
          strokeDasharray="4 4"
        />

        {/* Front */}
        <rect x="146" y="92" width="66" height="44" rx="8" strokeWidth="3" className={active('front')} />
        {/* Floor */}
        <rect x="68" y="141" width="144" height="19" rx="5" strokeWidth="3" className={active('floor')} />
        {/* Back L & Back R */}
        <rect x="68" y="165" width="66" height="44" rx="8" strokeWidth="3" className={active('back-left')} />
        <rect x="146" y="165" width="66" height="44" rx="8" strokeWidth="3" className={active('back-right')} />
        {/* Trunk / Bed 4 Quadrants */}
        <rect x="68" y="216" width="70" height="44" rx="6" strokeWidth="3" className={active('trunk-fl')} />
        <rect x="142" y="216" width="70" height="44" rx="6" strokeWidth="3" className={active('trunk-fr')} />
        <rect x="68" y="264" width="70" height="44" rx="6" strokeWidth="3" className={active('trunk-rl')} />
        <rect x="142" y="264" width="70" height="44" rx="6" strokeWidth="3" className={active('trunk-rr')} />
      </svg>
    </div>
  )
}
