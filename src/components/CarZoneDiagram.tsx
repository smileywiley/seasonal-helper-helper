import { HelpCircle } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { VEHICLE_TYPES, type CarPin, type CarZone, type VehicleType } from '../types'

interface CarZoneDiagramProps {
  pin?: CarPin
  vehicleType: VehicleType
  onChangePin: (pin: CarPin | undefined) => void
  onChangeVehicleType: (vehicle: VehicleType) => void
  extraPins?: CarPin[]
  compact?: boolean
}

function OpenDoors() {
  return (
    <g className="stroke-stone-500 dark:stroke-stone-500 fill-stone-300/60 dark:fill-stone-800/70" strokeWidth="2">
      {/* Front-Left Open Door */}
      <polygon points="56,92 22,126 27,132 56,104" strokeLinejoin="round" />
      {/* Front-Right Open Door */}
      <polygon points="224,92 258,126 253,132 224,104" strokeLinejoin="round" />
      {/* Rear-Left Open Door */}
      <polygon points="56,166 22,200 27,206 56,178" strokeLinejoin="round" />
      {/* Rear-Right Open Door */}
      <polygon points="224,166 258,200 253,206 224,178" strokeLinejoin="round" />
    </g>
  )
}

function VehicleOutline({ vehicleType }: { vehicleType: VehicleType }) {
  return (
    <>
      {vehicleType === 'ups-truck' ? (
        <g className="stroke-stone-500 dark:stroke-stone-500 fill-stone-300/60 dark:fill-stone-800/70" strokeWidth="2">
          {/* Step-van cab doors slid/angled open */}
          <polygon points="28,72 6,100 11,106 28,84" strokeLinejoin="round" />
          <polygon points="252,72 274,100 269,106 252,84" strokeLinejoin="round" />
        </g>
      ) : (
        <>
          <OpenDoors />
          {/* Side mirrors */}
          <rect x="42" y="76" width="12" height="16" rx="4" className="fill-stone-400 dark:fill-stone-600" />
          <rect x="226" y="76" width="12" height="16" rx="4" className="fill-stone-400 dark:fill-stone-600" />
        </>
      )}

      {vehicleType === 'ups-truck' ? (
        <>
          {/* Side mirrors on wide cab */}
          <rect x="16" y="58" width="10" height="14" rx="3" className="fill-stone-400 dark:fill-stone-600" />
          <rect x="254" y="58" width="10" height="14" rx="3" className="fill-stone-400 dark:fill-stone-600" />

          {/* Wider Step-Van Box Body */}
          <rect
            x="26"
            y="14"
            width="228"
            height="312"
            rx="16"
            className="fill-stone-200/60 dark:fill-stone-900 stroke-stone-500 dark:stroke-stone-600"
            strokeWidth="2.5"
          />

          {/* Wide Step-Van Windshield */}
          <path
            d="M 40 48 Q 140 38 240 48 L 234 64 Q 140 56 46 64 Z"
            className="fill-sky-400/25 stroke-stone-400 dark:stroke-stone-600"
            strokeWidth="1.5"
          />
          <text x="140" y="34" textAnchor="middle" className="fill-stone-400 text-[9.5px] font-bold tracking-widest">
            UPS TRUCK
          </text>

          {/* Driver Seat */}
          <rect
            x="40"
            y="70"
            width="58"
            height="34"
            rx="6"
            className="fill-stone-300/35 dark:fill-stone-800/35 stroke-stone-400/45 dark:stroke-stone-700"
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />
          <text x="69" y="91" textAnchor="middle" className="fill-stone-400 text-[9px] font-semibold">
            Driver
          </text>

          {/* Bulkhead walls with center pass-through */}
          <line x1="26" y1="112" x2="118" y2="112" className="stroke-stone-500 dark:stroke-stone-600" strokeWidth="2.5" />
          <line x1="162" y1="112" x2="254" y2="112" className="stroke-stone-500 dark:stroke-stone-600" strokeWidth="2.5" />

          {/* Top / Mid / Gnd Column Headers */}
          <text x="46" y="125" textAnchor="middle" className="fill-stone-600 dark:fill-stone-300 text-[9.5px] font-extrabold">
            TOP
          </text>
          <text x="74" y="125" textAnchor="middle" className="fill-stone-600 dark:fill-stone-300 text-[9.5px] font-extrabold">
            MID
          </text>
          <text x="102" y="125" textAnchor="middle" className="fill-stone-600 dark:fill-stone-300 text-[9.5px] font-extrabold">
            GND
          </text>

          <text x="178" y="125" textAnchor="middle" className="fill-stone-600 dark:fill-stone-300 text-[9.5px] font-extrabold">
            GND
          </text>
          <text x="206" y="125" textAnchor="middle" className="fill-stone-600 dark:fill-stone-300 text-[9.5px] font-extrabold">
            MID
          </text>
          <text x="234" y="125" textAnchor="middle" className="fill-stone-600 dark:fill-stone-300 text-[9.5px] font-extrabold">
            TOP
          </text>

          {/* Left Wall Shelves (1000-4000) split into Top / Mid / Gnd */}
          {[
            { label: '1000', y: 130 },
            { label: '2000', y: 176 },
            { label: '3000', y: 222 },
            { label: '4000', y: 268 },
          ].map((s) => (
            <g key={s.label}>
              <rect
                x="32"
                y={s.y}
                width="84"
                height="42"
                rx="4"
                className="fill-stone-300/20 dark:fill-stone-800/25 stroke-stone-400/50 dark:stroke-stone-700"
                strokeWidth="1.3"
              />
              {/* Top | Mid | Gnd vertical dividers */}
              <line x1="60" y1={s.y} x2="60" y2={s.y + 42} className="stroke-stone-400/40 dark:stroke-stone-700" strokeWidth="1" strokeDasharray="2 2" />
              <line x1="88" y1={s.y} x2="88" y2={s.y + 42} className="stroke-stone-400/40 dark:stroke-stone-700" strokeWidth="1" strokeDasharray="2 2" />
              <text x="74" y={s.y + 26} textAnchor="middle" className="fill-stone-600/80 dark:fill-stone-300/80 text-[13px] font-black tracking-wide">
                {s.label}
              </text>
            </g>
          ))}

          {/* Right Wall Shelves (8000-5000) split into Gnd / Mid / Top */}
          {[
            { label: '8000', y: 130 },
            { label: '7000', y: 176 },
            { label: '6000', y: 222 },
            { label: '5000', y: 268 },
          ].map((s) => (
            <g key={s.label}>
              <rect
                x="164"
                y={s.y}
                width="84"
                height="42"
                rx="4"
                className="fill-stone-300/20 dark:fill-stone-800/25 stroke-stone-400/50 dark:stroke-stone-700"
                strokeWidth="1.3"
              />
              {/* Gnd | Mid | Top vertical dividers */}
              <line x1="192" y1={s.y} x2="192" y2={s.y + 42} className="stroke-stone-400/40 dark:stroke-stone-700" strokeWidth="1" strokeDasharray="2 2" />
              <line x1="220" y1={s.y} x2="220" y2={s.y + 42} className="stroke-stone-400/40 dark:stroke-stone-700" strokeWidth="1" strokeDasharray="2 2" />
              <text x="206" y={s.y + 26} textAnchor="middle" className="fill-stone-600/80 dark:fill-stone-300/80 text-[13px] font-black tracking-wide">
                {s.label}
              </text>
            </g>
          ))}

          {/* Center Aisle / Floor */}
          <rect
            x="120"
            y="130"
            width="40"
            height="180"
            rx="4"
            className="fill-stone-300/10 dark:fill-stone-800/15 stroke-stone-400/35 dark:stroke-stone-700/60"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
          <text
            x="140"
            y="220"
            textAnchor="middle"
            transform="rotate(-90 140 220)"
            className="fill-stone-500/85 dark:fill-stone-400/85 text-[10.5px] font-extrabold tracking-widest"
          >
            AISLE / FLOOR
          </text>
        </>
      ) : vehicleType === 'truck' ? (
        <>
          {/* Truck Cab */}
          <rect
            x="56"
            y="14"
            width="168"
            height="182"
            rx="24"
            className="fill-stone-200/60 dark:fill-stone-900 stroke-stone-500 dark:stroke-stone-600"
            strokeWidth="2.5"
          />
          {/* Truck Bed */}
          <rect
            x="58"
            y="200"
            width="164"
            height="120"
            rx="12"
            className="fill-stone-200/40 dark:fill-stone-900/80 stroke-stone-500 dark:stroke-stone-600"
            strokeWidth="2.5"
          />
          {/* Bed ribs for visual orientation */}
          <line x1="90" y1="212" x2="90" y2="308" className="stroke-stone-400/25 dark:stroke-stone-700/40" strokeWidth="2" />
          <line x1="140" y1="212" x2="140" y2="308" className="stroke-stone-400/25 dark:stroke-stone-700/40" strokeWidth="2" />
          <line x1="190" y1="212" x2="190" y2="308" className="stroke-stone-400/25 dark:stroke-stone-700/40" strokeWidth="2" />

          {/* Windshield */}
          <path
            d="M 68 66 Q 140 50 212 66 L 204 84 Q 140 74 76 84 Z"
            className="fill-sky-400/25 stroke-stone-400 dark:stroke-stone-600"
            strokeWidth="1.5"
          />
          <text x="140" y="42" textAnchor="middle" className="fill-stone-400 text-[10px] font-bold tracking-widest">
            FRONT
          </text>

          {/* Subtle Seat Outlines (no rigid divisions) */}
          <rect
            x="68"
            y="92"
            width="64"
            height="42"
            rx="8"
            className="fill-stone-300/35 dark:fill-stone-800/35 stroke-stone-400/45 dark:stroke-stone-700"
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />
          <text x="100" y="117" textAnchor="middle" className="fill-stone-400 text-[9px] font-semibold">
            Driver
          </text>
          <rect
            x="148"
            y="92"
            width="64"
            height="42"
            rx="8"
            className="fill-stone-300/25 dark:fill-stone-800/25 stroke-stone-400/35 dark:stroke-stone-700/70"
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />
          <rect
            x="68"
            y="156"
            width="144"
            height="30"
            rx="7"
            className="fill-stone-300/20 dark:fill-stone-800/20 stroke-stone-400/35 dark:stroke-stone-700/70"
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />
        </>
      ) : (
        <>
          {/* 4-Door Sedan vs Subaru Outback Wagon Outer Body */}
          {vehicleType === 'sedan-seats-down' ? (
            <>
              {/* Wagon / Outback squared-off body */}
              <path
                d="M 60 54 Q 60 16 140 16 Q 220 16 220 54 L 226 100 L 226 298 Q 226 320 202 320 L 78 320 Q 54 320 54 298 L 54 100 Z"
                className="fill-stone-200/60 dark:fill-stone-900 stroke-stone-500 dark:stroke-stone-600"
                strokeWidth="2.5"
              />
              {/* Outback Roof Rails */}
              <line x1="68" y1="92" x2="68" y2="306" className="stroke-stone-400/65 dark:stroke-stone-500/65" strokeWidth="3" strokeLinecap="round" />
              <line x1="212" y1="92" x2="212" y2="306" className="stroke-stone-400/65 dark:stroke-stone-500/65" strokeWidth="3" strokeLinecap="round" />
              {/* Rear Open Liftgate / Hatch */}
              <path
                d="M 76 320 L 82 336 L 198 336 L 204 320"
                className="fill-stone-300/35 dark:fill-stone-800/45 stroke-stone-500 dark:stroke-stone-500"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </>
          ) : (
            <path
              d="M 62 54 Q 62 16 140 16 Q 218 16 218 54 L 224 100 L 224 278 Q 224 322 140 322 Q 56 322 56 278 L 56 100 Z"
              className="fill-stone-200/60 dark:fill-stone-900 stroke-stone-500 dark:stroke-stone-600"
              strokeWidth="2.5"
            />
          )}

          {/* Windshield */}
          <path
            d="M 68 68 Q 140 52 212 68 L 204 86 Q 140 76 76 86 Z"
            className="fill-sky-400/25 stroke-stone-400 dark:stroke-stone-600"
            strokeWidth="1.5"
          />
          <text x="140" y="42" textAnchor="middle" className="fill-stone-400 text-[10px] font-bold tracking-widest">
            FRONT
          </text>

          {/* Driver & Passenger Seat Outlines */}
          <rect
            x="68"
            y="92"
            width="64"
            height="42"
            rx="8"
            className="fill-stone-300/35 dark:fill-stone-800/35 stroke-stone-400/45 dark:stroke-stone-700"
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />
          <text x="100" y="117" textAnchor="middle" className="fill-stone-400 text-[9px] font-semibold">
            Driver
          </text>
          <rect
            x="148"
            y="92"
            width="64"
            height="42"
            rx="8"
            className="fill-stone-300/25 dark:fill-stone-800/25 stroke-stone-400/35 dark:stroke-stone-700/70"
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />

          {/* Subtle Rear Seat / Flat Wagon Cargo Line */}
          {vehicleType === 'sedan' ? (
            <>
              <rect
                x="68"
                y="162"
                width="144"
                height="44"
                rx="8"
                className="fill-stone-300/20 dark:fill-stone-800/20 stroke-stone-400/35 dark:stroke-stone-700/70"
                strokeWidth="1.5"
                strokeDasharray="3 3"
              />
              <line
                x1="66"
                y1="216"
                x2="214"
                y2="216"
                className="stroke-stone-400/50 dark:stroke-stone-700"
                strokeWidth="2"
              />
            </>
          ) : (
            <>
              <rect
                x="72"
                y="148"
                width="136"
                height="162"
                rx="8"
                className="fill-stone-300/15 dark:fill-stone-800/15 stroke-stone-400/35 dark:stroke-stone-700/70"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
              {/* Folded rear seatback seam */}
              <line
                x1="74"
                y1="202"
                x2="206"
                y2="202"
                className="stroke-stone-400/35 dark:stroke-stone-700/60"
                strokeWidth="1.5"
                strokeDasharray="3 3"
              />
            </>
          )}
        </>
      )}
    </>
  )
}

export function CarZoneDiagram({
  pin,
  vehicleType,
  onChangePin,
  onChangeVehicleType,
  extraPins = [],
  compact = false,
}: CarZoneDiagramProps) {
  const gradId = useId()
  const svgRef = useRef<SVGSVGElement | null>(null)
  const [dragging, setDragging] = useState(false)

  const updateFromPointer = (clientX: number, clientY: number) => {
    const svg = svgRef.current
    if (!svg) return
    const rect = svg.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return

    // Clamp to vehicle interior bounds roughly (15%..85% X, 8%..93% Y)
    const rawX = ((clientX - rect.left) / rect.width) * 100
    const rawY = ((clientY - rect.top) / rect.height) * 100
    const x = Math.round(Math.min(90, Math.max(10, rawX)) * 10) / 10
    const y = Math.round(Math.min(93, Math.max(8, rawY)) * 10) / 10
    onChangePin({ x, y })
  }

  return (
    <div className="flex flex-col gap-2.5">
      {/* Vehicle Outline Switcher */}
      <div className="grid grid-cols-4 gap-1 rounded-xl bg-stone-100 dark:bg-stone-950 p-1 border border-stone-200 dark:border-stone-800">
        {VEHICLE_TYPES.map((v) => {
          const active = vehicleType === v.id
          return (
            <button
              key={v.id}
              type="button"
              onClick={() => onChangeVehicleType(v.id)}
              className={`rounded-lg py-1.5 px-1 text-[10.5px] font-bold transition ${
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

      {/* Interactive Tap/Drag Vehicle Diagram */}
      <div className="flex flex-col items-center justify-center rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950/70 p-3">
        <p className="text-[11px] font-medium text-stone-500 dark:text-stone-400 mb-1.5">
          Tap or drag anywhere in the vehicle to place the package
        </p>

        <svg
          ref={svgRef}
          viewBox="0 0 280 345"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            setDragging(true)
            updateFromPointer(e.clientX, e.clientY)
          }}
          onPointerMove={(e) => {
            if (!dragging) return
            updateFromPointer(e.clientX, e.clientY)
          }}
          onPointerUp={(e) => {
            setDragging(false)
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId)
            }
          }}
          className={`w-full ${compact ? 'max-w-[270px]' : 'max-w-[300px]'} h-auto select-none touch-none cursor-crosshair`}
          role="img"
          aria-label="Vehicle area diagram — tap or drag to place package"
        >
          <defs>
            <radialGradient id={gradId} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.95" />
              <stop offset="45%" stopColor="#f59e0b" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
            </radialGradient>
          </defs>

          <VehicleOutline vehicleType={vehicleType} />

          {/* Extra pins (e.g. Shift overview heatmap) */}
          {extraPins.map((ep, idx) => (
            <circle
              key={`${ep.x}-${ep.y}-${idx}`}
              cx={(ep.x / 100) * 280}
              cy={(ep.y / 100) * 345}
              r="24"
              fill={`url(#${gradId})`}
              opacity={0.75}
              className="pointer-events-none"
            />
          ))}

          {/* Active Fuzzy Movable Circle */}
          {pin && (
            <g className="pointer-events-none">
              <circle
                cx={(pin.x / 100) * 280}
                cy={(pin.y / 100) * 345}
                r="34"
                fill={`url(#${gradId})`}
              />
              <circle
                cx={(pin.x / 100) * 280}
                cy={(pin.y / 100) * 345}
                r="8"
                className="fill-amber-400 stroke-stone-950"
                strokeWidth="2"
              />
            </g>
          )}
        </svg>

        {/* No Location (?) clear button */}
        <button
          type="button"
          onClick={() => onChangePin(undefined)}
          className={`mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl py-2 px-3 text-xs font-bold border transition active:scale-95 ${
            !pin
              ? 'bg-amber-500 text-stone-950 border-amber-500 shadow-xs'
              : 'bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-700'
          }`}
        >
          <HelpCircle className="h-3.5 w-3.5" />
          <span>No Location (?)</span>
        </button>
      </div>
    </div>
  )
}

function legacyZoneToPin(zone: CarZone): CarPin | undefined {
  switch (zone) {
    case 'front':
      return { x: 64, y: 33 }
    case 'floor':
      return { x: 50, y: 44 }
    case 'back-left':
      return { x: 36, y: 54 }
    case 'back-right':
      return { x: 64, y: 54 }
    case 'trunk':
      return { x: 50, y: 77 }
    case 'trunk-fl':
      return { x: 37, y: 69 }
    case 'trunk-fr':
      return { x: 63, y: 69 }
    case 'trunk-rl':
      return { x: 37, y: 83 }
    case 'trunk-rr':
      return { x: 63, y: 83 }
    default:
      return undefined
  }
}

/**
 * Visual vehicle badge for package cards — shows the fuzzy glowing circle at the
 * package's exact spot (or ? when no location is set).
 */
export function MiniCarZoneIcon({
  pin,
  zone,
  vehicleType,
}: {
  pin?: CarPin
  zone: CarZone
  vehicleType: VehicleType
}) {
  const gradId = useId()
  const resolvedPin = pin ?? legacyZoneToPin(zone)

  if (!resolvedPin) {
    return (
      <div className="flex h-24 w-20 items-center justify-center rounded-2xl border border-stone-300 dark:border-stone-700 bg-stone-100 dark:bg-stone-800 text-2xl font-black text-stone-500 dark:text-stone-300">
        ?
      </div>
    )
  }

  return (
    <div className="flex h-28 w-24 items-center justify-center rounded-2xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 p-1">
      <svg viewBox="0 0 280 345" className="h-full w-full" aria-hidden="true">
        <defs>
          <radialGradient id={gradId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#f59e0b" stopOpacity="1" />
            <stop offset="50%" stopColor="#f59e0b" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </radialGradient>
        </defs>

        <VehicleOutline vehicleType={vehicleType} />

        <circle
          cx={(resolvedPin.x / 100) * 280}
          cy={(resolvedPin.y / 100) * 345}
          r="40"
          fill={`url(#${gradId})`}
        />
        <circle
          cx={(resolvedPin.x / 100) * 280}
          cy={(resolvedPin.y / 100) * 345}
          r="9"
          className="fill-amber-400 stroke-stone-950"
          strokeWidth="2.5"
        />
      </svg>
    </div>
  )
}
