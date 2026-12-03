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

export function CarZoneDiagram({
  selectedZone,
  vehicleType,
  onSelectZone,
  onChangeVehicleType,
  zoneCounts,
  compact = false,
}: CarZoneDiagramProps) {
  const zoneFill = (zone: CarZone) =>
    selectedZone === zone
      ? 'fill-amber-500/85 stroke-amber-300'
      : 'fill-stone-200/80 dark:fill-stone-800/90 stroke-stone-400 dark:stroke-stone-600 hover:fill-amber-500/25'

  const zoneText = (zone: CarZone) =>
    selectedZone === zone ? 'fill-stone-950 font-extrabold' : 'fill-stone-800 dark:fill-stone-200 font-bold'

  const countLabel = (zone: CarZone) => {
    const c = zoneCounts?.[zone] ?? 0
    return c > 0 ? ` (${c})` : ''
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

      {/* Top-Down Interactive Vehicle SVG */}
      <div className="flex flex-col items-center justify-center rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950/70 p-3">
        <svg
          viewBox="0 0 240 330"
          className={`w-full ${compact ? 'max-w-[200px]' : 'max-w-[230px]'} h-auto select-none`}
          role="img"
          aria-label="Vehicle car area diagram"
        >
          {/* Side mirrors */}
          <rect x="20" y="76" width="12" height="18" rx="4" className="fill-stone-400 dark:fill-stone-600" />
          <rect x="208" y="76" width="12" height="18" rx="4" className="fill-stone-400 dark:fill-stone-600" />

          {vehicleType === 'truck' ? (
            <>
              {/* Truck outer body: Cab + Bed */}
              <rect
                x="32"
                y="14"
                width="176"
                height="182"
                rx="24"
                className="fill-stone-300/40 dark:fill-stone-900 stroke-stone-500 dark:stroke-stone-600"
                strokeWidth="2.5"
              />
              {/* Truck Bed outer frame */}
              <rect
                x="34"
                y="200"
                width="172"
                height="118"
                rx="12"
                className="fill-stone-300/30 dark:fill-stone-900 stroke-stone-500 dark:stroke-stone-600"
                strokeWidth="2.5"
              />
              {/* Hood & Windshield */}
              <path
                d="M 46 66 Q 120 50 194 66 L 186 84 Q 120 74 54 84 Z"
                className="fill-sky-400/25 stroke-stone-400 dark:stroke-stone-600"
                strokeWidth="1.5"
              />
              <text x="120" y="42" textAnchor="middle" className="fill-stone-400 text-[10px] font-bold tracking-widest">
                FRONT
              </text>

              {/* Driver indicator */}
              <rect
                x="44"
                y="90"
                width="68"
                height="44"
                rx="8"
                className="fill-stone-300/50 dark:fill-stone-800/40 stroke-stone-400/60 dark:stroke-stone-700"
                strokeWidth="1.5"
                strokeDasharray="3 3"
              />
              <text x="78" y="116" textAnchor="middle" className="fill-stone-400 text-[10px] font-semibold">
                Driver
              </text>

              {/* Front Passenger */}
              <g onClick={() => onSelectZone('front')} className="cursor-pointer">
                <rect x="124" y="90" width="72" height="44" rx="8" strokeWidth="2" className={zoneFill('front')} />
                <text x="160" y="116" textAnchor="middle" className={`text-[11px] ${zoneText('front')}`}>
                  Front{countLabel('front')}
                </text>
              </g>

              {/* Cab Floor */}
              <g onClick={() => onSelectZone('floor')} className="cursor-pointer">
                <rect x="44" y="138" width="152" height="18" rx="5" strokeWidth="1.5" className={zoneFill('floor')} />
                <text x="120" y="151" textAnchor="middle" className={`text-[9.5px] ${zoneText('floor')}`}>
                  Cab Floor{countLabel('floor')}
                </text>
              </g>

              {/* Rear Cab Left & Right */}
              <g onClick={() => onSelectZone('back-left')} className="cursor-pointer">
                <rect x="44" y="160" width="72" height="30" rx="7" strokeWidth="2" className={zoneFill('back-left')} />
                <text x="80" y="179" textAnchor="middle" className={`text-[10.5px] ${zoneText('back-left')}`}>
                  Back L{countLabel('back-left')}
                </text>
              </g>

              <g onClick={() => onSelectZone('back-right')} className="cursor-pointer">
                <rect x="124" y="160" width="72" height="30" rx="7" strokeWidth="2" className={zoneFill('back-right')} />
                <text x="160" y="179" textAnchor="middle" className={`text-[10.5px] ${zoneText('back-right')}`}>
                  Back R{countLabel('back-right')}
                </text>
              </g>

              {/* Truck Bed */}
              <g onClick={() => onSelectZone('trunk')} className="cursor-pointer">
                <rect x="44" y="210" width="152" height="98" rx="8" strokeWidth="2" className={zoneFill('trunk')} />
                <line x1="60" y1="224" x2="60" y2="294" stroke="currentColor" strokeOpacity="0.12" strokeWidth="2" />
                <line x1="180" y1="224" x2="180" y2="294" stroke="currentColor" strokeOpacity="0.12" strokeWidth="2" />
                <text x="120" y="264" textAnchor="middle" className={`text-[13px] ${zoneText('trunk')}`}>
                  Truck Bed{countLabel('trunk')}
                </text>
              </g>
            </>
          ) : (
            <>
              {/* 4-Door Sedan / Seats-Down Outer Body */}
              <path
                d="M 42 54 Q 42 16 120 16 Q 198 16 198 54 L 204 100 L 204 270 Q 204 316 120 316 Q 36 316 36 270 L 36 100 Z"
                className="fill-stone-300/40 dark:fill-stone-900 stroke-stone-500 dark:stroke-stone-600"
                strokeWidth="2.5"
              />

              {/* Door seams */}
              <line x1="36" y1="142" x2="46" y2="142" className="stroke-stone-400 dark:stroke-stone-600" strokeWidth="2" />
              <line x1="194" y1="142" x2="204" y2="142" className="stroke-stone-400 dark:stroke-stone-600" strokeWidth="2" />
              <line x1="36" y1="215" x2="46" y2="215" className="stroke-stone-400 dark:stroke-stone-600" strokeWidth="2" />
              <line x1="194" y1="215" x2="204" y2="215" className="stroke-stone-400 dark:stroke-stone-600" strokeWidth="2" />

              {/* Windshield */}
              <path
                d="M 48 68 Q 120 52 192 68 L 184 86 Q 120 76 56 86 Z"
                className="fill-sky-400/25 stroke-stone-400 dark:stroke-stone-600"
                strokeWidth="1.5"
              />
              <text x="120" y="42" textAnchor="middle" className="fill-stone-400 text-[10px] font-bold tracking-widest">
                FRONT
              </text>

              {/* Driver Seat */}
              <rect
                x="48"
                y="92"
                width="66"
                height="46"
                rx="8"
                className="fill-stone-300/50 dark:fill-stone-800/40 stroke-stone-400/60 dark:stroke-stone-700"
                strokeWidth="1.5"
                strokeDasharray="3 3"
              />
              <text x="81" y="119" textAnchor="middle" className="fill-stone-400 text-[10px] font-semibold">
                Driver
              </text>

              {/* Front Passenger Seat */}
              <g onClick={() => onSelectZone('front')} className="cursor-pointer">
                <rect x="126" y="92" width="66" height="46" rx="8" strokeWidth="2" className={zoneFill('front')} />
                <text x="159" y="119" textAnchor="middle" className={`text-[11px] ${zoneText('front')}`}>
                  Front{countLabel('front')}
                </text>
              </g>

              {/* Floor */}
              <g onClick={() => onSelectZone('floor')} className="cursor-pointer">
                <rect x="48" y="143" width="144" height="20" rx="5" strokeWidth="1.5" className={zoneFill('floor')} />
                <text x="120" y="157" textAnchor="middle" className={`text-[9.5px] ${zoneText('floor')}`}>
                  Floor{countLabel('floor')}
                </text>
              </g>

              {/* Back Left */}
              <g onClick={() => onSelectZone('back-left')} className="cursor-pointer">
                <rect
                  x="48"
                  y="168"
                  width="66"
                  height={vehicleType === 'sedan-seats-down' ? '56' : '48'}
                  rx="8"
                  strokeWidth="2"
                  strokeDasharray={vehicleType === 'sedan-seats-down' ? '5 3' : undefined}
                  className={zoneFill('back-left')}
                />
                <text
                  x="81"
                  y={vehicleType === 'sedan-seats-down' ? '194' : '196'}
                  textAnchor="middle"
                  className={`text-[10.5px] ${zoneText('back-left')}`}
                >
                  Back L{countLabel('back-left')}
                </text>
                {vehicleType === 'sedan-seats-down' && (
                  <text x="81" y="208" textAnchor="middle" className="fill-stone-500 dark:fill-stone-400 text-[8.5px]">
                    (folded)
                  </text>
                )}
              </g>

              {/* Back Right */}
              <g onClick={() => onSelectZone('back-right')} className="cursor-pointer">
                <rect
                  x="126"
                  y="168"
                  width="66"
                  height={vehicleType === 'sedan-seats-down' ? '56' : '48'}
                  rx="8"
                  strokeWidth="2"
                  strokeDasharray={vehicleType === 'sedan-seats-down' ? '5 3' : undefined}
                  className={zoneFill('back-right')}
                />
                <text
                  x="159"
                  y={vehicleType === 'sedan-seats-down' ? '194' : '196'}
                  textAnchor="middle"
                  className={`text-[10.5px] ${zoneText('back-right')}`}
                >
                  Back R{countLabel('back-right')}
                </text>
                {vehicleType === 'sedan-seats-down' && (
                  <text x="159" y="208" textAnchor="middle" className="fill-stone-500 dark:fill-stone-400 text-[8.5px]">
                    (folded)
                  </text>
                )}
              </g>

              {/* Trunk / Rear Cargo */}
              <g onClick={() => onSelectZone('trunk')} className="cursor-pointer">
                <rect
                  x="48"
                  y={vehicleType === 'sedan-seats-down' ? '230' : '228'}
                  width="144"
                  height="72"
                  rx="14"
                  strokeWidth="2"
                  className={zoneFill('trunk')}
                />
                <text x="120" y="269" textAnchor="middle" className={`text-[12px] ${zoneText('trunk')}`}>
                  {vehicleType === 'sedan-seats-down' ? 'Rear Cargo' : 'Trunk'}
                  {countLabel('trunk')}
                </text>
              </g>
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
