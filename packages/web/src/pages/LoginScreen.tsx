import { FormEvent, ReactNode, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { useAuthStore } from '../stores/authStore';
import { analytics } from '../services/analytics';

interface LoginScreenProps {
  onComplete: () => void;
  onGuestPlay: () => void;
}

import { ClubEmblem } from '../components/ClubEmblem';
import { PracticeHand } from './PracticeHand';
import { getPendingRoomCode } from '../services/referralAttribution';
import './club.css';

type AuthMode = 'practice' | 'welcome' | 'login' | 'register';

export function LoginScreen({ onComplete, onGuestPlay }: LoginScreenProps) {
  const [mode, setMode] = useState<AuthMode>('welcome');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isAdult, setIsAdult] = useState(false);
  const { loginWithCredentials, register, loginAsGuest, isLoading, error, clearError } = useAuthStore();

  const changeMode = (nextMode: AuthMode) => {
    clearError();
    setMode(nextMode);
  };

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    analytics.authStarted('login');
    await loginWithCredentials(email, password);
    if (!useAuthStore.getState().error) onComplete();
  };

  const handleRegister = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    analytics.authStarted('register');
    await register(username, email, password);
    if (!useAuthStore.getState().error) onComplete();
  };

  const handleGuestPlay = async () => {
    analytics.authStarted('guest');
    await loginAsGuest();
    if (!useAuthStore.getState().error) onGuestPlay();
  };

  const invite = getPendingRoomCode();
  if (mode === 'practice') return (
    <main className="club-entry">
      <PracticeHand onExit={() => changeMode('welcome')} />
    </main>
  );

  return (
    <main className="club-entry">
      <div className="entry-wrap">
        <header className="flex items-center justify-between">
          <span className="font-display text-xl font-bold"><span className="mr-2 text-[#ffcf76]">♠</span>Teen Patti Social</span>
          <span className="text-xs text-[#d5d8c6]">18+ · Social play</span>
        </header>
        <div className="entry-grid">
          <section className={mode === 'welcome' ? 'entry-art' : 'entry-art hidden lg:block'}>
            <ClubEmblem />
            <h1>Three cards.<br /><em>Your circle.</em></h1>
            <p>Host a private table and invite friends with one link.</p>
          </section>
          <section className="entry-actions">
            <AnimatePresence mode="wait">
              {mode === 'welcome' ? (
                <motion.div key="welcome" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <h2 className="mb-5 font-display text-3xl font-bold">{invite ? `Join table ${invite}` : 'Take a seat'}</h2>
                  <div>
                    <label className="mt-1 flex cursor-pointer items-start gap-3 rounded-2xl border border-white/10 bg-[#07110E] px-4 py-4 text-sm leading-5 text-[#C7D3CC] ">
                      <input
                        type="checkbox"
                        checked={isAdult}
                        onChange={(event) => setIsAdult(event.target.checked)}
                        className="mt-0.5 h-5 w-5 shrink-0 accent-[#E8B04A]"
                      />
                      <span><strong className="font-semibold text-[#F6ECD8]">I am 18 or older.</strong><span className="mt-0.5 block text-xs text-[#aec4ba]">Play chips only. No purchases or cash prizes.</span></span>
                    </label>

                    <button
                      type="button"
                      onClick={() => void handleGuestPlay()}
                      disabled={!isAdult || isLoading}
                      className="entry-primary mt-4"
                    >
                      {isLoading ? 'Preparing your seat…' : invite ? 'Join as guest' : 'Play as guest'}
                    </button>
                    <button className="entry-secondary" disabled={!isAdult || isLoading} onClick={() => changeMode('practice')}>
                      Try a practice hand
                    </button>
                    <div className="mt-2 flex justify-center gap-5 text-sm font-semibold text-[#ffcf76]">
                      <button className="min-h-11" onClick={() => changeMode('login')} disabled={!isAdult || isLoading}>Sign in</button>
                      <button className="min-h-11" onClick={() => changeMode('register')} disabled={!isAdult || isLoading}>Create account</button>
                    </div>
                    {error && <p role="alert" className="mt-4 rounded-xl border border-[#B74035]/30 bg-[#2A1714] px-3 py-2 text-sm text-[#F2B1A9]">{error}</p>}
                  </div>
                </motion.div>
              ) : (
                <motion.div key={mode} initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }}>
                  <button type="button" onClick={() => changeMode('welcome')} className="inline-flex min-h-11 items-center gap-2 rounded-full px-2 text-sm font-semibold text-[#A9B9B0] hover:text-[#F6ECD8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8B04A]">
                    <ArrowLeft className="h-4 w-4" /> Back
                  </button>
                  <h1 className="mt-6 font-display text-4xl font-black tracking-[-0.03em] text-[#FFF9ED]">{mode === 'login' ? 'Return to your table.' : 'Create your account.'}</h1>
                  <p className="mt-2 text-sm leading-6 text-[#aec4ba]">{mode === 'login' ? 'Use your email or username.' : 'Keep your profile and progress across devices.'}</p>

                  <form onSubmit={mode === 'login' ? handleLogin : handleRegister} className="mt-7 space-y-4">
                    {mode === 'register' && (
                      <InputField label="Username" icon={<User className="h-5 w-5" />} value={username} onChange={setUsername} autoComplete="username" />
                    )}
                    <InputField label={mode === 'login' ? 'Email or username' : 'Email'} icon={<Mail className="h-5 w-5" />} value={email} onChange={setEmail} type={mode === 'login' ? 'text' : 'email'} autoComplete={mode === 'login' ? 'username' : 'email'} />
                    <InputField
                      label={mode === 'register' ? 'Password (12+ characters)' : 'Password'}
                      icon={<Lock className="h-5 w-5" />}
                      value={password}
                      onChange={setPassword}
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      trailing={
                        <button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="grid h-9 w-9 place-items-center rounded-full text-[#aec4ba] hover:bg-white/5 hover:text-[#F6ECD8]">
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      }
                    />
                    {error && <p role="alert" className="rounded-xl border border-[#B74035]/30 bg-[#2A1714] px-3 py-2 text-sm text-[#F2B1A9]">{error}</p>}
                    <button
                      type="submit"
                      disabled={isLoading || !email || !password || (mode === 'register' && (username.length < 3 || password.length < 12))}
                      className="min-h-[52px] w-full rounded-2xl bg-[#E8B04A] px-5 py-3.5 font-bold text-[#171006] transition-colors hover:bg-[#F0C268] disabled:cursor-not-allowed disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF9ED]"
                    >
                      {isLoading ? (mode === 'login' ? 'Signing in…' : 'Creating account…') : (mode === 'login' ? 'Sign in' : 'Create account')}
                    </button>
                  </form>

                  <button type="button" onClick={() => changeMode(mode === 'login' ? 'register' : 'login')} className="mt-5 w-full text-sm font-semibold text-[#E8B04A]">
                    {mode === 'login' ? 'Need an account? Create one' : 'Already have an account? Sign in'}
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </section>
        </div>
          <footer className="mx-auto w-full max-w-md border-t border-white/10 pt-4 text-center text-xs leading-5 text-[#95A89E]">
            By continuing, you agree to our <a href="/legal.html#terms" target="_blank" rel="noreferrer" className="underline text-[#C9D6CF] hover:text-[#FFF9ED]">Terms</a> and <a href="/legal.html#privacy" target="_blank" rel="noreferrer" className="underline text-[#C9D6CF] hover:text-[#FFF9ED]">Privacy Notice</a>.
          </footer>
      </div>
    </main>
  );
}

function InputField({ label, icon, value, onChange, type = 'text', autoComplete, trailing }: {
  label: string;
  icon: ReactNode;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  autoComplete?: string;
  trailing?: ReactNode;
}) {
  return (
    <label className="block text-sm font-semibold text-[#C7D3CC]">
      {label}
      <span className="relative mt-2 block">
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#66736D]">{icon}</span>
        <input
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={autoComplete}
          className="min-h-[52px] w-full rounded-2xl border border-white/10 bg-[#0E1B17] py-3.5 pl-12 pr-12 text-base font-normal text-[#F6ECD8] outline-none transition-colors placeholder:text-[#58645E] focus:border-[#E8B04A]/60 focus:ring-2 focus:ring-[#E8B04A]/20"
        />
        {trailing && <span className="absolute right-2 top-1/2 -translate-y-1/2">{trailing}</span>}
      </span>
    </label>
  );
}
