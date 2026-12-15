import { Camera, Send, Crosshair, Download, Home, CheckCircle2, ExternalLink } from 'lucide-react';
import ScrambleLabel from './ScrambleLabel';
import ShiftButton from './ShiftButton';

export default function DashboardView({
  displayName,
  session,
  profile,
  profileLoading,
  telegramConnected,
  telegramStatusLoading,
  telegramLoading,
  telegramLink,
  message,
  windowsUrl,
  macosUrl,
  onTelegramConnect,
}) {
  return (
    <main className="min-h-screen bg-black pt-28 pb-20">
      <div className="mx-auto max-w-[1320px] px-5 md:px-10">
        {/* Heading Row */}
        <section className="mb-10 flex flex-col justify-between gap-5 border-b border-white/15 pb-8 md:flex-row md:items-end">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-[#161616] border border-[#00a65b]/50 px-3.5 py-1 font-mono-hud text-[10px] font-bold tracking-widest text-[#00a65b] uppercase">
              <span className="h-2 w-2 rounded-full bg-[#00a65b] animate-pulse" />
              <span>SECURE STUDENT PORTAL</span>
            </div>

            <h1 className="mt-4 font-display text-4xl sm:text-5xl md:text-6xl uppercase leading-[0.95] text-[#faf3e0]">
              WELCOME BACK,{' '}
              <span className="text-[#c1ff00]">
                <ScrambleLabel text={displayName.toUpperCase()} scrambleOnMount />
              </span>
            </h1>
            <p className="mt-2 font-sans text-base text-[#faf3e0]/75">
              “All systems nominal, sir.” Manage your hostel profile, Telegram bot link, and desktop
              sentinel installer.
            </p>
          </div>

          <div className="self-start rounded-full border-2 border-[#00a65b] bg-[#00a65b]/15 px-4 py-2 font-mono-hud text-xs font-bold tracking-wider text-[#00a65b] uppercase">
            ● ACCOUNT ACTIVE
          </div>
        </section>

        {/* Hostel Profile Card */}
        {profileLoading ? (
          <div className="mb-10 rounded-3xl border-2 border-white/15 bg-[#161616] p-8 font-mono-hud text-sm text-[#faf3e0]/80">
            Loading your student profile...
          </div>
        ) : (
          <section className="mb-12 rounded-3xl border-2 border-white/15 bg-[#161616] p-6 sm:p-8">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <p className="font-mono-hud text-[11px] font-bold tracking-widest text-[#c1ff00] uppercase">
                  YOUR INFORMATION
                </p>
                <h2 className="mt-1 font-display text-2xl uppercase text-[#faf3e0]">
                  Hostel Profile
                </h2>
              </div>
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-black text-[#c1ff00]">
                <Home size={20} />
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div className="rounded-2xl border border-white/10 bg-black p-4">
                <small className="font-mono-hud block text-[10px] text-[#faf3e0]/50 uppercase">
                  FULL NAME
                </small>
                <strong className="mt-1 block font-sans text-sm text-[#faf3e0]">
                  {profile?.full_name || displayName}
                </strong>
              </div>

              <div className="rounded-2xl border border-white/10 bg-black p-4">
                <small className="font-mono-hud block text-[10px] text-[#faf3e0]/50 uppercase">
                  HOSTEL
                </small>
                <strong className="mt-1 block font-sans text-sm text-[#faf3e0]">
                  {profile?.hostel || 'Not available'}
                </strong>
              </div>

              <div className="rounded-2xl border border-white/10 bg-black p-4">
                <small className="font-mono-hud block text-[10px] text-[#faf3e0]/50 uppercase">
                  BLOCK
                </small>
                <strong className="mt-1 block font-sans text-sm text-[#faf3e0]">
                  {profile?.block_number || 'Not available'}
                </strong>
              </div>

              <div className="rounded-2xl border border-white/10 bg-black p-4">
                <small className="font-mono-hud block text-[10px] text-[#faf3e0]/50 uppercase">
                  ROOM
                </small>
                <strong className="mt-1 block font-sans text-sm text-[#faf3e0]">
                  {profile?.room_number || 'Not available'}
                </strong>
              </div>

              <div className="rounded-2xl border border-white/10 bg-black p-4 sm:col-span-2 lg:col-span-1">
                <small className="font-mono-hud block text-[10px] text-[#faf3e0]/50 uppercase">
                  EMAIL
                </small>
                <strong className="mt-1 block break-all font-sans text-sm text-[#c1ff00]">
                  {session.user.email}
                </strong>
              </div>
            </div>
          </section>
        )}

        {/* Services Section Header */}
        <div className="mb-6">
          <p className="font-mono-hud text-[11px] font-bold tracking-widest text-[#ff16be] uppercase">
            SYSTEM OVERVIEW
          </p>
          <h2 className="mt-1 font-display text-3xl uppercase text-[#faf3e0]">
            Your Security Services
          </h2>
        </div>

        {/* 3 Acid-Pop Service Cards */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Card 1: Desktop Camera App (Lime) */}
          <article className="flex flex-col justify-between rounded-3xl bg-[#c1ff00] p-7 text-black">
            <div>
              <div className="mb-5 flex items-center justify-between">
                <span className="rounded-full bg-black px-3 py-1 font-mono-hud text-[10px] font-bold text-[#c1ff00] uppercase">
                  DESKTOP SENTINEL
                </span>
                <Camera size={24} strokeWidth={2.4} />
              </div>

              <h3 className="font-display text-2xl uppercase leading-tight">Camera System</h3>
              <p className="mt-2 font-sans text-sm font-medium leading-relaxed text-black/80">
                Download NITA JARVIS for Windows or macOS, log in with this account, draw your
                doorway ROI, and arm your room.
              </p>
            </div>

            <div className="mt-6 space-y-2.5">
              <a
                href={windowsUrl}
                className="flex w-full items-center justify-between rounded-2xl bg-black px-5 py-3.5 font-display text-xs uppercase tracking-wider text-[#faf3e0] transition-transform hover:-translate-y-0.5"
              >
                <span>Download for Windows (.exe)</span>
                <Download size={16} />
              </a>
              <a
                href={macosUrl}
                className="flex w-full items-center justify-between rounded-2xl border-2 border-black bg-transparent px-5 py-3 font-display text-xs uppercase tracking-wider text-black transition-colors hover:bg-black hover:text-[#c1ff00]"
              >
                <span>Download for macOS (.dmg)</span>
                <Download size={16} />
              </a>
            </div>
          </article>

          {/* Card 2: Telegram Alerts (Hot Pink) */}
          <article className="flex flex-col justify-between rounded-3xl bg-[#ff16be] p-7 text-[#faf3e0]">
            <div>
              <div className="mb-5 flex items-center justify-between">
                <span
                  className={`rounded-full px-3 py-1 font-mono-hud text-[10px] font-bold uppercase ${
                    telegramConnected ? 'bg-[#00a65b] text-black' : 'bg-black text-[#faf3e0]'
                  }`}
                >
                  {telegramStatusLoading
                    ? 'CHECKING'
                    : telegramConnected
                    ? 'CONNECTED'
                    : 'NOT CONNECTED'}
                </span>
                <Send size={24} strokeWidth={2.4} />
              </div>

              <h3 className="font-display text-2xl uppercase leading-tight">Telegram Alerts</h3>
              <p className="mt-2 font-sans text-sm font-medium leading-relaxed text-[#faf3e0]/90">
                Receive instant 5-photo motion bursts directly on Telegram through a secure
                one-time bot handshake.
              </p>
            </div>

            <div className="mt-6 space-y-3">
              {telegramConnected ? (
                <div className="inline-flex items-center gap-2 rounded-2xl bg-black px-5 py-3.5 font-display text-xs uppercase tracking-wider text-[#c1ff00]">
                  <CheckCircle2 size={16} />
                  <span>Telegram Connected</span>
                </div>
              ) : (
                <ShiftButton
                  variant="black"
                  size="md"
                  onClick={onTelegramConnect}
                  disabled={telegramLoading}
                >
                  {telegramLoading ? 'CREATING LINK...' : 'CONNECT TELEGRAM'}
                </ShiftButton>
              )}

              {telegramLink && (
                <div className="rounded-2xl border border-white/30 bg-black/80 p-4">
                  <a
                    href={telegramLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-display text-xs uppercase tracking-wider text-[#c1ff00] underline underline-offset-4"
                  >
                    <span>Open your personal Telegram link</span>
                    <ExternalLink size={13} />
                  </a>
                  <small className="mt-1.5 block font-mono-hud text-[10px] text-[#faf3e0]/70">
                    Expires in 10 minutes and can only be used once.
                  </small>
                </div>
              )}
            </div>
          </article>

          {/* Card 3: Motion Detection Status (Electric Blue) */}
          <article className="flex flex-col justify-between rounded-3xl bg-[#4461ff] p-7 text-[#faf3e0]">
            <div>
              <div className="mb-5 flex items-center justify-between">
                <span className="rounded-full bg-black px-3 py-1 font-mono-hud text-[10px] font-bold text-[#faf3e0] uppercase">
                  WAITING FOR CAMERA
                </span>
                <Crosshair size={24} strokeWidth={2.4} />
              </div>

              <h3 className="font-display text-2xl uppercase leading-tight">Motion Detection</h3>
              <p className="mt-2 font-sans text-sm font-medium leading-relaxed text-[#faf3e0]/90">
                Motion bursts activate once you run the NITA JARVIS desktop client and click “Start
                monitoring”.
              </p>
            </div>

            <div className="mt-6 rounded-2xl border border-white/25 bg-black/35 p-4 font-mono-hud text-xs text-[#faf3e0]/90">
              Monitoring inactive in browser · Launch desktop sentinel to arm room.
            </div>
          </article>
        </section>

        {message && (
          <p
            role="status"
            className="mt-6 rounded-2xl border border-[#c1ff00]/60 bg-[#c1ff00]/10 px-5 py-3.5 font-mono-hud text-xs text-[#c1ff00]"
          >
            {message}
          </p>
        )}

        <p className="mt-8 rounded-2xl border-l-4 border-[#c1ff00] bg-[#161616] px-5 py-4 font-mono-hud text-xs leading-relaxed text-[#faf3e0]/75">
          Camera monitoring runs locally on your laptop — never from this website. Download the
          Windows or macOS desktop agent above to arm your hostel room.
        </p>
      </div>
    </main>
  );
}
