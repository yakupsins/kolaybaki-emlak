import React, { useState } from 'react';
import { ArrowLeft, Building2, Eye, EyeOff, Lock, Mail, Phone, User, UserPlus, X } from 'lucide-react';
import { HERO_AUTH_IMAGE } from '../data/seedData';
import { Advisor } from '../types';

interface AuthScreenProps {
  advisors: Advisor[];
  onLogin: (advisor: Advisor) => void;
  onRegister: (newAdvisor: {
    name: string;
    phone: string;
    email: string;
    password: string;
  }) => Promise<Advisor | null> | Advisor | null;
  onGoogleLogin: (payload: {
    name: string;
    email: string;
    phone?: string;
  }) => Promise<Advisor | null> | Advisor | null;
  onBackToVitrin: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  advisors,
  onLogin,
  onRegister,
  onGoogleLogin,
  onBackToVitrin,
}) => {
  const isFirstAccount = advisors.length === 0;
  const [tab, setTab] = useState<'login' | 'register'>(isFirstAccount ? 'register' : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Register fields (Ad Soyad, Telefon, E-posta, Şifre)
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');

  // Google Sign-In modal state
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [googleName, setGoogleName] = useState('');
  const [googleEmail, setGoogleEmail] = useState('');
  const [googlePhone, setGooglePhone] = useState('');

  const handleEmailLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const normalized = email.trim().toLowerCase();
    const found = advisors.find(
      (a) => a.email.trim().toLowerCase() === normalized && a.password === password
    );
    if (!found) {
      setError(
        advisors.length === 0
          ? 'Sistemde henüz kayıtlı danışman bulunmuyor. İlk kurucu Broker hesabını oluşturmak için "Kayıt Ol" sekmesini kullanın.'
          : 'E-posta veya şifre hatalı.'
      );
      return;
    }
    if (!found.isActive) {
      setError('Hesabınız Broker tarafından pasif duruma alınmıştır. Lütfen ofis yönetimiyle görüşün.');
      return;
    }
    onLogin(found);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!regName.trim() || !regPhone.trim() || !regEmail.trim() || regPassword.length < 4) {
      setError('Lütfen Ad Soyad, Telefon, E-posta ve en az 4 karakterli şifre girin.');
      return;
    }
    const exists = advisors.some(
      (a) => a.email.trim().toLowerCase() === regEmail.trim().toLowerCase()
    );
    if (exists) {
      setError('Bu e-posta adresi ile kayıtlı bir kullanıcı zaten mevcut.');
      return;
    }
    setSubmitting(true);
    try {
      const created = await onRegister({
        name: regName.trim(),
        phone: regPhone.trim(),
        email: regEmail.trim().toLowerCase(),
        password: regPassword,
      });
      if (!created) {
        setError('Hesap Supabase profiles tablosuna kaydedilemedi. Lütfen hata uyarısını kontrol edin.');
        return;
      }
      onLogin(created);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!googleEmail.trim()) return;
    setSubmitting(true);
    try {
      const adv = await onGoogleLogin({
        name: googleName.trim() || googleEmail.split('@')[0],
        email: googleEmail.trim().toLowerCase(),
        phone: googlePhone.trim(),
      });
      setShowGoogleModal(false);
      if (!adv) {
        setError('Hesap oluşturulamadı veya Broker tarafından pasif duruma alınmıştır.');
        return;
      }
      onLogin(adv);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col lg:flex-row">
      {/* Left Brand Panel */}
      <div className="relative lg:w-[44%] bg-[#0F172A] text-white flex flex-col justify-between p-8 lg:p-12 overflow-hidden">
        <img
          src={HERO_AUTH_IMAGE}
          alt="Kolaybakı Altın Emlak"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-30"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A] via-[#0F172A]/85 to-[#0F172A]/65" />

        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#C5A028]/15 border border-[#C5A028]/50 flex items-center justify-center">
              <Building2 className="w-5 h-5 text-[#C5A028]" />
            </div>
            <div>
              <p className="font-display text-lg font-bold text-white">Kolaybakı Altın Emlak</p>
              <p className="text-xs text-[#C5A028]">Danışman & Ofis Yönetim Paneli</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onBackToVitrin}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/5 hover:bg-white/15 px-3 py-1.5 text-xs font-medium text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Vitrine Dön
          </button>
        </div>

        <div className="relative z-10 my-10 lg:my-0 max-w-md">
          <h1 className="font-display text-3xl lg:text-4xl font-semibold leading-tight text-balance">
            Ekip çalışma alanı ve portföy yönetimi.
          </h1>
          <p className="mt-4 text-sm text-slate-300 leading-relaxed">
            İlk oluşturulan kurucu hesap otomatik olarak <strong>Broker</strong> yetkisiyle tanımlanır. Sonraki ekip üyeleri <strong>Danışman</strong> olarak kaydolur; Broker tüm rolleri ve uzmanlık etiketlerini Ayarlar ekranından yönetebilir.
          </p>
        </div>

        <div className="relative z-10 text-xs text-slate-400">
          Kolaybakı Altın Emlak · Güvenli Ofis Girişi
        </div>
      </div>

      {/* Right Auth Card */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-14">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-xl font-bold text-[#0F172A]">Ofis Girişi</h2>
            <button
              type="button"
              onClick={onBackToVitrin}
              className="lg:hidden inline-flex items-center gap-1 text-xs font-semibold text-[#0F172A]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Vitrine Dön
            </button>
          </div>

          {/* Google Sign-In Button at the VERY TOP */}
          <button
            type="button"
            onClick={() => setShowGoogleModal(true)}
            className="w-full flex items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 py-3 text-sm font-semibold text-[#0F172A] transition-colors"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.8-5.4 3.8-3.3 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"
              />
            </svg>
            Google ile Giriş Yap
          </button>

          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white px-3 text-slate-400">veya e-posta ile devam et</span>
            </div>
          </div>

          {/* Tabs */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl mb-5">
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setError('');
              }}
              className={`py-2.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                tab === 'login'
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              E-posta / Şifre
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('register');
                setError('');
              }}
              className={`py-2.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                tab === 'register'
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              Kayıt Ol
            </button>
          </div>

          {isFirstAccount && (
            <div className="mb-4 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-900">
              Henüz kurucu hesap oluşturulmadı. Kayıt olan ilk kullanıcı otomatik olarak <strong>Broker</strong> yetkisi alacaktır.
            </div>
          )}

          {error && (
            <div className="mb-4 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700 font-medium">
              {error}
            </div>
          )}

          {tab === 'login' ? (
            <form onSubmit={handleEmailLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  E-posta Adresi
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="adiniz@kolaybakialtinemlak.com"
                    className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Şifre</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-10 py-2.5 text-sm text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    aria-label="Şifreyi göster"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white py-3 text-sm font-semibold transition-colors"
              >
                Giriş Yap
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Ad Soyad</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Adınız Soyadınız"
                    className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-[#0F172A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Telefon</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    required
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="05XX XXX XX XX"
                    className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-[#0F172A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">E-posta</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="adiniz@ornek.com"
                    className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-[#0F172A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Şifre</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={4}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="En az 4 karakter"
                    className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-[#0F172A]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white py-3 text-sm font-semibold transition-colors disabled:opacity-60"
              >
                <UserPlus className="w-4 h-4 text-[#C5A028]" />
                {submitting
                  ? 'Kaydediliyor...'
                  : isFirstAccount
                  ? 'Kurucu Broker Hesabı Oluştur'
                  : 'Danışman Kaydını Tamamla'}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Google Sign-In Modal */}
      {showGoogleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.8-5.4 3.8-3.3 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"
                  />
                </svg>
                <h3 className="text-base font-semibold text-[#0F172A]">Google ile Giriş Yap</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGoogleModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {advisors.filter((a) => a.authProvider === 'google').length > 0 && (
              <div className="space-y-2 mb-4">
                <p className="text-xs font-semibold text-slate-500">Kayıtlı Google Hesapları</p>
                {advisors
                  .filter((a) => a.authProvider === 'google')
                  .map((adv) => (
                    <button
                      key={adv.id}
                      type="button"
                      onClick={() => {
                        setShowGoogleModal(false);
                        if (!adv.isActive) {
                          setError('Hesabınız Broker tarafından pasif duruma alınmıştır.');
                          return;
                        }
                        onLogin(adv);
                      }}
                      className="w-full flex items-center justify-between rounded-xl border border-slate-200 hover:border-[#0F172A] px-3.5 py-2.5 text-left transition-colors"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#0F172A]">{adv.name}</p>
                        <p className="text-xs text-slate-500">
                          {adv.email} · {adv.role}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-[#C5A028]">Giriş</span>
                    </button>
                  ))}
              </div>
            )}

            <form onSubmit={handleGoogleSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Ad Soyad</label>
                <input
                  type="text"
                  required
                  value={googleName}
                  onChange={(e) => setGoogleName(e.target.value)}
                  placeholder="Adınız Soyadınız"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:outline-none focus:border-[#0F172A]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Google E-posta
                </label>
                <input
                  type="email"
                  required
                  value={googleEmail}
                  onChange={(e) => setGoogleEmail(e.target.value)}
                  placeholder="adiniz@gmail.com"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:outline-none focus:border-[#0F172A]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Telefon (İletişim için)
                </label>
                <input
                  type="tel"
                  value={googlePhone}
                  onChange={(e) => setGooglePhone(e.target.value)}
                  placeholder="05XX XXX XX XX"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:outline-none focus:border-[#0F172A]"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-[#0F172A] text-white py-2.5 text-sm font-semibold hover:bg-slate-800 transition-colors"
              >
                {isFirstAccount
                  ? 'Google ile Kurucu Broker Girişi'
                  : 'Google Hesabı ile Devam Et'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
