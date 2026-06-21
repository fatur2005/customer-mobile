import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useApp } from "../context/AppContext";
import useEmblaCarousel from "embla-carousel-react";

export function CarDetailEnhanced() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { cars } = useApp();
  const car = cars.find((c) => c.id === id);
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true });
  const [selectedImage, setSelectedImage] = useState(0);
  const [isFav, setIsFav] = useState(false);
  const [showLoginConfirm, setShowLoginConfirm] = useState(false);

  const handleBookNow = () => {
    const isLoggedIn = localStorage.getItem("isLoggedIn") === "true";
    if (!isLoggedIn) {
      setShowLoginConfirm(true);
    } else {
      navigate(`/checkout/${id}`);
    }
  };

  const scrollNext = () => {
    if (emblaApi) emblaApi.scrollNext();
    setSelectedImage((prev) => (prev < (car?.images?.length || 1) - 1 ? prev + 1 : 0));
  };

  if (!car) {
    return (
      <div className="min-h-screen bg-[#F8F9FC] text-gray-800 flex items-center justify-center px-6">
        <p className="font-bold text-gray-400">Mobil tidak ditemukan</p>
      </div>
    );
  }

  const images = car.images || [car.imageUrl];
  const brandName = car.model.split(" ")[0] || "Mobil";

  const getSpecs = (carModel: string, seats: number) => {
    const modelLower = carModel.toLowerCase();
    if (modelLower.includes("alphard")) {
      return { speed: "180 Km/h", engine: "2.5L Hybrid", ability: `${seats} Penumpang` };
    }
    if (modelLower.includes("pajero") || modelLower.includes("fortuner")) {
      return { speed: "190 Km/h", engine: "2.4L Diesel", ability: `${seats} Penumpang` };
    }
    if (modelLower.includes("civic") || modelLower.includes("jazz")) {
      return { speed: "210 Km/h", engine: "1.5L Turbo", ability: `${seats} Penumpang` };
    }
    if (modelLower.includes("brio") || modelLower.includes("ayla") || modelLower.includes("agya")) {
      return { speed: "160 Km/h", engine: "1.2L i-VTEC", ability: `${seats} Penumpang` };
    }
    return { speed: "175 Km/h", engine: "1.5L DOHC", ability: `${seats} Penumpang` };
  };

  const getMockRating = (carId: string) => {
    const ratings = ["5.0", "4.9", "4.8", "4.7", "5.0"];
    const index = Math.abs(parseInt(carId) || 0) % ratings.length;
    return ratings[index];
  };

  const carSpecs = getSpecs(car.model, car.seats);

  return (
    <div className="min-h-screen bg-[#F8F9FC] text-gray-850 pb-40 animate-fade-in overflow-x-hidden">
      <style>{`
        @keyframes pageFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideUpFade {
          from { opacity: 0; transform: translateY(30px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes modalFadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes modalScaleUp { from { transform: scale(0.9); opacity: 0; } to { transform: scale(1); opacity: 1; } }
        .animate-fade-in {
          animation: pageFadeIn 0.4s ease-out forwards;
        }
        .animate-slide-up-1 {
          opacity: 0;
          animation: slideUpFade 0.6s cubic-bezier(0.16, 1, 0.3, 1) 0.1s forwards;
        }
        .animate-slide-up-2 {
          opacity: 0;
          animation: slideUpFade 0.6s cubic-bezier(0.16, 1, 0.3, 1) 0.2s forwards;
        }
        .animate-modal-backdrop { animation: modalFadeIn 0.2s ease-out forwards; }
        .animate-modal-card { animation: modalScaleUp 0.3s cubic-bezier(0.34, 1.56, 0.64, 1) forwards; }
      `}</style>

      {/* Top Header Navigation */}
      <div className="px-6 pt-10 pb-4 flex items-center justify-between animate-slide-up-1">
        <button
          onClick={() => navigate("/home")}
          className="w-11 h-11 rounded-full border border-gray-200 bg-white flex items-center justify-center text-gray-700 hover:bg-gray-50 active:scale-95 transition-all shrink-0 shadow-sm"
        >
          <ArrowLeft size={18} />
        </button>

        <span className="font-extrabold uppercase tracking-widest text-[11px] text-blue-600 bg-blue-50/80 px-4 py-2 rounded-full border border-blue-100 shrink-0">
          {brandName}
        </span>

        <button
          onClick={() => setIsFav(!isFav)}
          className="w-11 h-11 rounded-full border border-gray-200 bg-white flex items-center justify-center text-gray-600 active:scale-95 transition-all shrink-0 shadow-sm"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill={isFav ? "#FFD700" : "none"}
            stroke={isFav ? "#FFD700" : "currentColor"}
            strokeWidth="2.5"
            className={isFav ? "text-amber-500" : "text-gray-400"}
          >
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
          </svg>
        </button>
      </div>

      {/* 3D Turntable Car Preview Container */}
      <div className="relative flex flex-col items-center justify-center pt-4 pb-14 overflow-hidden animate-slide-up-1">
        {/* Turntable circle boundary */}
        <div className="absolute bottom-12 w-[82%] aspect-[4.8/1] rounded-full border border-gray-200 bg-gradient-to-b from-gray-100/50 to-transparent shadow-[0_15px_30px_rgba(0,0,0,0.03)]"></div>

        {/* Embla Slider */}
        <div className="relative z-10 w-full" ref={emblaRef}>
          <div className="flex">
            {images.map((img, idx) => (
              <div key={idx} className="flex-[0_0_100%] min-w-0 flex justify-center px-6">
                <img
                  src={img}
                  alt={`${car.model} - ${idx + 1}`}
                  className="max-h-52 object-contain drop-shadow-[0_15px_25px_rgba(0,0,0,0.1)] hover:scale-[1.03] transition-transform duration-300"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Swipe Button Overlay */}
        {images.length > 1 && (
          <button
            onClick={scrollNext}
            className="absolute bottom-8 z-20 w-8 h-8 rounded-full bg-white text-gray-800 border border-gray-200 flex items-center justify-center shadow-md active:scale-90 transition-transform"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="4 9 1 12 4 15" />
              <polyline points="20 9 23 12 20 15" />
              <line x1="1" y1="12" x2="23" y2="12" />
            </svg>
          </button>
        )}
      </div>

      {/* Info Details Section */}
      <div className="px-6 py-2 animate-slide-up-2">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1 pr-4">
            <h1 className="text-2xl font-black text-gray-800 leading-tight mb-1">{car.model}</h1>
            <p className="text-xs text-gray-400 font-semibold">{car.unitName}</p>
          </div>
          <div className="flex items-center gap-1 bg-amber-50 border border-amber-100/70 px-2.5 py-1 rounded-full shrink-0">
            <span className="text-amber-500 text-xs">★</span>
            <span className="text-xs font-bold text-amber-700">{getMockRating(car.id)}</span>
          </div>
        </div>

        {/* 3 Circular Spec Metrics */}
        <div className="grid grid-cols-3 gap-2 py-5 border-y border-gray-150 my-6">
          {/* Speed Column */}
          <div className="flex flex-col items-center text-center border-r border-gray-150">
            <div className="w-12 h-12 rounded-full border border-gray-200 bg-white flex items-center justify-center text-gray-500 mb-2 shadow-sm">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2a10 10 0 0 0-10 10c0 2 .5 3.9 1.4 5.6L12 12l8.6 5.6c.9-1.7 1.4-3.6 1.4-5.6A10 10 0 0 0 12 2z" />
              </svg>
            </div>
            <span className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Kecepatan Maks</span>
            <span className="text-xs font-extrabold text-gray-800 mt-1">{carSpecs.speed}</span>
          </div>

          {/* Engine Column */}
          <div className="flex flex-col items-center text-center border-r border-gray-150">
            <div className="w-12 h-12 rounded-full border border-gray-200 bg-white flex items-center justify-center text-gray-500 mb-2 shadow-sm">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="7" width="20" height="10" rx="2" />
                <line x1="12" y1="17" x2="12" y2="19" />
                <line x1="8" y1="12" x2="16" y2="12" />
                <line x1="12" y1="7" x2="12" y2="5" />
              </svg>
            </div>
            <span className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Mesin</span>
            <span className="text-xs font-extrabold text-gray-800 mt-1">{carSpecs.engine}</span>
          </div>

          {/* Ability Column */}
          <div className="flex flex-col items-center text-center">
            <div className="w-12 h-12 rounded-full border border-gray-200 bg-white flex items-center justify-center text-gray-500 mb-2 shadow-sm">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            </div>
            <span className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Kapasitas</span>
            <span className="text-xs font-extrabold text-gray-800 mt-1">{carSpecs.ability}</span>
          </div>
        </div>

        {/* Description */}
        <div className="mb-6">
          <h3 className="font-extrabold text-gray-700 text-xs uppercase tracking-wider mb-2">Deskripsi</h3>
          <p className="text-xs text-gray-500 leading-relaxed">
            {car.description || "Tidak ada deskripsi tersedia untuk kendaraan ini."}
          </p>
        </div>

        {/* Technical specifications */}
        <div className="bg-white border border-gray-150 rounded-[1.8rem] p-5 mb-8 shadow-sm">
          <h3 className="font-extrabold text-gray-700 text-xs uppercase tracking-wider mb-3">Detail Tambahan</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center pb-2.5 border-b border-gray-100">
              <span className="text-xs text-gray-400 font-medium">Nomor Plat</span>
              <span className="text-xs font-extrabold text-blue-600">{car.licensePlate}</span>
            </div>
            <div className="flex justify-between items-center pb-2.5 border-b border-gray-100">
              <span className="text-xs text-gray-400 font-medium">Warna</span>
              <span className="text-xs font-bold text-gray-800">{car.color}</span>
            </div>
            <div className="flex justify-between items-center pb-2.5 border-b border-gray-100">
              <span className="text-xs text-gray-400 font-medium">Kondisi</span>
              <span className="text-xs font-bold text-gray-800">{car.condition}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-gray-400 font-medium">Kategori</span>
              <span className="text-xs font-bold text-gray-800">{car.category}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Light Bottom Bar */}
      <div className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white/95 backdrop-blur-xl border-t border-gray-100 shadow-[0_-8px_30px_rgba(0,0,0,0.06)] rounded-t-[2rem] p-5 pb-8 z-40">
        <div className="flex flex-col gap-4 max-w-md mx-auto">
          <div className="flex justify-between items-end">
            <div className="flex flex-col">
              <span className="text-[10px] text-gray-400 uppercase tracking-wider font-bold">Harga sewa</span>
              <span className="text-lg font-black text-gray-800 mt-1">
                Rp {car.dailyPrice.toLocaleString("id-ID")}
              </span>
            </div>
            <span className="text-xs text-gray-400 font-bold mb-0.5">/ Hari</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => window.open('https://wa.me/6285774080153', '_blank')}
              className="w-12 h-12 rounded-2xl border border-gray-200 bg-white flex items-center justify-center text-green-600 shadow-sm active:scale-95 transition-transform"
              title="Hubungi Admin"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
            </button>

            <button
              onClick={handleBookNow}
              disabled={!car.available}
              className="flex-1 bg-primary hover:bg-blue-700 disabled:bg-gray-250 disabled:text-gray-400 text-white font-extrabold py-3.5 rounded-2xl text-sm transition-colors text-center active-scale shadow-md"
            >
              {car.available ? "Pesan sekarang" : "Tidak Tersedia"}
            </button>
          </div>
        </div>
      </div>

      {/* Custom App-Native Login Confirmation Modal */}
      {showLoginConfirm && (
        <div className="fixed inset-0 z-50 flex flex-col items-center overflow-y-auto p-4 bg-black/60 backdrop-blur-sm animate-modal-backdrop">
          <div className="bg-white w-full max-w-sm rounded-[2rem] overflow-hidden shadow-2xl p-6 border border-gray-100 animate-modal-card text-center my-auto">
            <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                <polyline points="10 17 15 12 10 7" />
                <line x1="15" y1="12" x2="3" y2="12" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Perlu Login</h3>
            <p className="text-sm text-gray-500 leading-relaxed mb-6">
              Anda harus login terlebih dahulu untuk melakukan booking. Login sekarang?
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowLoginConfirm(false)}
                className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-3.5 rounded-2xl font-bold text-sm transition-all active-scale"
              >
                Batal
              </button>
              <button
                onClick={() => {
                  setShowLoginConfirm(false);
                  navigate("/login", { state: { returnTo: `/checkout/${id}` } });
                }}
                className="flex-1 bg-primary text-white py-3.5 rounded-2xl font-bold text-sm transition-all shadow-lg shadow-blue-500/20 active-scale"
              >
                Login
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
