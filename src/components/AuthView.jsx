import { ArrowLeft, Shield } from 'lucide-react';
import ScrambleLabel from './ScrambleLabel';
import ShiftButton from './ShiftButton';

export default function AuthView({
  isRegister,
  setIsRegister,
  fullName,
  setFullName,
  email,
  setEmail,
  password,
  setPassword,
  hostel,
  setHostel,
  blockNumber,
  setBlockNumber,
  roomNumber,
  setRoomNumber,
  message,
  setMessage,
  loading,
  onSubmit,
  onBackHome,
}) {
  return (
    <main className="min-h-screen bg-black pt-28 pb-20">
      <div className="mx-auto max-w-[1160px] px-5 md:px-10">
        <button
          type="button"
          onClick={onBackHome}
          className="mb-8 inline-flex items-center gap-2 rounded-full border border-white/25 bg-[#161616] px-4 py-2 font-mono-hud text-xs font-bold uppercase text-[#faf3e0] transition-colors hover:border-[#c1ff00] hover:text-[#c1ff00]"
        >
          <ArrowLeft size={14} />
          <span>Back to home</span>
        </button>

        <div className="grid grid-cols-1 overflow-hidden rounded-3xl border-2 border-white/15 bg-[#101012] lg:grid-cols-12">
          {/* Left Acid-Pop Intro Panel */}
          <section className="flex flex-col justify-between bg-[#161616] p-8 sm:p-12 lg:col-span-5 border-b border-white/15 lg:border-b-0 lg:border-r">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-[#c1ff00] px-3.5 py-1 font-mono-hud text-[10px] font-bold tracking-widest text-black uppercase">
                <Shield size={13} />
                <span>STUDENT ACCESS</span>
              </div>

              <h1 className="mt-6 font-display text-4xl sm:text-5xl uppercase leading-[0.9] text-[#faf3e0]">
                {isRegister ? (
                  <>
                    YOUR ROOM.
                    <br />
                    <span className="text-[#c1ff00]">
                      <ScrambleLabel text="YOUR WATCH." scrambleOnMount />
                    </span>
                  </>
                ) : (
                  <>
                    WELCOME
                    <br />
                    <span className="text-[#ff16be]">
                      <ScrambleLabel text="BACK, SIR." scrambleOnMount />
                    </span>
                  </>
                )}
              </h1>

              <p className="mt-5 font-sans text-base leading-relaxed text-[#faf3e0]/80">
                Sign in to manage your NITA JARVIS hostel profile, generate your encrypted one-time
                Telegram bot link, and download the desktop sentinel app.
              </p>
            </div>

            <div className="mt-10 rounded-2xl border border-white/15 bg-black p-4 font-mono-hud text-xs text-[#faf3e0]/75">
              <div className="font-bold text-[#c1ff00] uppercase mb-1">SUPABASE AUTHENTICATION</div>
              <div>Credentials verified directly via Supabase. Hostel metadata routes your Telegram alerts.</div>
            </div>
          </section>

          {/* Right Form Panel */}
          <section className="p-8 sm:p-12 lg:col-span-7">
            <div className="mb-7">
              <p className="font-mono-hud text-[11px] font-bold tracking-widest text-[#ff16be] uppercase">
                {isRegister ? 'NEW HOSTEL ACCOUNT' : 'STUDENT PORTAL'}
              </p>
              <h2 className="mt-2 font-display text-3xl uppercase text-[#faf3e0]">
                {isRegister ? 'Create your account' : 'Sign in'}
              </h2>
              <p className="mt-1 font-sans text-sm text-[#faf3e0]/70">
                {isRegister
                  ? 'Enter your college email and NIT Agartala hostel details.'
                  : 'Enter your account credentials to open your security dashboard.'}
              </p>
            </div>

            <form onSubmit={onSubmit} className="space-y-4">
              {isRegister && (
                <div>
                  <label className="mb-1.5 block font-mono-hud text-[11px] font-bold text-[#faf3e0]/70 uppercase">
                    Full Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Arjun Sharma"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                    className="w-full rounded-xl border-2 border-white/15 bg-black px-4 py-3 font-sans text-sm text-[#faf3e0] placeholder:text-[#faf3e0]/35 focus:border-[#c1ff00] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="mb-1.5 block font-mono-hud text-[11px] font-bold text-[#faf3e0]/70 uppercase">
                  College Email Address
                </label>
                <input
                  type="email"
                  placeholder="student@nita.ac.in"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full rounded-xl border-2 border-white/15 bg-black px-4 py-3 font-sans text-sm text-[#faf3e0] placeholder:text-[#faf3e0]/35 focus:border-[#c1ff00] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block font-mono-hud text-[11px] font-bold text-[#faf3e0]/70 uppercase">
                  Password
                </label>
                <input
                  type="password"
                  placeholder="At least 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={6}
                  required
                  className="w-full rounded-xl border-2 border-white/15 bg-black px-4 py-3 font-sans text-sm text-[#faf3e0] placeholder:text-[#faf3e0]/35 focus:border-[#c1ff00] focus:outline-none"
                />
              </div>

              {isRegister && (
                <>
                  <div>
                    <label
                      htmlFor="hostel"
                      className="mb-1.5 block font-mono-hud text-[11px] font-bold text-[#faf3e0]/70 uppercase"
                    >
                      Hostel
                    </label>
                    <select
                      id="hostel"
                      value={hostel}
                      onChange={(e) => setHostel(e.target.value)}
                      required
                      className="w-full rounded-xl border-2 border-white/15 bg-black px-4 py-3 font-sans text-sm text-[#faf3e0] focus:border-[#c1ff00] focus:outline-none"
                    >
                      <option value="" disabled>
                        Select hostel
                      </option>
                      <option value="RNT hostel">RNT hostel</option>
                      <option value="Aryabhatta hostel">Aryabhatta hostel</option>
                      <option value="Gargi hostel">Gargi hostel</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block font-mono-hud text-[11px] font-bold text-[#faf3e0]/70 uppercase">
                        Block Number
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. B-3"
                        value={blockNumber}
                        onChange={(e) => setBlockNumber(e.target.value)}
                        required
                        className="w-full rounded-xl border-2 border-white/15 bg-black px-4 py-3 font-sans text-sm text-[#faf3e0] placeholder:text-[#faf3e0]/35 focus:border-[#c1ff00] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block font-mono-hud text-[11px] font-bold text-[#faf3e0]/70 uppercase">
                        Room Number
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 204"
                        value={roomNumber}
                        onChange={(e) => setRoomNumber(e.target.value)}
                        required
                        className="w-full rounded-xl border-2 border-white/15 bg-black px-4 py-3 font-sans text-sm text-[#faf3e0] placeholder:text-[#faf3e0]/35 focus:border-[#c1ff00] focus:outline-none"
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="pt-2">
                <ShiftButton variant="lime" size="lg" type="submit" disabled={loading}>
                  {loading
                    ? 'PLEASE WAIT...'
                    : isRegister
                    ? 'CREATE ACCOUNT'
                    : 'SIGN IN TO PORTAL'}
                </ShiftButton>
              </div>
            </form>

            {message && (
              <p
                role="status"
                className="mt-5 rounded-xl border border-[#c1ff00]/60 bg-[#c1ff00]/10 px-4 py-3 font-mono-hud text-xs text-[#c1ff00]"
              >
                {message}
              </p>
            )}

            <p className="mt-6 font-sans text-sm text-[#faf3e0]/75">
              {isRegister ? 'Already registered?' : 'New student?'}{' '}
              <button
                type="button"
                onClick={() => {
                  setIsRegister(!isRegister);
                  setMessage('');
                }}
                className="font-display text-xs uppercase tracking-wider text-[#ff16be] underline underline-offset-4 hover:text-[#c1ff00]"
              >
                {isRegister ? 'Sign in' : 'Create an account'}
              </button>
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
