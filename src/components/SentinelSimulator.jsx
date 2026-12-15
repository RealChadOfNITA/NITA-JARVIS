import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Crosshair,
  Play,
  Square,
  Sun,
  Send,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import WaveHeading from './WaveHeading';
import ShiftButton from './ShiftButton';

const HOSTEL_OPTIONS = ['RNT Hostel', 'Aryabhatta Hostel', 'Gargi Hostel'];

/**
 * Interactive Sentinel Simulator: models the actual NITA_JARVIS_main.py
 * workflow — doorway ROI drawing, exit countdown, MOG2 motion bounding box,
 * >60% lighting-shift immunity, and 5-photo RAM burst to Telegram.
 */
export default function SentinelSimulator() {
  const stageRef = useRef(null);
  const [hostel, setHostel] = useState('RNT Hostel');
  const [roomTag, setRoomTag] = useState('B-3 / 204');

  // Sentinel state: 'preview' | 'arming' | 'armed'
  const [status, setStatus] = useState('preview');
  const [countdown, setCountdown] = useState(0);
  const [roi, setRoi] = useState({ x: 58, y: 18, w: 28, h: 66 }); // percentage
  const [dragStart, setDragStart] = useState(null);
  const [draftRoi, setDraftRoi] = useState(null);

  const [motionActive, setMotionActive] = useState(false);
  const [lightFlash, setLightFlash] = useState(false);
  const [burstCount, setBurstCount] = useState(0);
  const [events, setEvents] = useState([
    {
      id: 1,
      time: '20:14:02',
      type: 'info',
      text: 'Camera initialized. Drag inside the frame to box your doorway ROI.',
    },
    {
      id: 2,
      time: '20:14:05',
      type: 'ok',
      text: 'Supabase session active. Telegram bot relay standing by.',
    },
  ]);

  const appendLog = (text, type = 'info') => {
    const now = new Date();
    const time = now.toTimeString().slice(0, 8);
    setEvents((prev) => [{ id: Date.now() + Math.random(), time, type, text }, ...prev].slice(0, 8));
  };

  // Simulated 20s exit countdown compressed to 3s for snappy interactive demo
  useEffect(() => {
    if (status !== 'arming') return;
    const timer = setTimeout(() => {
      if (countdown <= 1) {
        setCountdown(0);
        setStatus('armed');
        appendLog('ARMED — MOG2 background model locked. Watching doorway ROI.', 'ok');
      } else {
        setCountdown((c) => c - 1);
      }
    }, 650);
    return () => clearTimeout(timer);
  }, [status, countdown]);

  // Burst capture timer when motion triggers
  useEffect(() => {
    if (!motionActive || burstCount >= 5) {
      if (motionActive && burstCount >= 5) {
        const doneTimer = setTimeout(() => {
          setMotionActive(false);
          appendLog(`5/5 JPEG frames delivered to Telegram for ${hostel} (${roomTag}).`, 'ok');
        }, 900);
        return () => clearTimeout(doneTimer);
      }
      return;
    }

    const t = setTimeout(() => {
      const next = burstCount + 1;
      setBurstCount(next);
      appendLog(`Captured & queued Photo ${next}/5 in RAM -> send-motion-alert`, 'alert');
    }, 420);

    return () => clearTimeout(t);
  }, [motionActive, burstCount, hostel, roomTag]);

  const handleArm = () => {
    setMotionActive(false);
    setBurstCount(0);
    setStatus('arming');
    setCountdown(3);
    appendLog('Arming requested (20s exit delay simulated in 3s). Leave the room.', 'warn');
  };

  const handleDisarm = () => {
    setStatus('preview');
    setCountdown(0);
    setMotionActive(false);
    setBurstCount(0);
    appendLog('Sentinel disarmed. Returned to preview mode.', 'info');
  };

  const handleTriggerMotion = () => {
    if (status !== 'armed') {
      appendLog('Sentinel must be ARMED first — click "Arm Sentinel" to lock the doorway.', 'warn');
      return;
    }
    if (motionActive) return;
    setBurstCount(1);
    setMotionActive(true);
    appendLog(`MOTION DETECTED inside ROI! Firing 5-photo burst...`, 'alert');
  };

  const handleLightingTest = () => {
    setLightFlash(true);
    setTimeout(() => setLightFlash(false), 550);
    appendLog(
      'Lighting shift detected (>60% frame changed). Ignored by LIGHT_CHANGE_FRACTION — 0 false alerts.',
      'ok'
    );
  };

  // Pointer ROI drawing handlers
  const getRelativePoint = (clientX, clientY) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    const x = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100));
    return { x, y };
  };

  const handlePointerDown = (e) => {
    const pt = getRelativePoint(e.clientX, e.clientY);
    setDragStart(pt);
    setDraftRoi({ x: pt.x, y: pt.y, w: 0, h: 0 });
  };

  const handlePointerMove = (e) => {
    if (!dragStart) return;
    const pt = getRelativePoint(e.clientX, e.clientY);
    setDraftRoi({
      x: Math.min(dragStart.x, pt.x),
      y: Math.min(dragStart.y, pt.y),
      w: Math.abs(pt.x - dragStart.x),
      h: Math.abs(pt.y - dragStart.y),
    });
  };

  const handlePointerUp = () => {
    if (!dragStart) return;
    if (draftRoi && draftRoi.w >= 6 && draftRoi.h >= 6) {
      setRoi(draftRoi);
      appendLog('Doorway ROI updated. MOG2 background model re-learning region.', 'info');
    }
    setDragStart(null);
    setDraftRoi(null);
  };

  const activeRoi = draftRoi || roi;

  return (
    <section id="simulator" className="relative border-t border-white/15 bg-black py-20 md:py-28">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10">
        {/* Section Header */}
        <div className="mb-12 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <p className="font-mono-hud mb-3 text-xs font-bold tracking-[0.22em] text-[#c1ff00] uppercase">
              01 // LIVE WORKFLOW SANDBOX
            </p>
            <WaveHeading
              as="h2"
              waveColor="#c1ff00"
              className="font-display text-4xl sm:text-5xl md:text-7xl uppercase leading-[0.92] text-[#faf3e0]"
            >
              TEST THE SENTINEL
            </WaveHeading>
          </div>
          <p className="max-w-md font-sans text-base text-[#faf3e0]/75">
            Try the real desktop loop right in your browser: drag a box over the doorway, arm the room,
            and fire a simulated 5-photo Telegram burst.
          </p>
        </div>

        {/* Main Simulator Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left 7 cols: Interactive Camera / ROI Viewport */}
          <div className="lg:col-span-7 flex flex-col rounded-3xl border-2 border-white/15 bg-[#111114] p-4 sm:p-6">
            {/* Toolbar */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Camera size={18} className="text-[#c1ff00]" />
                <span className="font-display text-sm uppercase tracking-wider text-[#faf3e0]">
                  OPENCV FEED · SIMULATED
                </span>
              </div>

              <span
                className={`inline-flex items-center gap-2 rounded-full px-3 py-1 font-mono-hud text-[11px] font-bold uppercase ${
                  motionActive
                    ? 'bg-[#ff2c2c] text-[#faf3e0]'
                    : status === 'armed'
                    ? 'bg-[#00a65b] text-black'
                    : status === 'arming'
                    ? 'bg-[#c1ff00] text-black'
                    : 'bg-white/10 text-[#faf3e0]'
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-current animate-pulse" />
                {motionActive
                  ? 'MOTION DETECTED'
                  : status === 'armed'
                  ? 'ARMED · WATCHING'
                  : status === 'arming'
                  ? `ARMING IN ${countdown}S`
                  : 'PREVIEW ONLY'}
              </span>
            </div>

            {/* Interactive Room Canvas */}
            <div
              ref={stageRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              className="relative aspect-[16/10] w-full cursor-crosshair select-none overflow-hidden rounded-2xl border border-white/20 bg-[#070709]"
            >
              {/* Stylized hostel room architecture */}
              <svg
                viewBox="0 0 800 500"
                className="h-full w-full pointer-events-none"
                preserveAspectRatio="xMidYMid slice"
              >
                {/* Room perspective walls & floor */}
                <rect width="800" height="500" fill="#07080b" />
                <polygon points="0,0 160,90 160,390 0,500" fill="#0d0e13" stroke="#22252e" />
                <polygon points="800,0 640,90 640,390 800,500" fill="#0d0e13" stroke="#22252e" />
                <rect x="160" y="90" width="480" height="300" fill="#0a0b0f" stroke="#22252e" />
                <polygon points="0,500 160,390 640,390 800,500" fill="#11131a" stroke="#22252e" />

                {/* Desk + laptop */}
                <rect x="200" y="295" width="170" height="22" rx="4" fill="#1b1e28" stroke="#303647" />
                <rect x="215" y="317" width="14" height="73" fill="#161822" />
                <rect x="340" y="317" width="14" height="73" fill="#161822" />
                <polygon points="245,295 280,262 325,262 300,295" fill="#232838" stroke="#c1ff00" strokeOpacity="0.45" />

                {/* Hostel Doorway */}
                <rect x="485" y="128" width="125" height="262" fill="#141720" stroke="#faf3e0" strokeOpacity="0.35" strokeWidth="2" />
                <circle cx="502" cy="264" r="5" fill="#c1ff00" />
                <text x="547" y="114" textAnchor="middle" fill="#faf3e0" fillOpacity="0.45" fontSize="13" fontFamily="monospace">
                  DOORWAY
                </text>

                {/* Simulated intruder silhouette when motion triggers */}
                {motionActive && (
                  <g>
                    <circle cx="548" cy="215" r="22" fill="#ff16be" fillOpacity="0.85" />
                    <path
                      d="M510 385C510 310 520 252 548 252C576 252 586 310 586 385Z"
                      fill="#ff16be"
                      fillOpacity="0.75"
                    />
                  </g>
                )}
              </svg>

              {/* Lighting-shift flash demonstration */}
              <div
                className={`pointer-events-none absolute inset-0 bg-[#faf3e0] transition-opacity duration-300 ${
                  lightFlash ? 'opacity-65' : 'opacity-0'
                }`}
              />

              {/* Scanline overlay */}
              <div className="scanline-overlay pointer-events-none absolute inset-0" />

              {/* User-drawn Doorway ROI rectangle */}
              <div
                style={{
                  left: `${activeRoi.x}%`,
                  top: `${activeRoi.y}%`,
                  width: `${activeRoi.w}%`,
                  height: `${activeRoi.h}%`,
                }}
                className={`pointer-events-none absolute border-2 transition-colors ${
                  motionActive
                    ? 'border-[#00a65b] bg-[#00a65b]/15'
                    : 'border-dashed border-[#c1ff00] bg-[#c1ff00]/10'
                }`}
              >
                <span className="absolute -top-6 left-0 bg-[#c1ff00] px-2 py-0.5 font-mono-hud text-[10px] font-bold text-black uppercase">
                  {motionActive ? 'MOG2 CONTOUR MATCH' : 'DOORWAY ROI'}
                </span>
              </div>

              {/* Arming countdown overlay matching draw_hud() */}
              {status === 'arming' && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-black/55 backdrop-blur-[2px]">
                  <span className="font-display text-7xl text-[#c1ff00]">{countdown}</span>
                  <span className="font-mono-hud mt-2 text-xs font-bold tracking-widest text-[#faf3e0] uppercase">
                    LEAVE THE ROOM — ARMING SENTINEL
                  </span>
                </div>
              )}

              {/* Alert Top Banner matching draw_hud() */}
              {motionActive && (
                <div className="pointer-events-none absolute top-0 left-0 right-0 flex items-center justify-center gap-2 bg-[#ff2c2c] py-2 font-display text-sm tracking-widest text-[#faf3e0] uppercase">
                  <AlertTriangle size={16} />
                  <span>MOTION DETECTED · BURST {burstCount}/5</span>
                </div>
              )}

              {/* Bottom corner HUD timestamp */}
              <div className="pointer-events-none absolute bottom-2.5 left-3 right-3 flex items-center justify-between font-mono-hud text-[10px] text-[#faf3e0]/75">
                <span>DRAG ANYWHERE TO REPOSITION DOORWAY ROI</span>
                <span>{hostel.toUpperCase()} · {roomTag}</span>
              </div>
            </div>

            {/* Simulator Control Bar */}
            <div className="mt-4 flex flex-wrap items-center gap-3">
              {status === 'preview' ? (
                <button
                  type="button"
                  onClick={handleArm}
                  className="inline-flex items-center gap-2 rounded-full bg-[#c1ff00] px-5 py-2.5 font-display text-xs uppercase tracking-wider text-black transition-transform hover:-translate-y-0.5"
                >
                  <Play size={14} fill="currentColor" />
                  <span>Arm Sentinel (20s Sim)</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleDisarm}
                  className="inline-flex items-center gap-2 rounded-full bg-[#ff2c2c] px-5 py-2.5 font-display text-xs uppercase tracking-wider text-[#faf3e0] transition-transform hover:-translate-y-0.5"
                >
                  <Square size={14} fill="currentColor" />
                  <span>Stop Monitoring</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleTriggerMotion}
                className="inline-flex items-center gap-2 rounded-full border-2 border-[#ff16be] bg-[#ff16be]/15 px-5 py-2.5 font-display text-xs uppercase tracking-wider text-[#ff16be] transition-colors hover:bg-[#ff16be] hover:text-[#faf3e0]"
              >
                <Crosshair size={14} />
                <span>Simulate Intruder</span>
              </button>

              <button
                type="button"
                onClick={handleLightingTest}
                className="inline-flex items-center gap-2 rounded-full border border-white/25 px-4 py-2.5 font-mono-hud text-xs font-bold uppercase text-[#faf3e0]/85 transition-colors hover:border-[#faf3e0]"
              >
                <Sun size={14} />
                <span>Light Flicker Test</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setRoi({ x: 58, y: 18, w: 28, h: 66 });
                  appendLog('Doorway ROI reset to default frame.', 'info');
                }}
                className="ml-auto inline-flex items-center gap-1.5 font-mono-hud text-[11px] text-[#faf3e0]/60 hover:text-[#c1ff00]"
              >
                <RotateCcw size={13} />
                <span>Reset ROI</span>
              </button>
            </div>
          </div>

          {/* Right 5 cols: Hostel Location + Live Telegram Bot Relay Preview */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-5 rounded-3xl border-2 border-white/15 bg-[#161616] p-5 sm:p-6">
            <div>
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#4461ff] text-[#faf3e0]">
                    <Send size={17} />
                  </span>
                  <div>
                    <div className="font-display text-sm uppercase text-[#faf3e0]">
                      NITA JARVIS BOT
                    </div>
                    <div className="font-mono-hud text-[10px] text-[#00a65b]">
                      ● SUPABASE EDGE RELAY ACTIVE
                    </div>
                  </div>
                </div>
                <span className="rounded-lg border border-white/15 bg-black px-2.5 py-1 font-mono-hud text-[10px] text-[#faf3e0]/70">
                  RAM QUEUE: {burstCount}/5
                </span>
              </div>

              {/* Quick Hostel Picker */}
              <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <select
                  aria-label="Select simulated hostel"
                  value={hostel}
                  onChange={(e) => setHostel(e.target.value)}
                  className="rounded-xl border border-white/20 bg-black px-3 py-2 font-mono-hud text-xs text-[#faf3e0] focus:border-[#c1ff00] focus:outline-none"
                >
                  {HOSTEL_OPTIONS.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
                <input
                  aria-label="Block and Room"
                  type="text"
                  value={roomTag}
                  onChange={(e) => setRoomTag(e.target.value)}
                  className="rounded-xl border border-white/20 bg-black px-3 py-2 font-mono-hud text-xs text-[#faf3e0] focus:border-[#c1ff00] focus:outline-none"
                  placeholder="Block / Room"
                />
              </div>

              {/* Telegram Alert Bubble */}
              <div className="mb-4 rounded-2xl border border-[#4461ff]/50 bg-[#0d1224] p-4">
                <div className="mb-2 flex items-center justify-between font-mono-hud text-[10px] text-[#faf3e0]/60">
                  <span>TELEGRAM ALERT PREVIEW</span>
                  <span>{burstCount > 0 ? 'LIVE PAYLOAD' : 'STANDBY'}</span>
                </div>
                {burstCount > 0 ? (
                  <div className="space-y-2">
                    <p className="font-mono-hud text-xs leading-relaxed text-[#faf3e0]">
                      <strong className="text-[#c1ff00]">J.A.R.V.I.S.:</strong> "Sir, someone just
                      crossed the doorway."
                      <br />
                      Hostel: {hostel} · {roomTag}
                      <br />
                      Burst: Photo {burstCount}/5 (JPEG in RAM)
                    </p>
                    <div className="grid grid-cols-5 gap-1.5 pt-1">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <div
                          key={n}
                          className={`flex h-9 items-center justify-center rounded-lg border font-mono-hud text-[10px] font-bold transition-all ${
                            n <= burstCount
                              ? 'border-[#c1ff00] bg-[#c1ff00] text-black scale-100'
                              : 'border-white/15 bg-black/50 text-[#faf3e0]/40 scale-95'
                          }`}
                        >
                          #{n}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 font-mono-hud text-xs text-[#faf3e0]/65">
                    <CheckCircle2 size={15} className="text-[#00a65b] shrink-0" />
                    <span>No unacknowledged motion events. Arm room & click "Simulate Intruder".</span>
                  </div>
                )}
              </div>

              {/* Terminal Activity Log */}
              <div className="rounded-2xl border border-white/10 bg-black p-3.5">
                <div className="mb-2 font-mono-hud text-[10px] tracking-widest text-[#faf3e0]/50 uppercase">
                  ACTIVITY LOG
                </div>
                <div className="max-h-40 space-y-1.5 overflow-y-auto pr-1 font-mono-hud text-[11px]">
                  {events.map((ev) => (
                    <div key={ev.id} className="leading-snug">
                      <span className="text-[#faf3e0]/45">[{ev.time}] </span>
                      <span
                        className={
                          ev.type === 'alert'
                            ? 'text-[#ff16be] font-bold'
                            : ev.type === 'ok'
                            ? 'text-[#c1ff00]'
                            : ev.type === 'warn'
                            ? 'text-[#faf3e0]'
                            : 'text-[#faf3e0]/75'
                        }
                      >
                        {ev.text}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-white/10 pt-4">
              <span className="font-mono-hud text-[11px] text-[#faf3e0]/60">
                Ready to run on your real laptop?
              </span>
              <ShiftButton variant="lime" size="sm" href="#deploy">
                GET DESKTOP AGENT
              </ShiftButton>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
