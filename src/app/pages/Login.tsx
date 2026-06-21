import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Lock, Mail, ArrowLeft, Eye, EyeOff } from "lucide-react";
import { useApp } from "../context/AppContext";

export function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, deleteAccount } = useApp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(true);

  const returnTo = (location.state as any)?.returnTo || "/home";

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    try {
      const success = await login(email, password);
      if (success) {
        navigate(returnTo);
      } else {
        setError("Email atau password salah. Silakan periksa kembali email dan password Anda.");
      }
    } catch (err) {
      setError("Terjadi kesalahan sistem. Silakan coba kembali.");
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col animate-fade-in pb-8">
      <style>{`
        @keyframes pageFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideUpFade {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: pageFadeIn 0.4s ease-out forwards;
        }
        .animate-slide-up-1 {
          opacity: 0;
          animation: slideUpFade 0.5s cubic-bezier(0.16, 1, 0.3, 1) 0.1s forwards;
        }
        @keyframes floatSubtle {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-3px); }
        }
        .animate-float-subtle {
          animation: floatSubtle 4s ease-in-out infinite;
        }
        .scrollbar-none::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-none {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>

      {/* Blue Header Section */}
      <div className="bg-primary text-white px-6 pt-10 pb-16 rounded-b-[2rem] flex flex-col items-center justify-center text-center relative overflow-hidden animate-slide-up-1 shadow-md shrink-0">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-blue-400/20 rounded-full blur-2xl translate-y-1/3 -translate-x-1/4"></div>

        <button onClick={() => navigate(-1)} className="absolute top-6 left-4 p-2 text-white hover:bg-white/10 rounded-full transition-colors">
          <ArrowLeft size={18} />
        </button>

        <div className="relative z-10 flex flex-col items-center">
          <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mb-4 border border-white/20 shadow-lg overflow-hidden animate-float-subtle">
            <img src="/logo.png" alt="Sewa Mobil Yuk Logo" className="h-10 w-auto object-contain" />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white mb-2">Selamat Datang Kembali!</h1>
          <p className="text-white/80 text-xs font-semibold max-w-xs leading-relaxed">
            Akses rental mobil cerdas yang dirancang sesuai gaya hidup Anda — kapan saja, di mana saja.
          </p>
        </div>
      </div>

      {/* Main Content Form Card */}
      <div className="flex-1 px-6 -mt-8 relative z-20 animate-slide-up-1">
        <div className="bg-white rounded-[2rem] shadow-[0_8px_30px_rgba(0,0,0,0.06)] p-6 mb-6 border border-gray-100 max-w-md mx-auto">
          {/* Tab Switcher */}
          <div className="bg-gray-50 p-1 rounded-full flex items-center border border-gray-100 mb-6 max-w-xs mx-auto">
            <button
              type="button"
              className="flex-1 text-center py-2 rounded-full text-xs font-extrabold bg-primary text-white shadow-sm transition-all"
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => navigate("/signup")}
              className="flex-1 text-center py-2 rounded-full text-xs font-bold text-gray-400 hover:text-gray-600 transition-all"
            >
              Daftar
            </button>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-3">
                <p className="text-xs font-semibold text-red-700">{error}</p>
              </div>
            )}

            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2 ml-2">Alamat Email</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="davidjonson@gmail.com"
                  className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-xs font-semibold placeholder:text-gray-400 transition-all text-gray-800"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2 ml-2">Kata Sandi</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi.."
                  className="w-full pl-11 pr-11 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-xs font-semibold placeholder:text-gray-400 transition-all text-gray-800"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Agreement Checkbox */}
            <label className="flex items-start gap-2.5 pt-1 mb-6 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary accent-primary shrink-0"
              />
              <span className="text-[10px] text-gray-400 font-semibold leading-tight">
                Saya menyetujui <span className="text-primary font-bold hover:underline">Syarat &amp; Ketentuan</span> dan{" "}
                <span className="text-primary font-bold hover:underline">Kebijakan Privasi</span>
              </span>
            </label>

            <button
              type="submit"
              disabled={!agreed}
              className="w-full bg-primary disabled:opacity-50 text-white py-3.5 rounded-2xl font-extrabold text-xs transition-opacity shadow-lg shadow-blue-500/20 active-scale"
            >
              Masuk
            </button>
          </form>


          {/* Links Row */}
          <div className="mt-5 flex items-center justify-center text-[5px] font-bold px-2">
            <button type="button" className="text-primary hover:underline" onClick={() => navigate("/forgot-password")}>
              Lupa Password?
            </button>
          </div>
        </div>


      </div>
    </div>
  );
}
