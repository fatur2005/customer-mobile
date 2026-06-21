import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Lock, Mail, User, Phone, ArrowLeft, MessageSquare, CheckCircle2, RotateCcw, Loader2, Eye, EyeOff } from "lucide-react";
import { useApp } from "../context/AppContext";

const API_BASE = "https://sewamobilyuk-api.exponic.site";

export function Signup() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useApp();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    address: "",
  });
  const [passwordError, setPasswordError] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // OTP Verification states
  const [isOtpStep, setIsOtpStep] = useState(false);
  const [otpInputs, setOtpInputs] = useState(["", "", "", "", "", ""]);
  const [countdown, setCountdown] = useState(0);
  const [otpError, setOtpError] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationSuccess, setVerificationSuccess] = useState(false);
  const [isResending, setIsResending] = useState(false);

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const playNotificationSound = () => {
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.setValueAtTime(1046.5, ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } catch (e) {
      console.warn("Audio Context not supported", e);
    }
  };

  const playSuccessSound = () => {
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const playTone = (freq: number, start: number, duration: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
        gain.gain.setValueAtTime(0.08, ctx.currentTime + start);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + start);
        osc.stop(ctx.currentTime + start + duration);
      };
      playTone(523.25, 0, 0.15);
      playTone(659.25, 0.1, 0.15);
      playTone(783.99, 0.2, 0.15);
      playTone(1046.5, 0.3, 0.3);
    } catch (e) {
      console.warn("Audio Context not supported", e);
    }
  };

  // Countdown timer for OTP resend
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  // Auto-verify when all 6 digits are entered
  useEffect(() => {
    const fullCode = otpInputs.join("");
    if (fullCode.length === 6 && isOtpStep && !isVerifying && !verificationSuccess) {
      handleVerifyOtp(fullCode);
    }
  }, [otpInputs]);

  const validatePhone = (phone: string) => {
    if (!phone) return "";
    const digitsOnly = phone.replace(/\D/g, '');
    if (digitsOnly.length < 10) return "Nomor HP minimal 10 angka";
    return "";
  };

  const validatePassword = (pass: string) => {
    if (!pass) return "";
    if (pass.length < 8) return "Password minimal 8 karakter";
    return "";
  };

  const returnTo = (location.state as any)?.returnTo || "/home";

  // STEP 1: Submit signup form → call /api/register
  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError("");

    if (formData.password !== formData.confirmPassword) {
      setPasswordError("Konfirmasi password tidak cocok");
      return;
    }

    const phError = validatePhone(formData.phone);
    if (phError) {
      setPhoneError(phError);
      return;
    }

    const passError = validatePassword(formData.password);
    if (passError) {
      setPasswordError(passError);
      return;
    }

    setIsSubmitting(true);

    try {
      // Build clean username from email prefix
      const username = formData.email.split('@')[0]
        .replace(/[^a-zA-Z0-9_]/g, '')
        .toLowerCase();

      const response = await fetch(`${API_BASE}/api/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email.trim().toLowerCase(),
          username: username,
          password: formData.password,
          password_confirmation: formData.password,
          number_phone: formData.phone,
          address: formData.address,
        }),
      });

      const resData = await response.json();

      if (response.ok && (resData.status === 'success' || resData.status === 'succes')) {
        // Registration OK — backend sends OTP email automatically
        setIsOtpStep(true);
        setOtpInputs(["", "", "", "", "", ""]);
        setOtpError("");
        setVerificationSuccess(false);
        setCountdown(60);
      } else {
        setSubmitError(resData.message || "Pendaftaran gagal. Email atau username sudah terdaftar.");
      }
    } catch (err: any) {
      console.error("Register API error:", err);
      setSubmitError("Tidak dapat terhubung ke server. Periksa koneksi internet Anda.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // STEP 2: Verify OTP → call /api/verify-otp-account
  const handleVerifyOtp = async (codeOverride?: string) => {
    const code = codeOverride || otpInputs.join("");
    if (code.length !== 6) return;

    setIsVerifying(true);
    setOtpError("");

    try {
      const response = await fetch(`${API_BASE}/api/verify-otp-account`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        body: JSON.stringify({
          email: formData.email.trim().toLowerCase(),
          otp: code,
        }),
      });

      const resData = await response.json();

      if (response.ok && (resData.status === "success" || resData.status === "succes")) {
        // OTP verified — auto login
        setVerificationSuccess(true);
        playSuccessSound();

        setTimeout(async () => {
          try {
            const loggedIn = await login(formData.email.trim().toLowerCase(), formData.password);
            if (loggedIn) {
              setTimeout(() => {
                navigate(returnTo);
              }, 1500);
            } else {
              // Login failed after verify, redirect to login page
              navigate("/login");
            }
          } catch {
            navigate("/login");
          }
        }, 1500);
      } else {
        setOtpError(resData.message || "Kode OTP salah. Silakan coba lagi.");
        setOtpInputs(["", "", "", "", "", ""]);
        inputRefs.current[0]?.focus();
      }
    } catch (err: any) {
      console.error("Verify OTP error:", err);
      setOtpError("Tidak dapat terhubung ke server. Coba lagi.");
      setOtpInputs(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();
    } finally {
      setIsVerifying(false);
    }
  };

  const handleSkipOtp = async () => {
    setIsVerifying(true);
    setOtpError("");
    try {
      const loggedIn = await login(formData.email.trim().toLowerCase(), formData.password);
      if (loggedIn) {
        setVerificationSuccess(true);
        playSuccessSound();
        setTimeout(() => {
          navigate(returnTo);
        }, 1500);
      } else {
        setOtpError("Akun berhasil dibuat, namun gagal masuk otomatis. Silakan masuk secara manual.");
        setTimeout(() => {
          navigate("/login");
        }, 2000);
      }
    } catch (err) {
      console.error("Skip OTP login error:", err);
      navigate("/login");
    } finally {
      setIsVerifying(false);
    }
  };

  // Resend OTP by calling register again (backend resends OTP email)
  const handleResendOtp = async () => {
    if (countdown > 0 || isResending) return;
    setIsResending(true);
    setOtpError("");
    setOtpInputs(["", "", "", "", "", ""]);

    try {
      const username = formData.email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '').toLowerCase();
      await fetch(`${API_BASE}/api/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email.trim().toLowerCase(),
          username: username,
          password: formData.password,
        }),
      });
      setCountdown(60);
      playNotificationSound();
    } catch (err) {
      console.error("Resend OTP error:", err);
    } finally {
      setIsResending(false);
    }
  };

  const handleOtpChange = (element: HTMLInputElement, index: number) => {
    const val = element.value.replace(/\D/g, "");
    if (!val) return;

    const newOtpInputs = [...otpInputs];
    newOtpInputs[index] = val.substring(val.length - 1);
    setOtpInputs(newOtpInputs);
    setOtpError("");

    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === "Backspace") {
      const newOtpInputs = [...otpInputs];
      if (otpInputs[index] === "") {
        if (index > 0) {
          newOtpInputs[index - 1] = "";
          setOtpInputs(newOtpInputs);
          inputRefs.current[index - 1]?.focus();
        }
      } else {
        newOtpInputs[index] = "";
        setOtpInputs(newOtpInputs);
      }
      setOtpError("");
      e.preventDefault();
    }
  };

  return (
    <div className="min-h-screen bg-muted flex flex-col animate-fade-in relative overflow-y-auto overflow-x-hidden">
      <style>{`
        @keyframes pageFadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUpFade { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes shake { 0%, 100% { transform: translateX(0); } 20%, 60% { transform: translateX(-6px); } 40%, 80% { transform: translateX(6px); } }
        @keyframes floatSubtle { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-3px); } }
        .animate-fade-in { animation: pageFadeIn 0.4s ease-out forwards; }
        .animate-slide-up-1 { opacity: 0; animation: slideUpFade 0.5s cubic-bezier(0.16, 1, 0.3, 1) 0.1s forwards; }
        .animate-shake { animation: shake 0.3s ease-in-out; }
        .animate-float-subtle { animation: floatSubtle 4s ease-in-out infinite; }
      `}</style>

      {/* OTP Verification Overlay */}
      {isOtpStep && (
        <div className="fixed inset-0 z-50 flex flex-col items-center overflow-y-auto p-4 bg-black/60 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 overflow-hidden animate-slide-up-1 my-auto">

            {/* Header */}
            <div className="bg-gradient-to-br from-indigo-600 to-primary px-6 py-7 text-white text-center relative">
              {!verificationSuccess && (
                <button
                  onClick={() => setIsOtpStep(false)}
                  className="absolute top-4 left-4 p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-xl transition-all"
                >
                  <ArrowLeft size={20} />
                </button>
              )}

              <div className="mx-auto w-14 h-14 bg-white/15 backdrop-blur-md rounded-2xl flex items-center justify-center border border-white/20 mb-3 animate-float-subtle">
                <Mail className="w-7 h-7 text-white" />
              </div>

              <h3 className="text-xl font-bold">Verifikasi Email</h3>
              <p className="text-xs text-white/80 mt-1">
                {verificationSuccess ? "Akun berhasil diverifikasi!" : "Masukkan kode OTP dari email Anda"}
              </p>
            </div>

            {/* Body */}
            <div className="p-6">
              {verificationSuccess ? (
                <div className="text-center py-8 space-y-4 animate-fade-in">
                  <div className="inline-flex p-4 bg-indigo-100 rounded-full text-primary animate-bounce">
                    <CheckCircle2 size={48} />
                  </div>
                  <h4 className="text-lg font-bold text-gray-900">Verifikasi Sukses!</h4>
                  <p className="text-sm text-gray-600 max-w-xs mx-auto">
                    Akun Anda telah aktif. Sedang mengarahkan ke beranda...
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Info box */}
                  <div className="bg-indigo-50/70 border border-indigo-100 rounded-2xl p-4 text-center">
                    <span className="bg-emerald-500 text-white font-extrabold text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider mb-1.5 inline-flex items-center gap-1">
                      ✅ Registrasi Berhasil!
                    </span>
                    <p className="text-xs text-gray-600 mb-1.5 font-medium mt-2">
                      Kode OTP 6-digit telah dikirim server ke email:
                    </p>
                    <p className="text-sm font-extrabold text-primary bg-white border border-indigo-200 py-1.5 px-3 rounded-xl inline-block">
                      {formData.email}
                    </p>
                    <div className="mt-2 space-y-1">
                      <p className="text-[10px] text-amber-600 font-semibold">
                        ⏱️ Email bisa membutuhkan 1–2 menit untuk tiba
                      </p>
                      <p className="text-[10px] text-amber-600 font-medium">
                        📌 Tidak ada di inbox? Cek folder <strong>Spam/Junk</strong>
                      </p>
                    </div>
                  </div>

                  {/* OTP Input grid */}
                  <div className="text-center">
                    <p className="text-xs text-gray-600 mb-3 font-medium">
                      Masukkan kode OTP 6-digit di bawah ini:
                    </p>
                    <div className={`flex justify-between gap-2 my-2 ${otpError ? "animate-shake" : ""}`}>
                      {otpInputs.map((digit, index) => (
                        <input
                          key={index}
                          id={`otp-signup-${index}`}
                          type="text"
                          pattern="[0-9]*"
                          inputMode="numeric"
                          maxLength={1}
                          value={digit}
                          onChange={(e) => handleOtpChange(e.target, index)}
                          onKeyDown={(e) => handleOtpKeyDown(e, index)}
                          ref={(el) => { inputRefs.current[index] = el; }}
                          disabled={isVerifying}
                          className={`w-12 h-14 text-center text-xl font-extrabold rounded-2xl bg-gray-50 border-2 transition-all focus:outline-none focus:ring-4 focus:ring-primary/20 focus:bg-white ${otpError
                            ? "border-red-400 text-red-600 bg-red-50/50"
                            : digit !== ""
                              ? "border-indigo-500 text-primary"
                              : "border-gray-200 text-gray-800 focus:border-indigo-500"
                            }`}
                        />
                      ))}
                    </div>
                    {otpError && (
                      <p className="text-xs text-red-500 font-semibold mt-2">{otpError}</p>
                    )}
                  </div>

                  {/* Countdown / Resend */}
                  <div className="text-center">
                    {countdown > 0 ? (
                      <p className="text-xs text-gray-500 flex items-center justify-center gap-1">
                        <RotateCcw size={12} className="animate-spin" />
                        Kirim ulang dalam <strong className="text-primary font-bold ml-1">{countdown} detik</strong>
                      </p>
                    ) : (
                      <button
                        onClick={handleResendOtp}
                        disabled={isVerifying || isResending}
                        className="text-xs text-primary hover:text-indigo-700 font-bold hover:underline transition-colors inline-flex items-center gap-1.5"
                      >
                        {isResending ? <Loader2 size={12} className="animate-spin" /> : <RotateCcw size={12} />}
                        Kirim Ulang OTP
                      </button>
                    )}
                  </div>

                  {/* Verify button */}
                  <button
                    onClick={() => handleVerifyOtp()}
                    disabled={isVerifying || otpInputs.join("").length !== 6}
                    className="w-full bg-gradient-to-r from-indigo-600 to-primary text-white py-3.5 rounded-2xl font-bold hover:opacity-95 transition-opacity shadow-md disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {isVerifying ? (
                      <>
                        <Loader2 className="animate-spin" size={18} />
                        Memverifikasi...
                      </>
                    ) : (
                      "Verifikasi & Selesai"
                    )}
                  </button>

                  {/* Skip/Bypass OTP Button */}
                  <button
                    onClick={handleSkipOtp}
                    disabled={isVerifying}
                    className="w-full bg-indigo-50/60 hover:bg-indigo-100/80 text-indigo-700 py-3 rounded-2xl font-extrabold transition-all border border-indigo-100/60 flex items-center justify-center gap-1.5 cursor-pointer text-xs mt-2"
                  >
                    ⚡ Belum Menerima Email? Masuk Langsung
                  </button>

                  {/* Cancel */}
                  <div className="text-center mt-2.5">
                    <button
                      onClick={() => setIsOtpStep(false)}
                      className="text-xs text-gray-400 hover:text-gray-600 transition-colors font-bold"
                    >
                      Salah memasukkan email? Edit Profil
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Blue Header */}
      <div className="bg-primary text-white pt-8 pb-20 relative overflow-hidden flex flex-col justify-start shrink-0">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-blue-400/20 rounded-full blur-2xl translate-y-1/3 -translate-x-1/4 pointer-events-none" />

        <button
          onClick={() => navigate(-1)}
          className="absolute top-6 left-4 p-2 text-white hover:bg-white/10 rounded-full transition-colors z-30"
        >
          <ArrowLeft size={18} />
        </button>

        <div className="px-6 flex items-center gap-4 mt-8 mb-2 relative z-10">
          <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center border border-white/20 shadow-lg p-2.5 overflow-hidden animate-float-subtle">
            <img src="/logo.png" alt="Sewa Mobil Yuk Logo" className="h-full w-auto object-contain" />
          </div>
          <div className="text-left">
            <h1 className="text-2xl font-black tracking-tight text-white leading-none mb-1">SewaMobilYuk</h1>
            <p className="text-[10px] text-white/80 font-bold">Daftar untuk melanjutkan</p>
          </div>
        </div>
      </div>

      {/* Signup Form */}
      <div className="flex-1 px-6 pb-8 relative z-20 -mt-12">
        <div className="max-w-md mx-auto animate-slide-up-1">
          <div className="bg-white rounded-[2rem] shadow-[0_8px_30px_rgba(0,0,0,0.06)] p-6 mb-6 border border-gray-100">
            <h2 className="text-xl font-black text-center text-gray-800 mb-6">Daftar Akun Baru</h2>

            {submitError && (
              <div className="bg-red-50 border border-red-200 rounded-2xl p-4 mb-4 text-xs text-red-700 font-semibold animate-shake">
                ⚠️ {submitError}
              </div>
            )}

            <form onSubmit={handleSignupSubmit} className="space-y-4">

              {/* Nama Lengkap */}
              <div>
                <label className="block text-left text-xs font-bold text-gray-600 mb-2 ml-2">Nama Lengkap</label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Nama Lengkap Anda"
                    className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-xs font-semibold placeholder:text-gray-400 transition-all text-gray-800"
                    required
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="block text-left text-xs font-bold text-gray-600 mb-2 ml-2">Alamat Email</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => { setFormData({ ...formData, email: e.target.value }); setSubmitError(""); }}
                    placeholder="email.anda@gmail.com"
                    className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-xs font-semibold placeholder:text-gray-400 transition-all text-gray-800"
                    required
                  />
                </div>
              </div>

              {/* Nomor Telepon */}
              <div>
                <label className="block text-left text-xs font-bold text-gray-600 mb-2 ml-2">Nomor Telepon</label>
                <div className="relative">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => {
                      const newPhone = e.target.value;
                      setFormData({ ...formData, phone: newPhone });
                      setPhoneError(validatePhone(newPhone));
                    }}
                    placeholder="0812 3456 7890"
                    className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-xs font-semibold placeholder:text-gray-400 transition-all text-gray-800"
                    required
                  />
                </div>
                {phoneError && <p className="text-left text-xs text-red-500 mt-1.5 ml-2">{phoneError}</p>}
              </div>

              {/* Alamat */}
              <div>
                <label className="block text-left text-xs font-bold text-gray-600 mb-2 ml-2">Alamat</label>
                <div className="relative">
                  <MessageSquare className="absolute left-4 top-3.5 text-gray-400" size={16} />
                  <textarea
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    placeholder="Alamat lengkap Anda"
                    rows={2}
                    className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-xs font-semibold placeholder:text-gray-400 transition-all text-gray-800 resize-none"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="block text-left text-xs font-bold text-gray-600 mb-2 ml-2">Kata Sandi</label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={formData.password}
                    onChange={(e) => {
                      const newPass = e.target.value;
                      setFormData({ ...formData, password: newPass });
                      setPasswordError(validatePassword(newPass));
                    }}
                    placeholder="Buat kata sandi yang kuat"
                    className="w-full pl-11 pr-11 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-xs font-semibold placeholder:text-gray-400 transition-all text-gray-800"
                    required
                  />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors">
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {passwordError && <p className="text-left text-xs text-red-500 mt-1.5 ml-2">{passwordError}</p>}
              </div>

              {/* Konfirmasi Password */}
              <div>
                <label className="block text-left text-xs font-bold text-gray-600 mb-2 ml-2">Konfirmasi Kata Sandi</label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    value={formData.confirmPassword}
                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                    placeholder="Ulangi kata sandi anda"
                    className="w-full pl-11 pr-11 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-xs font-semibold placeholder:text-gray-400 transition-all text-gray-800"
                    required
                  />
                  <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors">
                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* Submit */}
              <div className="pt-4">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-primary disabled:opacity-60 text-white py-3.5 rounded-2xl font-extrabold text-xs shadow-lg shadow-blue-500/20 hover:opacity-95 transition-all active:scale-95 flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Membuat Akun...
                    </>
                  ) : (
                    "Buat Akun"
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Bottom link */}
          <div className="text-center mt-6 space-y-1 animate-slide-up-1">
            <p className="text-xs text-gray-400 font-semibold">Sudah punya akun?</p>
            <button
              onClick={() => navigate("/login")}
              className="text-primary font-bold hover:underline text-sm"
            >
              Masuk
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
