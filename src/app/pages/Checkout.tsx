import { useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { ArrowLeft, Calendar, AlertCircle, Camera, Trash2, CheckCircle } from "lucide-react";
import { useApp } from "../context/AppContext";

const loadHeic2Any = (): Promise<any> => {
  return new Promise((resolve, reject) => {
    if ((window as any).heic2any) {
      resolve((window as any).heic2any);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/heic2any/0.0.4/heic2any.min.js";
    script.async = true;
    script.onload = () => {
      if ((window as any).heic2any) {
        resolve((window as any).heic2any);
      } else {
        reject(new Error("heic2any loaded but not available on window"));
      }
    };
    script.onerror = () => {
      reject(new Error("Failed to load heic2any script from CDN"));
    };
    document.head.appendChild(script);
  });
};

export function Checkout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();
  const { cars, checkAvailability, currentUser } = useApp();
  const car = cars.find((c) => c.id === id);

  const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';

  if (!isLoggedIn) {
    navigate('/login', { state: { returnTo: `/checkout/${id}` } });
    return null;
  }

  const bookingState = (location.state as any);
  const initialStartDate = bookingState?.startDate || '';
  const initialDuration = bookingState?.duration || 1;

  const [formData, setFormData] = useState({
    startDate: initialStartDate,
    duration: initialDuration,
  });

  const [fotoKtp, setFotoKtp] = useState<string>("");
  const [fotoSim, setFotoSim] = useState<string>("");
  const [isConvertingKtp, setIsConvertingKtp] = useState(false);
  const [isConvertingSim, setIsConvertingSim] = useState(false);
  const [availabilityError, setAvailabilityError] = useState<string | null>(null);

  const hasExistingKtp = !!currentUser?.fotoKtp;
  const hasExistingSim = !!currentUser?.fotoSim;

  const [editKtp, setEditKtp] = useState(false);
  const [editSim, setEditSim] = useState(false);

  const finalKtp = (hasExistingKtp && !editKtp) ? currentUser?.fotoKtp : fotoKtp;
  const finalSim = (hasExistingSim && !editSim) ? currentUser?.fotoSim : fotoSim;

  const compressDocument = (base64Data: string, type: 'ktp' | 'sim') => {
    try {
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          const MAX_WIDTH = 800;
          const MAX_HEIGHT = 800;
          let width = img.width;
          let height = img.height;
          if (width > height) {
            if (width > MAX_WIDTH) { height *= MAX_WIDTH / width; width = MAX_WIDTH; }
          } else {
            if (height > MAX_HEIGHT) { width *= MAX_HEIGHT / height; height = MAX_HEIGHT; }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx?.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL("image/jpeg", 0.75);
          type === 'ktp' ? setFotoKtp(compressed) : setFotoSim(compressed);
        } catch {
          type === 'ktp' ? setFotoKtp(base64Data) : setFotoSim(base64Data);
        }
      };
      img.src = base64Data;
    } catch {
      type === 'ktp' ? setFotoKtp(base64Data) : setFotoSim(base64Data);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'ktp' | 'sim') => {
    const file = e.target.files?.[0];
    if (!file) return;
    const setConverting = type === 'ktp' ? setIsConvertingKtp : setIsConvertingSim;
    const fileName = file.name.toLowerCase();
    const isHEIC = fileName.endsWith(".heic") || fileName.endsWith(".heif") || file.type === "image/heic" || file.type === "image/heif";
    if (isHEIC) {
      setConverting(true);
      try {
        const heic2any = await loadHeic2Any();
        const convertedBlob = await heic2any({ blob: file, toType: "image/jpeg", quality: 0.75 });
        const blobToRead = Array.isArray(convertedBlob) ? convertedBlob[0] : convertedBlob;
        const reader = new FileReader();
        reader.onload = (event) => {
          const base64 = event.target?.result as string;
          if (base64) compressDocument(base64, type);
          setConverting(false);
        };
        reader.onerror = () => { setConverting(false); alert("Gagal membaca file hasil konversi."); };
        reader.readAsDataURL(blobToRead);
      } catch {
        alert("Gagal memproses gambar HEIC. Silakan coba pilih file gambar lain.");
        setConverting(false);
      }
    } else {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        if (base64) compressDocument(base64, type);
      };
      reader.readAsDataURL(file);
    }
  };

  const calculateEndDate = (start: string, days: number) => {
    if (!start) return '';
    const startDate = new Date(start);
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + days);
    return endDate.toISOString().split('T')[0];
  };

  const endDate = calculateEndDate(formData.startDate, formData.duration);

  if (!car) {
    return <div>Car not found</div>;
  }

  const subtotal = car.dailyPrice * formData.duration;
  const total = subtotal;

  const handleCheckout = () => {
    setAvailabilityError(null);

    if (!formData.startDate || !finalKtp || !finalSim) {
      alert('Mohon lengkapi semua data dan unggah foto dokumen Anda');
      return;
    }

    const isAvailable = checkAvailability(car.id, formData.startDate, endDate);
    if (!isAvailable) {
      setAvailabilityError('Maaf, mobil ini sudah dibooking untuk tanggal tersebut. Silakan pilih tanggal lain.');
      return;
    }

    navigate('/payment', {
      state: {
        bookingData: {
          car,
          startDate: formData.startDate,
          endDate,
          duration: formData.duration,
          totalCost: total,
          fotoKtp: finalKtp,
          fotoSim: finalSim,
        }
      }
    });
  };

  return (
    <div className="min-h-screen bg-muted pb-32 animate-fade-in">
      <style>{`
        @keyframes pageFadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUpFade { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fade-in { animation: pageFadeIn 0.4s ease-out forwards; }
        .animate-slide-up-1 { opacity: 0; animation: slideUpFade 0.5s cubic-bezier(0.16, 1, 0.3, 1) 0.1s forwards; }
        .animate-slide-up-2 { opacity: 0; animation: slideUpFade 0.5s cubic-bezier(0.16, 1, 0.3, 1) 0.2s forwards; }
        .animate-slide-up-3 { opacity: 0; animation: slideUpFade 0.5s cubic-bezier(0.16, 1, 0.3, 1) 0.3s forwards; }
      `}</style>

      {/* Premium Gradient Header */}
      <div className="bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-900 text-white px-6 pt-12 pb-16 rounded-b-[2.5rem] shadow-[0_10px_40px_-10px_rgba(29,78,216,0.35)] relative overflow-hidden animate-slide-up-1">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-blue-400/20 rounded-full blur-2xl translate-y-1/3 -translate-x-1/4"></div>
        <div className="relative z-10 flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="p-2.5 bg-white/10 hover:bg-white/20 transition-colors backdrop-blur-md rounded-2xl flex items-center justify-center border border-white/10 shadow-sm active-scale">
            <ArrowLeft size={20} className="text-white" />
          </button>
          <div>
            <h1 className="font-extrabold text-2xl tracking-wide">Checkout</h1>
            <p className="text-white/80 text-xs font-semibold">Lengkapi rincian pesanan Anda</p>
          </div>
        </div>
      </div>

      <div className="px-5 py-0 max-w-lg mx-auto -mt-8 relative z-20 space-y-5">
        {availabilityError && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-start gap-3 shadow-sm">
            <AlertCircle className="text-red-500 flex-shrink-0 mt-0.5" size={20} />
            <div className="flex-1">
              <p className="text-sm font-extrabold text-red-950 mb-0.5">Mobil Tidak Tersedia</p>
              <p className="text-xs text-red-700 font-semibold leading-relaxed">{availabilityError}</p>
            </div>
          </div>
        )}

        {/* Dokumen Pengemudi */}
        <div className="bg-white rounded-[2rem] shadow-[0_8px_30px_rgba(0,0,0,0.04)] p-6 border border-gray-100 animate-slide-up-1">
          <h3 className="font-extrabold text-gray-800 text-base mb-5 flex items-center gap-2">
            <div className="w-1.5 h-4 bg-blue-600 rounded-full" />
            Dokumen Pengemudi
          </h3>
          <div className="space-y-5">

            {/* Foto SIM */}
            <div>
              <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2 ml-2">Foto SIM Anda</label>
              {hasExistingSim && !editSim ? (
                <div className="bg-green-50/60 border border-green-200 rounded-2xl p-4 flex items-center justify-between shadow-sm animate-fade-in">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-green-100 rounded-xl flex items-center justify-center text-green-600 shadow-sm shrink-0">
                      <CheckCircle size={18} />
                    </div>
                    <div>
                      <p className="text-[11px] font-extrabold text-green-950 leading-none mb-1">Foto SIM Terunggah</p>
                      <p className="text-[9px] text-green-700 font-semibold leading-none">Tersimpan di profil Anda</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditSim(true)}
                    className="text-[10px] font-bold text-blue-600 hover:text-blue-700 bg-white border border-gray-200 px-3 py-1.5 rounded-xl shadow-sm hover:bg-gray-50 active-scale transition-all shrink-0"
                  >
                    Ganti Foto
                  </button>
                </div>
              ) : isConvertingSim ? (
                <div className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-blue-200 bg-blue-50/50 rounded-2xl animate-pulse">
                  <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mb-2" />
                  <p className="text-[11px] font-extrabold text-blue-700">Mengonversi Gambar HEIC...</p>
                </div>
              ) : fotoSim ? (
                <div className="relative rounded-2xl overflow-hidden border border-gray-100 shadow-sm group aspect-video flex items-center justify-center bg-gray-50 max-h-48">
                  <img src={fotoSim} alt="Preview SIM" className="max-h-full max-w-full object-contain" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3 backdrop-blur-[2px]">
                    <label className="p-2 bg-white/25 hover:bg-white/40 transition-colors backdrop-blur-md rounded-xl cursor-pointer border border-white/20 active-scale" title="Ganti Foto">
                      <Camera size={18} className="text-white" />
                      <input type="file" accept="image/*,.heic,.heif" className="hidden" onChange={(e) => handlePhotoUpload(e, 'sim')} />
                    </label>
                    <button type="button" onClick={() => setFotoSim("")} className="p-2 bg-red-600/60 hover:bg-red-650/85 transition-colors backdrop-blur-md rounded-xl border border-red-500/20 active-scale" title="Hapus Foto">
                      <Trash2 size={18} className="text-white" />
                    </button>
                  </div>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center p-5 border-2 border-dashed border-gray-200 hover:border-blue-400 hover:bg-blue-50/10 transition-all cursor-pointer rounded-2xl group active-scale">
                  <Camera className="text-gray-400 group-hover:text-blue-500 transition-colors mb-2" size={24} />
                  <p className="text-xs font-extrabold text-gray-700 group-hover:text-blue-600 transition-colors">Unggah Foto SIM Anda</p>
                  <p className="text-[9px] font-semibold text-gray-400 mt-1 uppercase tracking-wide">Format: JPG, PNG, HEIC. Maks. 5MB</p>
                  <input type="file" accept="image/*,.heic,.heif" className="hidden" onChange={(e) => handlePhotoUpload(e, 'sim')} />
                </label>
              )}
            </div>

            {/* Foto KTP */}
            <div>
              <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2 ml-2">Foto KTP Anda</label>
              {hasExistingKtp && !editKtp ? (
                <div className="bg-green-50/60 border border-green-200 rounded-2xl p-4 flex items-center justify-between shadow-sm animate-fade-in">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-green-100 rounded-xl flex items-center justify-center text-green-600 shadow-sm shrink-0">
                      <CheckCircle size={18} />
                    </div>
                    <div>
                      <p className="text-[11px] font-extrabold text-green-950 leading-none mb-1">Foto KTP Terunggah</p>
                      <p className="text-[9px] text-green-700 font-semibold leading-none">Tersimpan di profil Anda</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditKtp(true)}
                    className="text-[10px] font-bold text-blue-600 hover:text-blue-700 bg-white border border-gray-200 px-3 py-1.5 rounded-xl shadow-sm hover:bg-gray-50 active-scale transition-all shrink-0"
                  >
                    Ganti Foto
                  </button>
                </div>
              ) : isConvertingKtp ? (
                <div className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-blue-200 bg-blue-50/50 rounded-2xl animate-pulse">
                  <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mb-2" />
                  <p className="text-[11px] font-extrabold text-blue-700">Mengonversi Gambar HEIC...</p>
                </div>
              ) : fotoKtp ? (
                <div className="relative rounded-2xl overflow-hidden border border-gray-100 shadow-sm group aspect-video flex items-center justify-center bg-gray-50 max-h-48">
                  <img src={fotoKtp} alt="Preview KTP" className="max-h-full max-w-full object-contain" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3 backdrop-blur-[2px]">
                    <label className="p-2 bg-white/25 hover:bg-white/40 transition-colors backdrop-blur-md rounded-xl cursor-pointer border border-white/20 active-scale" title="Ganti Foto">
                      <Camera size={18} className="text-white" />
                      <input type="file" accept="image/*,.heic,.heif" className="hidden" onChange={(e) => handlePhotoUpload(e, 'ktp')} />
                    </label>
                    <button type="button" onClick={() => setFotoKtp("")} className="p-2 bg-red-600/60 hover:bg-red-650/85 transition-colors backdrop-blur-md rounded-xl border border-red-500/20 active-scale" title="Hapus Foto">
                      <Trash2 size={18} className="text-white" />
                    </button>
                  </div>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center p-5 border-2 border-dashed border-gray-200 hover:border-blue-400 hover:bg-blue-50/10 transition-all cursor-pointer rounded-2xl group active-scale">
                  <Camera className="text-gray-400 group-hover:text-blue-500 transition-colors mb-2" size={24} />
                  <p className="text-xs font-extrabold text-gray-700 group-hover:text-blue-600 transition-colors">Unggah Foto KTP Anda</p>
                  <p className="text-[9px] font-semibold text-gray-400 mt-1 uppercase tracking-wide">Format: JPG, PNG, HEIC. Maks. 5MB</p>
                  <input type="file" accept="image/*,.heic,.heif" className="hidden" onChange={(e) => handlePhotoUpload(e, 'ktp')} />
                </label>
              )}
            </div>

          </div>
        </div>

        {/* Periode Rental */}
        <div className="bg-white rounded-[2rem] shadow-[0_8px_30px_rgba(0,0,0,0.04)] p-6 border border-gray-100 animate-slide-up-2">
          <h3 className="font-extrabold text-gray-800 text-base mb-5 flex items-center gap-2">
            <div className="w-1.5 h-4 bg-blue-600 rounded-full" />
            Periode Rental
          </h3>
          <div className="space-y-4">
            <div>
              <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2 ml-2">Tanggal Mulai Rental</label>
              <div className="relative">
                <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-600" size={18} />
                <input
                  type="date"
                  value={formData.startDate}
                  onChange={(e) => {
                    setFormData({ ...formData, startDate: e.target.value });
                    setAvailabilityError(null);
                  }}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full pl-12 pr-4 py-3.5 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-xs font-semibold"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2 ml-2">Durasi Penyewaan</label>
              <div className="flex items-center bg-gray-50 border border-gray-200 rounded-2xl p-1.5">
                <button
                  type="button"
                  onClick={() => { setFormData({ ...formData, duration: Math.max(1, formData.duration - 1) }); setAvailabilityError(null); }}
                  className="w-11 h-11 bg-white hover:bg-gray-100 text-gray-700 rounded-xl font-extrabold flex items-center justify-center border border-gray-200 shadow-sm active-scale transition-all"
                >
                  −
                </button>
                <div className="flex-1 text-center">
                  <span className="text-xl font-black text-blue-600">{formData.duration}</span>
                  <span className="text-xs text-gray-400 font-extrabold ml-1.5 uppercase tracking-wide">Hari</span>
                </div>
                <button
                  type="button"
                  onClick={() => { setFormData({ ...formData, duration: formData.duration + 1 }); setAvailabilityError(null); }}
                  className="w-11 h-11 bg-white hover:bg-gray-100 text-gray-700 rounded-xl font-extrabold flex items-center justify-center border border-gray-200 shadow-sm active-scale transition-all"
                >
                  +
                </button>
              </div>
            </div>

            {endDate && (
              <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 flex items-center gap-3">
                <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-blue-600 shadow-sm shrink-0 border border-blue-100">
                  <Calendar size={18} />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider leading-none mb-1">Tanggal Selesai</p>
                  <p className="text-xs font-extrabold text-blue-700">
                    {new Date(endDate).toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Payment Summary */}
        <div className="bg-white rounded-[2rem] shadow-[0_8px_30px_rgba(0,0,0,0.04)] p-6 border border-gray-100 animate-slide-up-3">
          <h3 className="font-extrabold text-gray-800 text-base mb-5 flex items-center gap-2">
            <div className="w-1.5 h-4 bg-blue-600 rounded-full" />
            Rincian Pembayaran
          </h3>
          <div className="space-y-4 text-xs font-semibold text-gray-600">
            <div className="flex justify-between items-center bg-gray-50 rounded-2xl p-4 border border-gray-100">
              <div className="flex-1 min-w-0 pr-4">
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">Mobil Pilihan</p>
                <p className="font-extrabold text-gray-800 truncate text-sm">{car.model}</p>
                <p className="text-[10px] font-bold text-gray-400">{car.unitName}</p>
              </div>
              <div className="shrink-0 h-14 w-20 flex items-center justify-center">
                <img src={car.imageUrl} alt={car.model} className="max-h-full max-w-full object-contain" />
              </div>
            </div>

            <div className="flex justify-between items-center px-1">
              <span className="text-gray-400 font-bold text-[11px] uppercase tracking-wider">Tarif Sewa ({formData.duration} Hari)</span>
              <span className="text-gray-800 font-extrabold text-sm">Rp {subtotal.toLocaleString('id-ID')}</span>
            </div>

            <div className="border-t border-dashed border-gray-200 my-2" />

            <div className="flex justify-between items-center px-1">
              <span className="font-extrabold text-gray-800 text-sm">Total Pembayaran</span>
              <span className="text-blue-600 font-black text-xl">
                Rp {total.toLocaleString('id-ID')}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Action Footer */}
      <div className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-md border-t border-gray-100 px-6 py-4 animate-slide-up-2 z-50 flex justify-center pb-safe">
        <button
          onClick={handleCheckout}
          disabled={!formData.startDate || !finalKtp || !finalSim}
          className="w-full max-w-md bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none text-white py-4 rounded-2xl font-black text-sm hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20 active-scale flex items-center justify-center gap-2"
        >
          Lanjut ke Pembayaran &bull; Rp {total.toLocaleString('id-ID')}
        </button>
      </div>
    </div>
  );
}
