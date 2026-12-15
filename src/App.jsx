import { useEffect, useState } from 'react';
import { supabase } from './lib/supabase';
import Navbar from './components/Navbar';
import LandingPage from './components/LandingPage';
import AuthView from './components/AuthView';
import DashboardView from './components/DashboardView';
import Footer from './components/Footer';

const WINDOWS_DOWNLOAD_URL =
  'https://github.com/RealChadOfNITA/NITA-JARVIS/releases/download/v1.0.0/NITA_JARVIS_main.exe';
const MACOS_DOWNLOAD_URL =
  'https://github.com/RealChadOfNITA/NITA-JARVIS/releases/download/v1.0.1/NITA_JARVIS_macOS.dmg';

function App() {
  const [page, setPage] = useState('home');
  const [isRegister, setIsRegister] = useState(false);
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [hostel, setHostel] = useState('');
  const [blockNumber, setBlockNumber] = useState('');
  const [roomNumber, setRoomNumber] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [telegramLoading, setTelegramLoading] = useState(false);
  const [telegramLink, setTelegramLink] = useState('');
  const [telegramConnected, setTelegramConnected] = useState(false);
  const [telegramStatusLoading, setTelegramStatusLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;
      if (error) setMessage(error.message);
      setSession(data?.session ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      if (newSession) setPage('dashboard');
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!session?.user) {
      setProfile(null);
      setTelegramConnected(false);
      setTelegramStatusLoading(false);
      return;
    }

    let active = true;

    async function loadProfile() {
      setProfileLoading(true);
      const { data, error } = await supabase
        .from('profiles')
        .select('full_name, hostel, block_number, room_number')
        .eq('id', session.user.id)
        .maybeSingle();

      if (!active) return;

      if (error) {
        setMessage('Could not load profile: ' + error.message);
      } else {
        setProfile(data);
      }
      setProfileLoading(false);
    }

    async function checkTelegramStatus() {
      setTelegramStatusLoading(true);
      const { data, error } = await supabase.functions.invoke('telegram-status');

      if (!active) return;

      if (error) {
        console.error('Telegram status check failed:', error);
      } else {
        setTelegramConnected(data?.connected === true);
      }
      setTelegramStatusLoading(false);
    }

    loadProfile();
    checkTelegramStatus();

    return () => {
      active = false;
    };
  }, [session]);

  function openAuth(register = false) {
    setIsRegister(register);
    setMessage('');
    setPage('auth');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function navigateHome() {
    setPage('home');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage('');
    setLoading(true);

    try {
      if (isRegister) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
              hostel,
              block_number: blockNumber,
              room_number: roomNumber,
            },
          },
        });

        if (error) throw error;

        if (data.session) {
          setMessage('Account created successfully!');
          setPage('dashboard');
        } else {
          setMessage('Registration successful! Please confirm your email, then sign in.');
          setIsRegister(false);
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;
        setMessage('');
      }
    } catch (error) {
      setMessage(error.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }

  async function handleTelegramConnect() {
    setTelegramLoading(true);
    setTelegramLink('');
    setMessage('');

    try {
      const { data, error } = await supabase.functions.invoke('create-telegram-link');

      if (error) throw error;

      if (!data?.bot_url) {
        throw new Error('The server did not return a Telegram link.');
      }

      setTelegramLink(data.bot_url);
      setMessage('Your personal Telegram connection link is ready!');
    } catch (error) {
      console.error('Telegram connection error:', error);
      setMessage(error.message || 'Could not create your Telegram connection link.');
    } finally {
      setTelegramLoading(false);
    }
  }

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setMessage(error.message);
    } else {
      setMessage('');
      setProfile(null);
      setTelegramLink('');
      setPage('home');
    }
  }

  const displayName =
    profile?.full_name || session?.user?.user_metadata?.full_name || 'Student';

  const activeView = session && page !== 'home' ? 'dashboard' : page === 'auth' ? 'auth' : 'home';

  return (
    <div className="min-h-screen bg-black text-[#faf3e0]">
      <Navbar
        view={activeView}
        isAuthenticated={Boolean(session)}
        onNavigateHome={navigateHome}
        onOpenAuth={openAuth}
        onOpenDashboard={() => setPage('dashboard')}
        onLogout={handleLogout}
      />

      {activeView === 'dashboard' && session ? (
        <DashboardView
          displayName={displayName}
          session={session}
          profile={profile}
          profileLoading={profileLoading}
          telegramConnected={telegramConnected}
          telegramStatusLoading={telegramStatusLoading}
          telegramLoading={telegramLoading}
          telegramLink={telegramLink}
          message={message}
          windowsUrl={WINDOWS_DOWNLOAD_URL}
          macosUrl={MACOS_DOWNLOAD_URL}
          onTelegramConnect={handleTelegramConnect}
        />
      ) : activeView === 'auth' ? (
        <AuthView
          isRegister={isRegister}
          setIsRegister={setIsRegister}
          fullName={fullName}
          setFullName={setFullName}
          email={email}
          setEmail={setEmail}
          password={password}
          setPassword={setPassword}
          hostel={hostel}
          setHostel={setHostel}
          blockNumber={blockNumber}
          setBlockNumber={setBlockNumber}
          roomNumber={roomNumber}
          setRoomNumber={setRoomNumber}
          message={message}
          setMessage={setMessage}
          loading={loading}
          onSubmit={handleSubmit}
          onBackHome={navigateHome}
        />
      ) : (
        <main>
          <LandingPage onGetStarted={() => openAuth(true)} />
        </main>
      )}

      <Footer onOpenAuth={openAuth} onNavigateHome={navigateHome} />
    </div>
  );
}

export default App;
