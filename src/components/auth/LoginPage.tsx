import React, { useState, useEffect } from 'react';
import {
  LogIn,
  User,
  Mail,
  Shield,
  KeyRound,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Info,
  Layers,
  ChevronRight,
  Eye,
  EyeOff,
  UserPlus,
  Loader2,
} from 'lucide-react';
import { supabase } from '../../supabaseClient';
import { useSettings } from '../../context/SettingsContext';
import { SystemUser } from '../../types';
import { SafeImage } from '../common/SafeImage';

interface LoginPageProps {
  onLoginSuccess?: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess }) => {
  const { users, addUser, login, loginWithSupabaseSession, autoLoginUser, storeSettings } = useSettings();

  // Mode: signin or signup
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');

  // Sign In Form States
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Sign Up Form States
  const [signUpName, setSignUpName] = useState('');
  const [signUpEmail, setSignUpEmail] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');
  const [showSignUpPassword, setShowSignUpPassword] = useState(false);

  // Status & Feedback States
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [loadingUser, setLoadingUser] = useState<string | null>(null);

  // Parse URL query params if user was directed with email or mode
  useEffect(() => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const emailParam = urlParams.get('email');
      const modeParam = urlParams.get('mode');
      if (emailParam) {
        setIdentifier(emailParam);
      }
      if (modeParam === 'signup') {
        setAuthMode('signup');
      }
    } catch {}
  }, []);

  // Active users list for dummy role testing (Exclude newly registered 'User Biasa' from home login page)
  const activeStaffUsers = users.filter(
    (u) => u.status === 'Aktif' && u.role !== 'User Biasa' && !u.role.toLowerCase().includes('biasa')
  );

  // 1) Handle Sign Up
  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const cleanName = signUpName.trim();
    const cleanEmail = signUpEmail.trim();
    const cleanPassword = signUpPassword;

    if (!cleanName) {
      setErrorMessage('Silakan masukkan nama lengkap Anda.');
      return;
    }
    if (!cleanEmail) {
      setErrorMessage('Silakan masukkan alamat email yang valid.');
      return;
    }
    if (!cleanPassword || cleanPassword.length < 6) {
      setErrorMessage('Password minimal harus 6 karakter.');
      return;
    }

    setIsSubmitting(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password: cleanPassword,
        options: {
          data: {
            name: cleanName,
            full_name: cleanName,
            role: 'User Biasa',
          },
        },
      });

      if (error) {
        const errorMsg = (error.message || '').toLowerCase();
        const isRateLimit = errorMsg.includes('rate limit') || error.status === 429;

        if (isRateLimit) {
          setErrorMessage(
            'Gagal mendaftar ke Supabase: Kuota email konfirmasi per jam dari server Supabase sedang penuh (email rate limit exceeded). Akun belum dapat dibuat di data user Supabase. Solusi: Di dashboard Supabase Anda, buka menu Authentication > Providers > Email, matikan opsi "Confirm email", lalu klik Save agar pendaftaran langsung aktif tanpa batas email.'
          );
        } else if (errorMsg.includes('already registered') || errorMsg.includes('already exists')) {
          setErrorMessage('Email ini sudah terdaftar di Supabase. Silakan masuk di tab Sign In.');
        } else {
          setErrorMessage(error.message || 'Pendaftaran akun gagal. Silakan coba lagi.');
        }
        setIsSubmitting(false);
        return;
      }

      // If Supabase successfully created the user in auth.users
      if (data?.user) {
        // Add to local system users as 'User Biasa' so Super Admin can view & manage in Settings
        addUser({
          name: cleanName,
          email: cleanEmail,
          username: cleanEmail.split('@')[0],
          phone: '-',
          role: 'User Biasa',
          password: cleanPassword,
          status: 'Aktif',
        });

        // Do NOT auto-login as explicitly required
        try {
          await supabase.auth.signOut();
        } catch {}

        // Keep / pre-fill the email they just used for signup in the Sign In form
        setIdentifier(cleanEmail);
        setPassword('');
        setSignUpPassword('');

        // Redirect the user to the Sign In page
        setAuthMode('signin');

        // Show clear success message
        if (data.session) {
          setSuccessMessage(
            `Akun "${cleanName}" (${cleanEmail}) berhasil terdaftar di database Supabase! Silakan masuk menggunakan password Anda.`
          );
        } else {
          setSuccessMessage(
            `Akun "${cleanName}" (${cleanEmail}) berhasil terdaftar di data User Supabase! Harap periksa email untuk verifikasi (atau langsung login jika verifikasi email dinonaktifkan di Supabase).`
          );
        }
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Terjadi kesalahan sistem saat mendaftar.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // 2) Handle Sign In
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanIdentifier = identifier.trim();
    if (!cleanIdentifier) {
      setErrorMessage('Silakan masukkan email atau username Anda.');
      return;
    }
    if (!password) {
      setErrorMessage('Silakan masukkan password akun Anda.');
      return;
    }

    setIsSubmitting(true);

    // Check if entered credential matches existing dummy roles first
    const lowerTerm = cleanIdentifier.toLowerCase();
    const matchedDummy = users.find((u) => {
      const matchEmail = (u.email || '').toLowerCase() === lowerTerm;
      const matchUsername = (u.username || '').toLowerCase() === lowerTerm;
      const matchName = (u.name || '').toLowerCase() === lowerTerm;
      return matchEmail || matchUsername || matchName;
    });

    if (matchedDummy) {
      // Validate password for dummy role if configured
      if (matchedDummy.password && password !== matchedDummy.password && password !== 'batik123') {
        setErrorMessage(`Password salah untuk akun ${matchedDummy.name}. Password akun ini: ${matchedDummy.password}`);
        setIsSubmitting(false);
        return;
      }

      const res = login({ identifier: cleanIdentifier, password });
      setIsSubmitting(false);
      if (res.success) {
        if (onLoginSuccess) onLoginSuccess();
      } else {
        setErrorMessage(res.message || 'Gagal masuk akun dummy.');
      }
      return;
    }

    // Authenticate via Supabase Auth
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanIdentifier,
        password: password,
      });

      if (error) {
        setErrorMessage(error.message || 'Gagal masuk. Periksa kembali email dan password Anda.');
        setIsSubmitting(false);
        return;
      }

      // If data.session is null, don't redirect to the dashboard
      // Only redirect when a real session exists after login
      if (!data || !data.session) {
        setErrorMessage('Sesi belum aktif. Harap cek kotak masuk email Anda dan lakukan verifikasi terlebih dahulu.');
        setIsSubmitting(false);
        return;
      }

      // Valid session found! Synchronize user state and redirect to dashboard
      loginWithSupabaseSession(data.session, data.user);
      setIsSubmitting(false);
      if (onLoginSuccess) onLoginSuccess();
    } catch (err: any) {
      setErrorMessage(err.message || 'Terjadi kesalahan saat menghubungi server Supabase.');
      setIsSubmitting(false);
    }
  };

  // Auto-login helper for quick dummy testing
  const handleQuickAutoLogin = (user: SystemUser) => {
    setLoadingUser(user.id);
    setErrorMessage(null);
    setTimeout(() => {
      autoLoginUser(user);
      setLoadingUser(null);
      if (onLoginSuccess) onLoginSuccess();
    }, 350);
  };

  // Helper badge color per role
  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'Admin Utama':
        return {
          bg: 'bg-rose-50 text-rose-700 border-rose-200',
          dot: 'bg-rose-500',
          desc: 'Akses penuh seluruh modul, HPP, & user',
        };
      case 'Sales Executive':
        return {
          bg: 'bg-blue-50 text-blue-700 border-blue-200',
          dot: 'bg-blue-500',
          desc: 'Katalog produk, invoice, & order customer',
        };
      case 'Gudang & Logistik':
        return {
          bg: 'bg-amber-50 text-amber-700 border-amber-200',
          dot: 'bg-amber-500',
          desc: 'Inbound barang datang, verifikasi, & ekspedisi',
        };
      case 'Finance':
        return {
          bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          dot: 'bg-emerald-500',
          desc: 'Mutasi rekening, laporan analitik & pembayaran',
        };
      case 'Content Creator':
        return {
          bg: 'bg-purple-50 text-purple-700 border-purple-200',
          dot: 'bg-purple-500',
          desc: 'Upload foto produk (tanpa HPP & tanpa hapus)',
        };
      default:
        return {
          bg: 'bg-slate-50 text-slate-700 border-slate-200',
          dot: 'bg-slate-500',
          desc: 'Hak akses staf operasional',
        };
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8 relative overflow-hidden selection:bg-blue-500 selection:text-white">
      {/* Subtle Batik Grid Background Glow */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(37,99,235,0.25),rgba(255,255,255,0))]" />
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 max-w-2xl w-full mx-auto space-y-7">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 shadow-xl shadow-blue-500/25 text-white mb-2 ring-4 ring-blue-500/20">
            {/* Batik Diamond Motif Logo */}
            <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2L2 12l10 10 10-10L12 2zm0 4.5l5.5 5.5-5.5 5.5-5.5-5.5L12 6.5z" />
              <circle cx="12" cy="12" r="2.2" fill="#0B132B" />
            </svg>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            {storeSettings.store_name || 'Grosir Batik Abdurrahman'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 font-medium max-w-md mx-auto">
            {storeSettings.tagline || 'Sistem Terpadu Manajemen Master Produk, Order & Distribusi Batik'}
          </p>
        </div>

        {/* Main Auth Card */}
        <div className="bg-slate-900/90 backdrop-blur-xl border border-slate-800 rounded-2xl shadow-2xl p-6 sm:p-8 space-y-6">
          {/* Card Header with Tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                {authMode === 'signin' ? (
                  <>
                    <LogIn className="w-5 h-5 text-blue-500" />
                    <span>Masuk ke Akun Anda (Sign In)</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-5 h-5 text-blue-500" />
                    <span>Daftar Akun Baru (Sign Up)</span>
                  </>
                )}
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                {authMode === 'signin'
                  ? 'Gunakan email Supabase atau akun peran (Role) yang tersedia di bawah.'
                  : 'Daftarkan email dan kata sandi baru ke Supabase Auth.'}
              </p>
            </div>

            {/* Navigation Tabs between Sign In and Sign Up */}
            <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 shrink-0 self-start sm:self-auto">
              <button
                type="button"
                id="btn-tab-signin"
                onClick={() => {
                  setAuthMode('signin');
                  setErrorMessage(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  authMode === 'signin'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                id="btn-tab-signup"
                onClick={() => {
                  setAuthMode('signup');
                  setErrorMessage(null);
                  setSuccessMessage(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  authMode === 'signup'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Sign Up
              </button>
            </div>
          </div>

          {/* Success Message on Sign In screen after signup */}
          {authMode === 'signin' && successMessage && (
            <div
              id="signin-success-banner"
              className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-start gap-2.5 animate-scale-in"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium leading-relaxed">{successMessage}</div>
            </div>
          )}

          {/* SIGN IN FORM */}
          {authMode === 'signin' && (
            <form onSubmit={handleSignIn} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Email atau Username
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    id="input-login-identifier"
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="Contoh: budi_admin atau email@domain.com"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-700/80 rounded-xl text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    autoComplete="username"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-slate-300">
                    Password
                  </label>
                  <span className="text-[11px] text-slate-500">
                    (Akun demo: gunakan password peran)
                  </span>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <KeyRound className="w-4 h-4" />
                  </div>
                  <input
                    id="input-login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password akun"
                    className="w-full pl-10 pr-10 py-2.5 bg-slate-950 border border-slate-700/80 rounded-xl text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all font-mono"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-500 hover:text-slate-300 cursor-pointer"
                    title={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Error Message under form */}
              {errorMessage && (
                <div
                  id="signin-error-message"
                  className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2.5 animate-scale-in"
                >
                  <Info className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <div className="flex-1 leading-relaxed">{errorMessage}</div>
                </div>
              )}

              <button
                id="btn-submit-login"
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md shadow-blue-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99] disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Memverifikasi...</span>
                  </>
                ) : (
                  <>
                    <span>Masuk ke Sistem</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* SIGN UP FORM */}
          {authMode === 'signup' && (
            <form onSubmit={handleSignUp} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Nama Lengkap
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    id="input-signup-name"
                    type="text"
                    required
                    value={signUpName}
                    onChange={(e) => setSignUpName(e.target.value)}
                    placeholder="Contoh: Ahmad Fauzi"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-700/80 rounded-xl text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Alamat Email (Supabase Auth)
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    id="input-signup-email"
                    type="email"
                    required
                    value={signUpEmail}
                    onChange={(e) => setSignUpEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-700/80 rounded-xl text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    autoComplete="email"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Password Baru
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <KeyRound className="w-4 h-4" />
                  </div>
                  <input
                    id="input-signup-password"
                    type={showSignUpPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={signUpPassword}
                    onChange={(e) => setSignUpPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full pl-10 pr-10 py-2.5 bg-slate-950 border border-slate-700/80 rounded-xl text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all font-mono"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSignUpPassword(!showSignUpPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-500 hover:text-slate-300 cursor-pointer"
                    title={showSignUpPassword ? 'Sembunyikan password' : 'Lihat password'}
                  >
                    {showSignUpPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Setelah registrasi berhasil, akun akan dibuat tanpa auto-login untuk verifikasi email.
                </p>
              </div>

              {/* Error Message under form */}
              {errorMessage && (
                <div
                  id="signup-error-message"
                  className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2.5 animate-scale-in"
                >
                  <Info className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <div className="flex-1 leading-relaxed">{errorMessage}</div>
                </div>
              )}

              <button
                id="btn-submit-signup"
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md shadow-emerald-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99] disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Mendaftarkan Akun...</span>
                  </>
                ) : (
                  <>
                    <span>Buat Akun Supabase</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-[11px] text-slate-400 leading-relaxed">
                <span className="text-amber-400 font-semibold">Info Supabase:</span> Jika muncul pesan <em>"email rate limit exceeded"</em>, kuota 3 email/jam Supabase sedang penuh. Anda dapat menonaktifkan <strong>"Confirm email"</strong> di dashboard Supabase (<em>Authentication &gt; Providers &gt; Email</em>) untuk pendaftaran langsung tanpa batas email.
              </div>
            </form>
          )}

          {/* Quick Auto Login Section / Dummy Credentials */}
          <div className="pt-4 border-t border-slate-800/90 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>Data Login Dummy & Hak Akses Role</span>
                </p>
                <p className="text-[11px] text-slate-400">
                  Klik kartu profil untuk auto-login instan, atau gunakan username & password berikut:
                </p>
              </div>
              <span className="text-[10px] font-semibold text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-full border border-blue-500/20">
                {activeStaffUsers.length} Akun Staff Demo
              </span>
            </div>

            {/* List User Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[330px] overflow-y-auto pr-1 custom-scrollbar">
              {activeStaffUsers.map((user) => {
                const roleBadge = getRoleBadge(user.role);
                const isLogging = loadingUser === user.id;

                return (
                  <button
                    key={user.id}
                    id={`btn-autologin-${user.id}`}
                    type="button"
                    onClick={() => handleQuickAutoLogin(user)}
                    disabled={isLogging}
                    className="p-3 bg-slate-950/70 hover:bg-slate-800/80 border border-slate-800 hover:border-blue-500/50 rounded-xl transition-all text-left flex items-start gap-3 group relative cursor-pointer active:scale-[0.98]"
                  >
                    {/* User Avatar */}
                    <div className="relative shrink-0 mt-0.5">
                      <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-800 border border-slate-700 group-hover:border-blue-500/50 transition-colors">
                        {user.avatar ? (
                          <SafeImage
                            src={user.avatar}
                            alt={user.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-blue-400 font-bold text-sm">
                            {user.name.charAt(0)}
                          </div>
                        )}
                      </div>
                      <span className="absolute -bottom-1 -right-1 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-slate-900" />
                    </div>

                    {/* User Info */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <h3 className="text-xs font-bold text-white group-hover:text-blue-400 truncate transition-colors">
                          {user.name}
                        </h3>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-blue-400 shrink-0 transition-colors" />
                      </div>

                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="text-[10px] font-mono text-slate-400 truncate">
                          @{user.username || user.email.split('@')[0]}
                        </span>
                      </div>

                      <div className="mt-1.5 flex items-center gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border ${roleBadge.bg}`}
                        >
                          <span className={`w-1 h-1 rounded-full ${roleBadge.dot}`} />
                          <span className="truncate max-w-[120px]">{user.role}</span>
                        </span>
                      </div>

                      {/* Explicit Dummy Password for manual testing */}
                      <div className="mt-1 flex items-center gap-1 text-[10px] text-slate-400 font-mono">
                        <KeyRound className="w-2.5 h-2.5 text-amber-400/80 shrink-0" />
                        <span>Pass: <strong className="text-amber-300 font-semibold">{user.password || 'batik123'}</strong></span>
                      </div>

                      <p className="text-[10px] text-slate-500 mt-1 truncate">
                        {roleBadge.desc}
                      </p>
                    </div>

                    {isLogging && (
                      <div className="absolute inset-0 bg-blue-600/20 backdrop-blur-2xs rounded-xl flex items-center justify-center text-xs font-bold text-white">
                        Masuk...
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Info */}
        <div className="text-center text-xs text-slate-500 flex items-center justify-center gap-2">
          <span>&copy; {new Date().getFullYear()} Nusantara Batik Solo</span>
          <span>•</span>
          <span>Versi Sistem v2.4.0</span>
        </div>
      </div>
    </div>
  );
};
