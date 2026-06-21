import { useState, useMemo, useEffect } from "react";
import { Search, Bell, X, Check, SlidersHorizontal, ArrowUpDown, User, ChevronDown, MapPin } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { carBrands } from "../data/brands";
import { useNotifications } from "../context/NotificationContext";
import { showrooms as localShowrooms, Showroom } from "../data/showrooms";

interface FilterState {
  category: string[];
  transmission: string[];
  fuel: string[];
  available: boolean | null;
  priceMin: number;
  priceMax: number;
  sortBy: string;
  brand: string | null;
}

const defaultFilter: FilterState = {
  category: [],
  transmission: [],
  fuel: [],
  available: null,
  priceMin: 0,
  priceMax: 3000000,
  sortBy: "default",
  brand: null,
};

const CATEGORIES = ["City Car", "MPV", "MPV Mewah", "SUV", "SUV Mewah", "Sedan", "Minibus", "Pickup"];
const TRANSMISSIONS = ["Manual", "Automatic"];
const FUELS = ["Bensin", "Diesel"];
const SORT_OPTIONS = [
  { value: "default", label: "Default" },
  { value: "price_asc", label: "Harga Termurah" },
  { value: "price_desc", label: "Harga Termahal" },
  { value: "name_asc", label: "Nama A–Z" },
  { value: "year_desc", label: "Tahun Terbaru" },
];

export function HomeEnhanced() {
  const navigate = useNavigate();
  const { cars, currentUser, selectedShowroom, setSelectedShowroom, refreshData } = useApp();
  const { unreadCount } = useNotifications();
  const [searchQuery, setSearchQuery] = useState("");
  const [showShowroomModal, setShowShowroomModal] = useState(false);
  const [filter, setFilter] = useState<FilterState>(defaultFilter);
  const [tempFilter, setTempFilter] = useState<FilterState>(defaultFilter);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [avatarLoadError, setAvatarLoadError] = useState(false);
  const [apiShowrooms, setApiShowrooms] = useState<Showroom[]>(localShowrooms);

  const isLoggedIn = localStorage.getItem("isLoggedIn") === "true";

  useEffect(() => {
    setAvatarLoadError(false);
  }, [currentUser]);

  useEffect(() => {
    refreshData().catch(err => console.error("Failed to refresh app data on catalog mount:", err));
  }, []);

  // Fetch branches from API
  useEffect(() => {
    const fetchBranches = async () => {
      try {
        const res = await fetch('https://sewamobilyuk-api.exponic.site/api/branches', {
          headers: { 'Accept': 'application/json' }
        });
        if (res.ok) {
          const json = await res.json();
          if (json.data && Array.isArray(json.data) && json.data.length > 0) {
            const mapped: Showroom[] = json.data
              .filter((b: any) => b.is_active === 1)
              .map((b: any) => ({
                id: b.id.toString(),
                name: b.branch_name
                  .replace(/^cabang\s*/i, '')
                  .replace(/^(\w)/, (c: string) => c.toUpperCase()),
                city: b.city,
                address: `${b.address}, ${b.city}`,
                phone: '0812-3456-7890',
                mapUrl: `https://maps.google.com/?q=${b.latitude},${b.longitude}`,
                latitude: b.latitude,
                longitude: b.longitude,
                serviceRadius: b.service_radius,
              }));
            setApiShowrooms(mapped);
          }
        }
      } catch (e) {
        // fallback to local showrooms data
        setApiShowrooms(localShowrooms);
      }
    };
    fetchBranches();
  }, []);

  // Count active filters
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filter.category.length > 0) count++;
    if (filter.transmission.length > 0) count++;
    if (filter.fuel.length > 0) count++;
    if (filter.available !== null) count++;
    if (filter.priceMin > 0 || filter.priceMax < 3000000) count++;
    if (filter.sortBy !== "default") count++;
    if (filter.brand !== null) count++;
    return count;
  }, [filter]);

  const filteredCars = useMemo(() => {
    let result = cars.filter((car) => {
      const searchLower = searchQuery.toLowerCase();
      const matchesSearch =
        car.model.toLowerCase().includes(searchLower) ||
        car.unitName.toLowerCase().includes(searchLower) ||
        car.licensePlate.toLowerCase().includes(searchLower) ||
        car.transmission.toLowerCase().includes(searchLower) ||
        car.fuel.toLowerCase().includes(searchLower);
      const matchesBrand = !filter.brand || car.model.toLowerCase().includes(filter.brand.toLowerCase());
      const matchesCategory = filter.category.length === 0 || filter.category.includes(car.category);
      const matchesTransmission = filter.transmission.length === 0 || filter.transmission.includes(car.transmission);
      const matchesFuel = filter.fuel.length === 0 || filter.fuel.includes(car.fuel);
      const matchesAvailable = filter.available === null || car.available === filter.available;
      const matchesPrice = car.dailyPrice >= filter.priceMin && car.dailyPrice <= filter.priceMax;

      return (
        matchesSearch &&
        matchesBrand &&
        matchesCategory &&
        matchesTransmission &&
        matchesFuel &&
        matchesAvailable &&
        matchesPrice
      );
    });

    // Sort
    switch (filter.sortBy) {
      case "price_asc":
        result = [...result].sort((a, b) => a.dailyPrice - b.dailyPrice);
        break;
      case "price_desc":
        result = [...result].sort((a, b) => b.dailyPrice - a.dailyPrice);
        break;
      case "name_asc":
        result = [...result].sort((a, b) => a.model.localeCompare(b.model));
        break;
      case "year_desc":
        result = [...result].sort((a, b) => b.year - a.year);
        break;
    }
    return result;
  }, [cars, searchQuery, filter]);

  const isSearchOrFilterActive = useMemo(() => {
    return searchQuery !== "" || activeFilterCount > 0;
  }, [searchQuery, activeFilterCount]);

  const popularList = useMemo(() => {
    // Prioritize Avanza and Alphard for popular list, then fall back to others
    const selectedModels = ["avanza", "alphard", "civic", "xpander", "pajero"];
    const popular = cars.filter((car) =>
      selectedModels.some((modelName) => car.model.toLowerCase().includes(modelName))
    );
    return popular.length > 0 ? popular.slice(0, 4) : cars.slice(0, 4);
  }, [cars]);

  const recommendationList = useMemo(() => {
    const popularIds = new Set(popularList.map((c) => c.id));
    return cars.filter((car) => !popularIds.has(car.id));
  }, [cars, popularList]);




  const openFilter = () => {
    setTempFilter({ ...filter });
    setShowFilterModal(true);
  };

  const applyFilter = () => {
    setFilter({ ...tempFilter });
    setShowFilterModal(false);
  };

  const resetFilter = () => {
    setTempFilter({ ...defaultFilter });
  };

  const toggleArray = (arr: string[], value: string): string[] =>
    arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value];

  const ChipButton = ({
    active,
    label,
    onClick,
  }: { active: boolean; label: string; onClick: () => void }) => (
    <button
      onClick={onClick}
      className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-medium border transition-all ${active
          ? "bg-primary text-white border-primary"
          : "bg-white text-gray-600 border-gray-200"
        }`}
    >
      {active && <Check size={12} />}
      {label}
    </button>
  );

  return (
    <div className="min-h-screen bg-[#F8F9FC] animate-fade-in pb-24 overflow-x-hidden">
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
        .animate-slide-up-2 {
          opacity: 0;
          animation: slideUpFade 0.5s cubic-bezier(0.16, 1, 0.3, 1) 0.2s forwards;
        }
        .scrollbar-none::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-none {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        @keyframes bannerPan {
          0% { transform: translate3d(0, 0, 0); }
          50% { transform: translate3d(calc(-100% + 100vw - 48px), 0, 0); }
          100% { transform: translate3d(0, 0, 0); }
        }
        .animate-banner-pan {
          animation: bannerPan 25s ease-in-out infinite;
        }
      `}</style>

      {/* Header Container */}
      <div className="bg-[#1C6CF2] text-white px-6 pt-12 pb-8 rounded-b-[2rem] shadow-[0_8px_30px_rgb(28,108,242,0.15)] relative overflow-hidden animate-slide-up-1">
        {/* Top Header Row */}
        <div className="relative z-10 flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div onClick={() => navigate('/home/profile')} className="w-12 h-12 bg-white/20 hover:bg-white/30 transition-colors cursor-pointer rounded-full flex items-center justify-center border border-white/20 shadow-lg overflow-hidden shrink-0">
              {isLoggedIn && currentUser && currentUser.avatar && !avatarLoadError ? (
                <img
                  src={currentUser.avatar}
                  alt="User Avatar"
                  className="w-full h-full object-cover"
                  onError={() => setAvatarLoadError(true)}
                />
              ) : isLoggedIn && currentUser ? (
                <div className="w-full h-full bg-white/10 text-white font-extrabold text-sm flex items-center justify-center uppercase">
                  {currentUser.name ? currentUser.name.charAt(0) : "U"}
                </div>
              ) : (
                <User size={22} className="text-white/80" />
              )}
            </div>
            <div>
              <h2 className="font-bold text-base leading-tight">
                Halo, {isLoggedIn && currentUser ? currentUser.name.split(" ")[0] : "Tamu"}!
              </h2>
              <p className="text-white/80 text-[11px] font-medium tracking-wide mt-0.5">Apa yang ingin Anda cari?</p>
            </div>
          </div>
          <button
            onClick={() => navigate('/notifications')}
            className="w-10 h-10 bg-white/10 hover:bg-white/20 transition-colors backdrop-blur-md rounded-full flex items-center justify-center border border-white/10 shadow-sm active-scale shrink-0 relative"
          >
            <Bell size={18} className="text-white" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 bg-red-500 text-white text-[8px] font-black min-w-[14px] h-[14px] rounded-full flex items-center justify-center border border-[#1C6CF2] shadow-sm px-0.5">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
        </div>

        {/* Search & Filter Bar */}
        <div className="relative z-10 bg-white rounded-full pl-4 pr-2 py-1.5 flex items-center border border-gray-100 shadow-md">
          <div className="text-gray-400 mr-2 shrink-0">
            <Search size={18} />
          </div>
          <div className="flex-1 flex flex-col justify-center">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari mobil sewaan terdekat"
              className="w-full bg-transparent text-gray-800 focus:outline-none placeholder:text-gray-400 font-semibold text-xs h-8"
            />
          </div>

          <button
            onClick={openFilter}
            className="w-8 h-8 text-gray-500 hover:text-blue-600 rounded-full hover:bg-gray-100 flex items-center justify-center transition-colors shrink-0 relative"
          >
            <SlidersHorizontal size={16} />
            {activeFilterCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center border border-white shadow-sm animate-pulse">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Showroom Location Pill */}
      <div className="px-6 -mt-4 relative z-30 animate-slide-up-2">
        <button
          onClick={() => setShowShowroomModal(true)}
          className="w-full bg-white hover:bg-gray-50 border border-gray-100 rounded-2xl py-3 px-4 shadow-md flex items-center justify-between text-xs transition-all active-scale"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-blue-50 rounded-xl flex items-center justify-center shrink-0">
              <MapPin size={15} className="text-blue-600" />
            </div>
            <div className="text-left">
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Lokasi Showroom</p>
              <p className="text-gray-800 font-extrabold text-xs">{selectedShowroom.name} — {(selectedShowroom as any).city || selectedShowroom.address}</p>
            </div>
          </div>
          <span className="text-blue-600 font-bold text-xs flex items-center gap-1">
            Ubah <ChevronDown size={14} />
          </span>
        </button>
      </div>

      {/* Conditional Home Feed / Search View */}
      {isSearchOrFilterActive ? (
        <div className="px-6 py-6 animate-slide-up-2">
          {/* Active filters display */}
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-extrabold text-gray-800 text-base">Hasil Pencarian</h2>
            <span className="text-xs text-gray-500 font-semibold">{filteredCars.length} unit</span>
          </div>

          {activeFilterCount > 0 && (
            <div className="mb-4 flex flex-wrap items-center gap-1.5">
              {filter.brand && (
                <span className="px-3 py-1 bg-primary/10 text-primary rounded-full text-xs font-semibold flex items-center gap-1.5">
                  {filter.brand}
                  <button onClick={() => setFilter((f) => ({ ...f, brand: null }))} className="hover:bg-primary/20 rounded-full">
                    <X size={10} />
                  </button>
                </span>
              )}
              {filter.category.map((c) => (
                <span key={c} className="px-3 py-1 bg-primary/10 text-primary rounded-full text-xs font-semibold flex items-center gap-1.5">
                  {c}
                  <button onClick={() => setFilter((f) => ({ ...f, category: f.category.filter((x) => x !== c) }))} className="hover:bg-primary/20 rounded-full">
                    <X size={10} />
                  </button>
                </span>
              ))}
              {filter.transmission.map((t) => (
                <span key={t} className="px-3 py-1 bg-primary/10 text-primary rounded-full text-xs font-semibold flex items-center gap-1.5">
                  {t}
                  <button onClick={() => setFilter((f) => ({ ...f, transmission: f.transmission.filter((x) => x !== t) }))} className="hover:bg-primary/20 rounded-full">
                    <X size={10} />
                  </button>
                </span>
              ))}
              {filter.fuel.map((fu) => (
                <span key={fu} className="px-3 py-1 bg-primary/10 text-primary rounded-full text-xs font-semibold flex items-center gap-1.5">
                  {fu}
                  <button onClick={() => setFilter((f) => ({ ...f, fuel: f.fuel.filter((x) => x !== fu) }))} className="hover:bg-primary/20 rounded-full">
                    <X size={10} />
                  </button>
                </span>
              ))}
              {filter.available !== null && (
                <span className="px-3 py-1 bg-primary/10 text-primary rounded-full text-xs font-semibold flex items-center gap-1.5">
                  {filter.available ? "Tersedia" : "Tidak Tersedia"}
                  <button onClick={() => setFilter((f) => ({ ...f, available: null }))} className="hover:bg-primary/20 rounded-full">
                    <X size={10} />
                  </button>
                </span>
              )}
              {filter.sortBy !== "default" && (
                <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-semibold flex items-center gap-1.5">
                  <ArrowUpDown size={10} />
                  {SORT_OPTIONS.find((s) => s.value === filter.sortBy)?.label}
                  <button onClick={() => setFilter((f) => ({ ...f, sortBy: "default" }))} className="hover:bg-blue-200 rounded-full">
                    <X size={10} />
                  </button>
                </span>
              )}
              {/* No rentalType chips */}
            </div>
          )}

          {filteredCars.length === 0 ? (
            <div className="text-center py-16 text-gray-400 bg-white rounded-3xl border border-gray-100 p-6 shadow-sm mt-4">
              <div className="text-5xl mb-3"></div>
              <p className="font-extrabold text-gray-800 text-base">Tidak ada mobil ditemukan</p>
              <p className="text-xs mt-1 text-gray-400">Coba ubah filter atau kata kunci pencarian</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              {filteredCars.map((car) => (
                <div
                  key={car.id}
                  onClick={() => navigate(`/car/${car.id}`)}
                  className="bg-white border border-gray-100 rounded-[2rem] p-3 shadow-[0_4px_20px_rgba(0,0,0,0.02)] relative cursor-pointer active-scale transition-all flex flex-col justify-between"
                >


                  <div className="h-28 flex items-center justify-center mt-3 p-1">
                    <img
                      src={car.imageUrl}
                      alt={car.model}
                      className="max-h-full max-w-full object-contain hover:scale-105 transition-transform"
                    />
                  </div>

                  <div>
                    <h3 className="font-extrabold text-gray-800 text-xs mt-2 truncate">{car.model}</h3>
                    <div className="flex items-center gap-2 text-gray-400 text-[9px] mt-1 mb-2.5">
                      <div className="flex items-center gap-0.5 shrink-0">
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-gray-400">
                          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                          <circle cx="9" cy="7" r="4" />
                        </svg>
                        <span>{car.seats} Kursi</span>
                      </div>
                      <div className="flex items-center gap-0.5 truncate">
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-gray-400">
                          <circle cx="12" cy="12" r="10" />
                          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                          <path d="M2 12h20" />
                        </svg>
                        <span className="truncate">Lepas Kunci</span>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-gray-50 pt-2 flex flex-col mt-auto">
                    <span className="text-gray-400 text-[8px] font-medium leading-none">Harga</span>
                    <span className="text-[#1C6CF2] font-black text-xs mt-1 leading-tight">
                      Rp {car.dailyPrice.toLocaleString("id-ID")}
                      <span className="text-gray-400 font-normal text-[8px]">/Hari</span>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="animate-slide-up-2">
          {/* 1. Auto-Panning Long Banner */}
          <div className="mt-6 px-6">
            <div className="relative overflow-hidden rounded-[1.8rem] h-28 shadow-sm border border-gray-100/60 bg-[#f7f9fb] flex items-center">
              <img
                src="/images/long_banner.png"
                alt="Sewa Mobil Yuk Banner"
                className="absolute top-0 left-0 h-full w-auto max-w-none animate-banner-pan"
              />
            </div>
          </div>

          {/* 2. Type of Car Rental Section Removed */}

          {/* 3. Popular Cars Section */}
          <div className="mt-8">
            <div className="flex items-center justify-between px-6 mb-4">
              <h2 className="font-extrabold text-gray-800 text-sm">Mobil Populer</h2>
              <button
                onClick={() => navigate("/home")}
                className="text-xs text-blue-600 font-bold hover:underline"
              >
                Lihat Semua
              </button>
            </div>

            <div className="flex gap-4 overflow-x-auto px-6 pb-4 scrollbar-none">
              {popularList.map((car) => (
                <div
                  key={car.id}
                  onClick={() => navigate(`/car/${car.id}`)}
                  className="min-w-[170px] w-[170px] bg-white border border-gray-100 rounded-[2rem] p-3 shadow-sm relative cursor-pointer active-scale transition-all flex flex-col justify-between"
                >


                  <div className="h-28 flex items-center justify-center mt-3 p-1">
                    <img
                      src={car.imageUrl}
                      alt={car.model}
                      className="max-h-full max-w-full object-contain hover:scale-105 transition-transform"
                    />
                  </div>

                  <div>
                    <h3 className="font-extrabold text-gray-800 text-xs mt-3 truncate">{car.model}</h3>
                    <div className="flex items-center gap-2 text-gray-400 text-[9px] mt-1 mb-2.5">
                      <div className="flex items-center gap-0.5 shrink-0">
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-gray-400">
                          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                          <circle cx="9" cy="7" r="4" />
                        </svg>
                        <span>{car.seats} Kursi</span>
                      </div>
                      <div className="flex items-center gap-0.5 truncate">
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-gray-400">
                          <circle cx="12" cy="12" r="10" />
                          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                          <path d="M2 12h20" />
                        </svg>
                        <span className="truncate">Lepas Kunci</span>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-gray-50 pt-2 flex flex-col">
                    <span className="text-gray-400 text-[8px] font-medium leading-none">Harga</span>
                    <span className="text-[#1C6CF2] font-black text-xs mt-1 leading-tight">
                      Rp {car.dailyPrice.toLocaleString("id-ID")}
                      <span className="text-gray-400 font-normal text-[8px]">/Hari</span>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 4. Recommendation Cars Section */}
          <div className="mt-6 px-6">
            <h2 className="font-extrabold text-gray-800 text-sm mb-4">Rekomendasi Mobil</h2>
            <div className="grid grid-cols-2 gap-4">
              {recommendationList.map((car) => (
                <div
                  key={car.id}
                  onClick={() => navigate(`/car/${car.id}`)}
                  className="bg-white border border-gray-100 rounded-[2rem] p-3 shadow-sm relative cursor-pointer active-scale transition-all flex flex-col justify-between"
                >


                  <div className="h-28 flex items-center justify-center mt-3 p-1">
                    <img
                      src={car.imageUrl}
                      alt={car.model}
                      className="max-h-full max-w-full object-contain hover:scale-105 transition-transform"
                    />
                  </div>

                  <div>
                    <h3 className="font-extrabold text-gray-800 text-xs mt-3 truncate">{car.model}</h3>
                    <div className="flex items-center gap-2 text-gray-400 text-[9px] mt-1 mb-2.5">
                      <div className="flex items-center gap-0.5 shrink-0">
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-gray-400">
                          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                          <circle cx="9" cy="7" r="4" />
                        </svg>
                        <span>{car.seats} Kursi</span>
                      </div>
                      <div className="flex items-center gap-0.5 truncate">
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-gray-400">
                          <circle cx="12" cy="12" r="10" />
                          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                          <path d="M2 12h20" />
                        </svg>
                        <span className="truncate">Lepas Kunci</span>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-gray-50 pt-2 flex flex-col">
                    <span className="text-gray-400 text-[8px] font-medium leading-none">Harga</span>
                    <span className="text-[#1C6CF2] font-black text-xs mt-1 leading-tight">
                      Rp {car.dailyPrice.toLocaleString("id-ID")}
                      <span className="text-gray-400 font-normal text-[8px]">/Hari</span>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Filter Modal (Top Sheet) */}
      {showFilterModal && (
        <>
          {/* Backdrop */}
          <div className="fixed inset-0 bg-black/50 z-[60] backdrop-blur-sm" onClick={() => setShowFilterModal(false)} />

          {/* Top Sheet */}
          <div
            className="fixed top-0 left-0 right-0 glass-modal rounded-b-[2.5rem] z-[60] max-h-[85vh] overflow-y-auto shadow-2xl bg-white/95 backdrop-blur-xl"
            style={{ animation: "slideDown 0.3s ease-out" }}
          >

            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <SlidersHorizontal size={18} className="text-blue-600" />
                <h3 className="font-extrabold text-base text-gray-800">Filter &amp; Urutkan</h3>
              </div>
              <button onClick={() => setShowFilterModal(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                <X size={18} className="text-gray-500" />
              </button>
            </div>

            <div className="px-6 py-4 space-y-6">
              {/* Sort */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <ArrowUpDown size={14} className="text-blue-600" />
                  <h4 className="font-bold text-xs text-gray-800">Urutkan</h4>
                </div>
                <div className="flex flex-wrap gap-2">
                  {SORT_OPTIONS.map((opt) => (
                    <ChipButton
                      key={opt.value}
                      label={opt.label}
                      active={tempFilter.sortBy === opt.value}
                      onClick={() => setTempFilter((f) => ({ ...f, sortBy: opt.value }))}
                    />
                  ))}
                </div>
              </div>

              {/* Brand Filter */}
              <div>
                <h4 className="font-bold text-xs text-gray-800 mb-3">Merek</h4>
                <div className="flex flex-wrap gap-2">
                  {carBrands.map((brand) => (
                    <ChipButton
                      key={brand.id}
                      label={brand.name}
                      active={tempFilter.brand === brand.name}
                      onClick={() =>
                        setTempFilter((f) => ({
                          ...f,
                          brand: f.brand === brand.name ? null : brand.name,
                        }))
                      }
                    />
                  ))}
                </div>
              </div>
              <div className="border-t border-gray-100" />

              {/* Ketersediaan */}
              <div>
                <h4 className="font-bold text-xs text-gray-800 mb-3">Ketersediaan</h4>
                <div className="flex gap-2">
                  <ChipButton label="Semua" active={tempFilter.available === null} onClick={() => setTempFilter((f) => ({ ...f, available: null }))} />
                  <ChipButton label="Tersedia" active={tempFilter.available === true} onClick={() => setTempFilter((f) => ({ ...f, available: true }))} />
                  <ChipButton
                    label="Tidak Tersedia"
                    active={tempFilter.available === false}
                    onClick={() => setTempFilter((f) => ({ ...f, available: false }))}
                  />
                </div>
              </div>

              <div className="border-t border-gray-100" />

              {/* Transmisi */}
              <div>
                <h4 className="font-bold text-xs text-gray-800 mb-3">Transmisi</h4>
                <div className="flex gap-2">
                  {TRANSMISSIONS.map((t) => (
                    <ChipButton
                      key={t}
                      label={t}
                      active={tempFilter.transmission.includes(t)}
                      onClick={() => setTempFilter((f) => ({ ...f, transmission: toggleArray(f.transmission, t) }))}
                    />
                  ))}
                </div>
              </div>

              <div className="border-t border-gray-100" />

              {/* Bahan Bakar */}
              <div>
                <h4 className="font-bold text-xs text-gray-800 mb-3">Bahan Bakar</h4>
                <div className="flex gap-2">
                  {FUELS.map((fu) => (
                    <ChipButton
                      key={fu}
                      label={fu}
                      active={tempFilter.fuel.includes(fu)}
                      onClick={() => setTempFilter((f) => ({ ...f, fuel: toggleArray(f.fuel, fu) }))}
                    />
                  ))}
                </div>
              </div>

              <div className="border-t border-gray-100" />

              {/* Harga */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-bold text-xs text-gray-800">Rentang Harga/hari</h4>
                  <span className="text-xs text-blue-600 font-extrabold">
                    Rp {tempFilter.priceMin.toLocaleString("id-ID")} – Rp {tempFilter.priceMax.toLocaleString("id-ID")}
                  </span>
                </div>
                <div className="space-y-3">
                  <div>
                    <label className="text-[10px] text-gray-500 mb-1 block font-medium">Harga Minimum</label>
                    <input
                      type="range"
                      min={0}
                      max={3000000}
                      step={50000}
                      value={tempFilter.priceMin}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (val <= tempFilter.priceMax) setTempFilter((f) => ({ ...f, priceMin: val }));
                      }}
                      className="w-full accent-[#1C6CF2]"
                    />
                    <div className="flex justify-between text-[10px] text-gray-400 mt-1">
                      <span>Rp 0</span>
                      <span>Rp 3.000.000</span>
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] text-gray-500 mb-1 block font-medium">Harga Maksimum</label>
                    <input
                      type="range"
                      min={0}
                      max={3000000}
                      step={50000}
                      value={tempFilter.priceMax}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (val >= tempFilter.priceMin) setTempFilter((f) => ({ ...f, priceMax: val }));
                      }}
                      className="w-full accent-[#1C6CF2]"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="sticky bottom-0 bg-white/95 backdrop-blur-md p-4 border-t border-gray-100 flex gap-3 z-10 pb-safe">
              <button
                onClick={resetFilter}
                className="flex-1 py-3.5 font-bold text-xs text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-[1.2rem] transition-colors active-scale"
              >
                Reset
              </button>
              <button
                onClick={applyFilter}
                className="flex-1 py-3.5 font-extrabold text-xs text-white bg-blue-600 hover:bg-blue-700 rounded-[1.2rem] transition-colors shadow-lg shadow-blue-500/20 active-scale"
              >
                Terapkan Filter
              </button>
            </div>
            <div className="flex justify-center pb-3 pt-1">
              <div className="w-12 h-1.5 bg-gray-200 rounded-full" />
            </div>
          </div>
        </>
      )}

      {/* Showroom Selection Modal (Bottom Sheet style) */}
      {showShowroomModal && (
        <>
          {/* Backdrop — covers the whole screen including navbar area */}
          <div className="fixed inset-0 bg-black/50 z-[70] backdrop-blur-sm animate-fade-in" onClick={() => setShowShowroomModal(false)} />

          {/* Bottom Sheet — sits ABOVE the navbar (navbar ≈ 76px tall) */}
          <div
            className="fixed left-0 right-0 bg-white rounded-t-[2.5rem] z-[80] shadow-2xl flex flex-col"
            style={{
              bottom: "76px",
              maxHeight: "calc(100vh - 76px - 32px)",
              animation: "slideUpShowroom 0.3s cubic-bezier(0.16, 1, 0.3, 1)"
            }}
          >
            {/* Handle bar */}
            <div className="flex justify-center pt-3 pb-1 shrink-0">
              <div className="w-12 h-1.5 bg-gray-200 rounded-full" />
            </div>

            {/* Sticky Header — never scrolls away */}
            <div className="px-6 pt-3 pb-4 border-b border-gray-100 shrink-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-lg">🏢</span>
                  <h3 className="font-extrabold text-base text-gray-800">Pilih Lokasi Showroom</h3>
                </div>
                <button onClick={() => setShowShowroomModal(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                  <X size={18} className="text-gray-500" />
                </button>
              </div>
              <p className="text-[10px] text-gray-400 mt-2 font-medium">Pilih cabang terdekat untuk menentukan lokasi pengambilan & pengantaran unit.</p>
            </div>

            {/* Scrollable list — grows to fill remaining space */}
            <div className="flex-1 overflow-y-auto overscroll-contain px-6 py-4 space-y-3 pb-8">
              {apiShowrooms.map((showroom) => {
                const isSelected = selectedShowroom.id === showroom.id;
                return (
                  <div
                    key={showroom.id}
                    onClick={() => {
                      setSelectedShowroom(showroom);
                      setShowShowroomModal(false);
                    }}
                    className={`p-4 rounded-2xl border-2 transition-all cursor-pointer relative ${isSelected
                        ? "border-blue-600 bg-blue-50/40"
                        : "border-gray-100 bg-white hover:border-blue-200 hover:bg-blue-50/20"
                      }`}
                  >
                    <div className="flex justify-between items-start gap-3">
                      <div className="flex items-start gap-3 flex-1">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${isSelected ? 'bg-blue-600' : 'bg-gray-100'
                          }`}>
                          <MapPin size={16} className={isSelected ? 'text-white' : 'text-gray-500'} />
                        </div>
                        <div className="flex-1">
                          <h4 className={`font-extrabold text-xs ${isSelected ? "text-blue-600" : "text-gray-800"
                            }`}>
                            {showroom.name}
                          </h4>
                          <p className="text-[10px] text-gray-400 font-semibold mt-0.5">
                            {(showroom as any).city || showroom.address}
                          </p>
                          <p className="text-[10px] text-gray-500 mt-1 leading-relaxed">
                            {showroom.address}
                          </p>
                        </div>
                      </div>
                      {isSelected && (
                        <span className="w-5 h-5 bg-blue-600 rounded-full flex items-center justify-center text-white text-[10px] font-bold shrink-0">
                          ✓
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-dashed border-gray-100 text-[10px]">
                      <div className="flex items-center gap-3">
                        {(showroom as any).serviceRadius && (
                          <span className="text-gray-400 font-semibold">Radius {(showroom as any).serviceRadius} km</span>
                        )}
                      </div>
                      <a
                        href={showroom.mapUrl}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="text-blue-600 font-extrabold hover:underline flex items-center gap-0.5"
                      >
                        Lihat di Maps ↗
                      </a>
                    </div>
                  </div>
                );
              })}

              {/* Extra bottom spacer to clear the nav bar */}
              <div className="h-6" />
            </div>
          </div>
        </>
      )}

      <style>{`
        @keyframes slideDown {
          from { transform: translateY(-100%); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        @keyframes slideUpShowroom {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
