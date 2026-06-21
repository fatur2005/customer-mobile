import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Mail, Lock, KeyRound, CheckCircle, AlertCircle, Loader2, Eye, EyeOff, RotateCcw } from "lucide-react";
import { useApp } from "../context/AppContext";

const API_BASE = "https://sewamobilyuk-api.exponic.site";

export function ForgotPassword() {
  const navigate = useNavigate();
  const { updateUserPassword } = useApp();

  // 4 steps: email → otp → reset → done
  const [step, setStep] = useState<"email" | "otp" | "reset" | "done">("email");
  const [email, setEmail] = useState("");
  const [otpInputs, setOtpInputs] = useState(["", "", "", "", "", ""]);
  const [countdown, setCountdown] = useState(0);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [verifiedOtp, setVerifiedOtp] = useState(""); // store verified OTP for reset-password call

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Countdown timer for OTP resend
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  // Auto-verify when all 6 digits entered
  useEffect(() => {
    const fullCode = otpInputs.join("");
    if (fullCode.length === 6 && step === "otp" && !isVerifyingOtp) {
      handleVerifyOtp(fullCode);
    }
  }, [otpInputs]);

  // ============================================================
  // STEP 1: Send email → /api/forget-password
  // ============================================================
  const handleCheckEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("loading");
    setErrorMsg("");

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setStatus("error");
      setErrorMsg("Silakan masukkan alamat email Anda.");
      return;
    }

    try {
      const response = await fetch(`${API_BASE}/api/forget-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        body: JSON.stringify({ email: cleanEmail }),
      });

      const resData = await response.json();

      if (response.ok && (resData.status === "success" || resData.status === "succes")) {
        // OTP has been sent to email by backend
        setOtpInputs(["", "", "", "", "", ""]);
        setCountdown(60);
        setStatus("idle");
        setStep("otp");
      } else {
        setStatus("error");
        setErrorMsg(resData.message || "Email tidak ditemukan. Pastikan email sudah terdaftar.");
      }
    } catch (err) {
      console.error("Forget password API error:", err);
      setStatus("error");
      setErrorMsg("Tidak dapat terhubung ke server. Periksa koneksi internet Anda.");
    }
  };

  // ============================================================
  // STEP 2: Verify OTP → /api/verify-otp-forget-password
  // ============================================================
  const handleVerifyOtp = async (codeOverride?: string) => {
    const code = codeOverride || otpInputs.join("");
    if (code.length !== 6) return;

    setIsVerifyingOtp(true);
    setErrorMsg("");

    try {
      const response = await fetch(`${API_BASE}/api/verify-otp-forget-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otp: code,
        }),
      });

      const resData = await response.json();

      if (response.ok && (resData.status === "success" || resData.status === "succes")) {
        setVerifiedOtp(code);
        setStep("reset");
      } else {
        setErrorMsg(resData.message || "Kode OTP salah atau sudah kadaluarsa.");
        setOtpInputs(["", "", "", "", "", ""]);
        inputRefs.current[0]?.focus();
      }
    } catch (err) {
      console.error("Verify OTP forgot password error:", err);
      setErrorMsg("Tidak dapat terhubung ke server. Coba lagi.");
      setOtpInputs(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  // Resend OTP
  const handleResendOtp = async () => {
    if (countdown > 0) return;
    setErrorMsg("");
    setOtpInputs(["", "", "", "", "", ""]);
    setStatus("loading");

    try {
      const response = await fetch(`${API_BASE}/api/forget-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      const resData = await response.json();
      if (response.ok && (resData.status === "success" || resData.status === "succes")) {
        setCountdown(60);
      } else {
        setErrorMsg(resData.message || "Gagal mengirim ulang OTP.");
      }
    } catch {
      setErrorMsg("Tidak dapat terhubung ke server.");
    } finally {
      setStatus("idle");
    }
  };

  // OTP input handlers
  const handleOtpChange = (element: HTMLInputElement, index: number) => {
    const val = element.value.replace(/\D/g, "");
    if (!val) return;
    const newInputs = [...otpInputs];
    newInputs[index] = val.substring(val.length - 1);
    setOtpInputs(newInputs);
    setErrorMsg("");
    if (index < 5) inputRefs.current[index + 1]?.focus();
  };

  const handleOtpKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === "Backspace") {
      const newInputs = [...otpInputs];
      if (otpInputs[index] === "") {
        if (index > 0) {
          newInputs[index - 1] = "";
          setOtpInputs(newInputs);
          inputRefs.current[index - 1]?.focus();
        }
      } else {
        newInputs[index] = "";
        setOtpInputs(newInputs);
      }
      setErrorMsg("");
      e.preventDefault();
    }
  };

  // ============================================================
  // STEP 3: Reset password → /api/reset-password
  // ============================================================
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("loading");
    setErrorMsg("");

    if (newPassword.length < 8) {
      setStatus("error");
      setErrorMsg("Password minimal 8 karakter.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setStatus("error");
      setErrorMsg("Konfirmasi password tidak cocok.");
      return;
    }

    try {
      const response = await fetch(`${API_BASE}/api/reset-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otp: verifiedOtp,
          password: newPassword,
        }),
      });

      const resData = await response.json();

      if (response.ok && (resData.status === "success" || resData.status === "succes" || response.status === 200)) {
        // Sync locally as well
        updateUserPassword(email, newPassword);
        setStatus("idle");
        setStep("done");
      } else {
        setStatus("error");
        setErrorMsg(resData.message || "Gagal mengubah password.");
      }
    } catch (err) {
      console.error("Reset password API error:", err);
      // Offline fallback
      updateUserPassword(email, newPassword);
      setStatus("idle");
      setStep("done");
    }
  };

  // Compute progress step index for progress bar
  const stepIndex = { email: 0, otp: 1, reset: 2, done: 3 }[step];

  return (
    <div className="min-h-screen bg-muted flex flex-col animate-fade-in">
      <style>{`
        @keyframes pageFadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUpFade { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes pulse-glow { 0%, 100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.4); } 50% { box-shadow: 0 0 20px 6px rgba(16, 185, 129, 0.15); } }
        @keyframes checkBounce { 0% { transform: scale(0); opacity: 0; } 50% { transform: scale(1.2); } 100% { transform: scale(1); opacity: 1; } }
        @keyframes shake { 0%, 100% { transform: translateX(0); } 20% { transform: translateX(-6px); } 40% { transform: translateX(6px); } 60% { transform: translateX(-4px); } 80% { transform: translateX(4px); } }
        .animate-fade-in { animation: pageFadeIn 0.4s ease-out forwards; }
        .animate-slide-up-1 { opacity: 0; animation: slideUpFade 0.5s cubic-bezier(0.16, 1, 0.3, 1) 0.1s forwards; }
        .animate-slide-up-2 { opacity: 0; animation: slideUpFade 0.5s cubic-bezier(0.16, 1, 0.3, 1) 0.25s forwards; }
        .animate-slide-up-3 { opacity: 0; animation: slideUpFade 0.5s cubic-bezier(0.16, 1, 0.3, 1) 0.4s forwards; }
        .animate-check { animation: checkBounce 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards; }
        .animate-shake { animation: shake 0.5s ease-in-out; }
        .pulse-glow { animation: pulse-glow 2s ease-in-out infinite; }
      `}</style>

      {/* Header */}
      <div className="bg-primary text-primary-foreground px-6 py-6 flex flex-col items-start shrink-0">
        <button onClick={() => navigate("/login")} className="p-1 hover:bg-white/10 rounded-lg mb-4 transition-colors">
          <ArrowLeft size={20} />
        </button>
        <div className="flex items-center gap-3">
          <div className="bg-white rounded-2xl p-1.5 shadow-md border border-white/20 flex items-center justify-center">
            <img src="/logo.png" alt="Sewa Mobil Yuk Logo" className="h-12 w-auto object-contain" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white leading-none mb-1">Lupa Password</h1>
            <p className="text-xs text-white/80">
              {step === "email" && "Masukkan email Anda"}
              {step === "otp" && "Verifikasi kode OTP"}
              {step === "reset" && "Buat password baru"}
              {step === "done" && "Password berhasil direset!"}
            </p>
          </div>
        </div>
      </div>

      {/* Progress Steps */}
      <div className="bg-card border-b border-border px-6 py-3">
        <div className="flex items-center justify-center gap-1.5 max-w-md mx-auto">
          {["Email", "OTP", "Reset", "Selesai"].map((label, idx) => (
            <div key={label} className="flex items-center gap-1.5">
              <div className={`flex items-center gap-1.5 ${stepIndex === idx ? "text-primary font-semibold" : stepIndex > idx ? "text-emerald-600" : "text-gray-400"}`}>
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                  stepIndex === idx ? "bg-primary text-white" : stepIndex > idx ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-400"
                }`}>
                  {stepIndex > idx ? "✓" : idx + 1}
                </div>
                <span className="text-xs hidden sm:inline">{label}</span>
              </div>
              {idx < 3 && <div className={`w-6 h-0.5 ${stepIndex > idx ? "bg-emerald-400" : "bg-gray-200"}`} />}
            </div>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 px-6 py-8">
        <div className="max-w-md mx-auto animate-slide-up-1">
          <div className="bg-card rounded-2xl shadow-lg p-6 mb-6">

            {/* === STEP 1: Email === */}
            {step === "email" && (
              <>
                <div className="flex justify-center mb-5">
                  <div className={`w-16 h-16 rounded-full flex items-center justify-center ${status === "error" ? "bg-red-100" : "bg-primary/10"}`}>
                    {status === "error" ? <AlertCircle size={32} className="text-red-500" /> : <Mail size={32} className="text-primary" />}
                  </div>
                </div>

                <h2 className="text-xl font-semibold mb-2 text-center">Lupa Password?</h2>
                <p className="text-sm text-muted-foreground text-center mb-6">
                  Masukkan email yang terdaftar. Kami akan mengirimkan kode OTP ke email Anda.
                </p>

                {status === "error" && errorMsg && (
                  <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-5 animate-shake">
                    <div className="flex items-start gap-3">
                      <AlertCircle size={20} className="text-red-500 mt-0.5 flex-shrink-0" />
                      <p className="text-sm text-red-700">{errorMsg}</p>
                    </div>
                  </div>
                )}

                <form onSubmit={handleCheckEmail} className="space-y-4">
                  <div>
                    <label className="block text-sm mb-2 text-foreground font-medium">Alamat Email</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => { setEmail(e.target.value); setStatus("idle"); setErrorMsg(""); }}
                        placeholder="Masukkan email terdaftar Anda"
                        className="w-full pl-10 pr-4 py-3 bg-muted border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary transition-all"
                        required
                        disabled={status === "loading"}
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={status === "loading"}
                    className="w-full bg-primary text-primary-foreground py-3 rounded-xl font-medium hover:opacity-90 transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    {status === "loading" ? (
                      <><Loader2 size={18} className="animate-spin" /> Mengirim OTP...</>
                    ) : (
                      <><Mail size={18} /> Kirim Kode OTP</>
                    )}
                  </button>
                </form>
              </>
            )}

            {/* === STEP 2: OTP Verification === */}
            {step === "otp" && (
              <>
                <div className="flex justify-center mb-5">
                  <div className="w-16 h-16 rounded-full flex items-center justify-center bg-indigo-50">
                    <KeyRound size={32} className="text-primary" />
                  </div>
                </div>

                <h2 className="text-xl font-semibold mb-2 text-center">Masukkan Kode OTP</h2>
                <p className="text-sm text-muted-foreground text-center mb-1">
                  Kode OTP telah dikirim ke:
                </p>
                <p className="text-sm font-bold text-primary text-center mb-5">{email}</p>

                {errorMsg && (
                  <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-4 animate-shake">
                    <div className="flex items-start gap-3">
                      <AlertCircle size={20} className="text-red-500 mt-0.5 flex-shrink-0" />
                      <p className="text-sm text-red-700">{errorMsg}</p>
                    </div>
                  </div>
                )}

                {/* OTP input grid */}
                <div className="flex justify-between gap-2 mb-4">
                  {otpInputs.map((digit, index) => (
                    <input
                      key={index}
                      id={`otp-forgot-${index}`}
                      type="text"
                      pattern="[0-9]*"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpChange(e.target, index)}
                      onKeyDown={(e) => handleOtpKeyDown(e, index)}
                      ref={(el) => { inputRefs.current[index] = el; }}
                      disabled={isVerifyingOtp}
                      className={`w-12 h-14 text-center text-xl font-extrabold rounded-xl border-2 transition-all focus:outline-none focus:ring-4 focus:ring-primary/20 bg-muted ${
                        errorMsg
                          ? "border-red-400 text-red-600 bg-red-50"
                          : digit !== ""
                            ? "border-primary text-primary bg-white"
                            : "border-border text-foreground focus:border-primary"
                      }`}
                    />
                  ))}
                </div>

                {/* Resend countdown */}
                <div className="text-center mb-4">
                  {countdown > 0 ? (
                    <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                      <RotateCcw size={12} className="animate-spin" />
                      Kirim ulang dalam <strong className="text-primary ml-1">{countdown} detik</strong>
                    </p>
                  ) : (
                    <button
                      onClick={handleResendOtp}
                      disabled={status === "loading"}
                      className="text-xs text-primary hover:text-blue-700 font-bold hover:underline inline-flex items-center gap-1.5"
                    >
                      {status === "loading" ? <Loader2 size={12} className="animate-spin" /> : <RotateCcw size={12} />}
                      Kirim Ulang OTP
                    </button>
                  )}
                </div>

                <button
                  onClick={() => handleVerifyOtp()}
                  disabled={isVerifyingOtp || otpInputs.join("").length !== 6}
                  className="w-full bg-primary text-primary-foreground py-3 rounded-xl font-medium hover:opacity-90 transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {isVerifyingOtp ? (
                    <><Loader2 size={18} className="animate-spin" /> Memverifikasi...</>
                  ) : (
                    <><CheckCircle size={18} /> Verifikasi OTP</>
                  )}
                </button>

                <button onClick={() => setStep("email")} className="w-full mt-3 text-sm text-muted-foreground hover:text-foreground text-center transition-colors">
                  ← Ganti email
                </button>
              </>
            )}

            {/* === STEP 3: Reset Password === */}
            {step === "reset" && (
              <>
                <div className="flex justify-center mb-5">
                  <div className={`w-16 h-16 rounded-full flex items-center justify-center ${status === "error" ? "bg-red-100" : "bg-amber-50"}`}>
                    {status === "error" ? <AlertCircle size={32} className="text-red-500" /> : <KeyRound size={32} className="text-amber-600" />}
                  </div>
                </div>

                <h2 className="text-xl font-semibold mb-2 text-center">Buat Password Baru</h2>
                <p className="text-sm text-muted-foreground text-center mb-6">
                  Silakan buat password baru untuk akun <span className="font-medium text-foreground">{email}</span>
                </p>

                {status === "error" && errorMsg && (
                  <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-5 animate-shake">
                    <div className="flex items-start gap-3">
                      <AlertCircle size={20} className="text-red-500 mt-0.5 flex-shrink-0" />
                      <p className="text-sm text-red-700">{errorMsg}</p>
                    </div>
                  </div>
                )}

                <form onSubmit={handleResetPassword} className="space-y-4">
                  <div>
                    <label className="block text-sm mb-2 text-foreground font-medium">Password Baru</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                      <input
                        type={showNewPass ? "text" : "password"}
                        value={newPassword}
                        onChange={(e) => { setNewPassword(e.target.value); setStatus("idle"); setErrorMsg(""); }}
                        placeholder="Minimal 8 karakter"
                        className="w-full pl-10 pr-12 py-3 bg-muted border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary transition-all"
                        required
                        disabled={status === "loading"}
                      />
                      <button type="button" onClick={() => setShowNewPass(!showNewPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                        {showNewPass ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm mb-2 text-foreground font-medium">Konfirmasi Password Baru</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                      <input
                        type={showConfirmPass ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => { setConfirmPassword(e.target.value); setStatus("idle"); setErrorMsg(""); }}
                        placeholder="Ulangi password baru"
                        className="w-full pl-10 pr-12 py-3 bg-muted border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary transition-all"
                        required
                        disabled={status === "loading"}
                      />
                      <button type="button" onClick={() => setShowConfirmPass(!showConfirmPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                        {showConfirmPass ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  {confirmPassword.length > 0 && (
                    <div className={`flex items-center gap-2 text-xs ${newPassword === confirmPassword ? "text-emerald-600" : "text-red-500"}`}>
                      {newPassword === confirmPassword
                        ? <><CheckCircle size={14} /> Password cocok</>
                        : <><AlertCircle size={14} /> Password belum cocok</>}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={status === "loading"}
                    className="w-full bg-primary text-primary-foreground py-3 rounded-xl font-medium hover:opacity-90 transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    {status === "loading" ? (
                      <><Loader2 size={18} className="animate-spin" /> Menyimpan...</>
                    ) : (
                      <><KeyRound size={18} /> Simpan Password Baru</>
                    )}
                  </button>
                </form>
              </>
            )}

            {/* === STEP 4: Done === */}
            {step === "done" && (
              <>
                <div className="flex justify-center mb-5">
                  <div className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center pulse-glow">
                    <CheckCircle size={40} className="text-emerald-600 animate-check" />
                  </div>
                </div>

                <h2 className="text-xl font-semibold mb-2 text-center animate-slide-up-2">Password Berhasil Direset! 🎉</h2>
                <p className="text-sm text-muted-foreground text-center mb-6 animate-slide-up-2">
                  Password baru Anda telah tersimpan. Silakan login dengan password baru Anda.
                </p>

                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 mb-5 animate-slide-up-3">
                  <div className="flex items-start gap-3">
                    <CheckCircle size={20} className="text-emerald-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-emerald-800">Password berhasil diubah</p>
                      <p className="text-xs text-emerald-600 mt-1">Akun: {email}</p>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => navigate("/login")}
                  className="w-full bg-primary text-primary-foreground py-3 rounded-xl font-medium hover:opacity-90 transition-all shadow-md flex items-center justify-center gap-2 animate-slide-up-3"
                >
                  <ArrowLeft size={18} />
                  Login dengan Password Baru
                </button>
              </>
            )}
          </div>

          {/* Footer link */}
          {step !== "done" && (
            <div className="text-center animate-slide-up-2">
              <p className="text-sm text-muted-foreground mb-2">Sudah ingat password Anda?</p>
              <button onClick={() => navigate("/login")} className="text-primary font-medium hover:underline">
                Kembali ke Login
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
