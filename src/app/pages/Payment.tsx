import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  CreditCard,
  Building2,
  CheckCircle,
  Loader2,
  AlertCircle,
  Calendar,
  MapPin,
  Store,
  Upload,
  Info,
  QrCode,
} from "lucide-react";
import { useApp } from "../context/AppContext";

export function Payment() {
  const navigate = useNavigate();
  const location = useLocation();
  const { createRental, checkAvailability, selectedShowroom } = useApp();

  const bookingData = (location.state as any)?.bookingData;

  // "cash" or "qris"
  const [paymentCategory, setPaymentCategory] = useState<"cash" | "qris">("cash");
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Delivery
  const [deliveryMethod, setDeliveryMethod] = useState<"pickup" | "delivery">("pickup");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [deliveryAddressError, setDeliveryAddressError] = useState<string | null>(null);

  // QRIS screen
  const [showQrisScreen, setShowQrisScreen] = useState(false);

  // Proof upload
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreview, setProofPreview] = useState<string | null>(null);
  const [uploadingProof, setUploadingProof] = useState(false);

  if (!bookingData) return null;

  const { car, startDate, endDate, duration, totalCost } = bookingData;

  // ── helpers ──────────────────────────────────────────────────────────────
  const playSuccessSound = () => {
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const playTone = (freq: number, start: number, dur: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
        gain.gain.setValueAtTime(0.08, ctx.currentTime + start);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + start);
        osc.stop(ctx.currentTime + start + dur);
      };
      playTone(523.25, 0, 0.15);
      playTone(659.25, 0.1, 0.15);
      playTone(783.99, 0.2, 0.15);
      playTone(1046.5, 0.3, 0.3);
    } catch (_) {}
  };

  const validateDelivery = (): boolean => {
    if (paymentCategory === "qris" && deliveryMethod === "delivery" && deliveryAddress.trim().length < 10) {
      setDeliveryAddressError("Mohon isi alamat tujuan pengiriman yang lengkap (minimal 10 karakter).");
      return false;
    }
    setDeliveryAddressError(null);
    return true;
  };

  // ── handlers ─────────────────────────────────────────────────────────────

  // Cash: langsung buat rental
  const handleCashSubmit = async () => {
    setError(null);
    if (!validateDelivery()) return;

    const isAvailable = checkAvailability(car.id, startDate, endDate);
    if (!isAvailable) {
      setError("Maaf, mobil ini sudah dibooking untuk tanggal tersebut. Silakan pilih tanggal lain.");
      return;
    }

    setIsProcessing(true);
    try {
      playSuccessSound();
      const rentalId = await createRental({
        carId: car.id,
        carModel: car.model,
        carUnit: car.unitName,
        startDate,
        endDate,
        duration,
        totalCost,
        paymentMethod: "cash",
        imageUrl: car.imageUrl,
        driverLicense: bookingData.driverLicense,
        idNumber: bookingData.idNumber,
        fotoKtp: bookingData.fotoKtp,
        fotoSim: bookingData.fotoSim,
      });
      if (rentalId) {
        navigate("/payment-success", {
          state: {
            rentalId,
            car: car.model,
            startDate,
            endDate,
            totalCost,
            paymentMethod: "cash",
            paymentStatus: "pending",
            deliveryMethod,
            deliveryAddress: null,
            selectedShowroom,
          },
        });
      } else throw new Error("Gagal membuat pemesanan rental.");
    } catch (e: any) {
      setError(e.message);
    } finally {
      setIsProcessing(false);
    }
  };

  // QRIS: buka layar QR
  const handleShowQris = () => {
    setError(null);
    if (!validateDelivery()) return;

    const isAvailable = checkAvailability(car.id, startDate, endDate);
    if (!isAvailable) {
      setError("Maaf, mobil ini sudah dibooking untuk tanggal tersebut. Silakan pilih tanggal lain.");
      return;
    }
    setShowQrisScreen(true);
  };

  // Ubah file bukti
  const handleProofFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProofFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setProofPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  // Upload bukti & buat rental
  const handleProofUpload = async () => {
    if (!proofFile) {
      setError("Silakan pilih file bukti pembayaran terlebih dahulu.");
      return;
    }
    setError(null);
    setUploadingProof(true);
    try {
      playSuccessSound();
      const rentalId = await createRental({
        carId: car.id,
        carModel: car.model,
        carUnit: car.unitName,
        startDate,
        endDate,
        duration,
        totalCost,
        paymentMethod: "transfer",
        paymentStatus: "pending",
        paymentProof: proofPreview || undefined,
        imageUrl: car.imageUrl,
        driverLicense: bookingData.driverLicense,
        idNumber: bookingData.idNumber,
        fotoKtp: bookingData.fotoKtp,
        fotoSim: bookingData.fotoSim,
      });
      if (rentalId) {
        navigate("/payment-success", {
          state: {
            rentalId,
            car: car.model,
            startDate,
            endDate,
            totalCost,
            paymentMethod: "QRIS",
            paymentStatus: "pending",
            deliveryMethod,
            deliveryAddress: deliveryMethod === "delivery" ? deliveryAddress : null,
            selectedShowroom,
          },
        });
      } else throw new Error("Gagal membuat pemesanan rental.");
    } catch (e: any) {
      setError(e.message);
    } finally {
      setUploadingProof(false);
    }
  };

  // ── render ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-muted pb-24 animate-fade-in">
      <style>{`
        @keyframes pageFadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUpFade { from { opacity: 0; transform: translateY(15px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fade-in { animation: pageFadeIn 0.35s ease-out forwards; }
        .animate-slide-up { animation: slideUpFade 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
      `}</style>

      {/* Header */}
      <div className="bg-primary text-white px-6 py-5 flex items-center gap-4 shadow-md">
        <button
          onClick={() => {
            if (showQrisScreen) {
              if (confirm("Batal membayar dan kembali ke pilihan metode pembayaran?")) {
                setShowQrisScreen(false);
              }
            } else {
              navigate(-1);
            }
          }}
          className="p-1 hover:bg-white/10 rounded-lg transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-lg font-bold leading-none mb-0.5">
            {showQrisScreen ? "Scan & Bayar QRIS" : "Pembayaran"}
          </h1>
          <p className="text-xs text-white/80">
            {showQrisScreen ? "Scan QR lalu unggah bukti pembayaran" : "Pilih metode pembayaran"}
          </p>
        </div>
      </div>

      <div className="px-5 py-6 max-w-md mx-auto space-y-4 animate-slide-up">
        {/* Error banner */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-start gap-3">
            <AlertCircle className="text-red-500 flex-shrink-0 mt-0.5" size={20} />
            <div className="flex-1">
              <p className="text-sm font-semibold text-red-900 mb-0.5">Terjadi Kendala</p>
              <p className="text-xs text-red-700">{error}</p>
            </div>
          </div>
        )}

        {/* ════════════════════════════════
            LAYAR QRIS
        ════════════════════════════════ */}
        {showQrisScreen ? (
          <div className="space-y-4 animate-fade-in">

            {/* QR Card */}
            <div className="bg-white rounded-3xl shadow-lg border border-gray-100 overflow-hidden">
              <div className="bg-gradient-to-r from-blue-700 to-blue-800 p-5 text-white text-center">
                <p className="text-[10px] text-white/80 uppercase tracking-widest font-bold mb-1">Transfer via</p>
                <h3 className="font-extrabold text-xl flex items-center justify-center gap-2">
                  <QrCode size={22} />
                  QRIS
                </h3>
                <p className="text-xs text-white/70 mt-1">Satu QR untuk semua aplikasi</p>
              </div>

              <div className="p-6 flex flex-col items-center gap-4">
                {/* Gambar QRIS */}
                <div className="bg-white border-2 border-gray-100 rounded-2xl p-2 shadow-inner">
                  <img
                    src="/images/qris.jpg"
                    alt="QRIS Sewa Mobil Yuk"
                    className="w-64 h-auto object-contain rounded-xl"
                  />
                </div>

                <p className="text-xs text-gray-500 text-center leading-relaxed">
                  Buka aplikasi <strong>mobile banking / e-wallet</strong> Anda,<br />
                  pilih <strong>Scan QR / QRIS</strong>, lalu arahkan ke kode di atas.
                </p>

                {/* Total */}
                <div className="w-full bg-blue-50 border border-blue-100 rounded-2xl px-5 py-3 flex justify-between items-center">
                  <span className="text-xs font-bold text-gray-600">Total Pembayaran</span>
                  <span className="text-primary font-black text-lg">
                    Rp {totalCost.toLocaleString("id-ID")}
                  </span>
                </div>
              </div>
            </div>

            {/* Ringkasan booking */}
            <div className="bg-white rounded-3xl shadow-md border border-gray-100 p-4">
              <p className="text-[10px] text-muted-foreground font-extrabold tracking-widest mb-3">RINGKASAN SEWA</p>
              <div className="flex gap-4 mb-3">
                <img src={car.imageUrl} alt={car.model} className="w-16 h-16 object-cover rounded-2xl shadow-sm border border-gray-100" />
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-sm text-gray-800 leading-tight mb-0.5">{car.model}</h3>
                  <p className="text-[11px] text-muted-foreground mb-1">{car.unitName}</p>
                  <div className="flex items-center gap-1 text-[10px] text-gray-500 font-semibold">
                    <Calendar size={11} className="text-primary" />
                    {new Date(startDate).toLocaleDateString("id-ID", { day: "numeric", month: "short" })} –{" "}
                    {new Date(endDate).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}
                    <span className="ml-1">({duration} hari)</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Upload bukti */}
            <div className="bg-white rounded-3xl shadow-md border border-gray-100 p-5 space-y-4">
              <h3 className="font-extrabold text-gray-800 text-sm flex items-center gap-2">
                <Upload size={18} className="text-primary" />
                Unggah Bukti Pembayaran
              </h3>

              <div className="border-2 border-dashed border-gray-200 rounded-2xl p-4 text-center cursor-pointer hover:border-primary/40 transition-colors relative">
                <input
                  type="file"
                  accept="image/jpg,image/jpeg,image/png,image/webp"
                  onChange={handleProofFileChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                {proofPreview ? (
                  <img src={proofPreview} alt="Bukti" className="max-h-48 object-contain rounded-xl mx-auto" />
                ) : (
                  <div className="py-6 flex flex-col items-center gap-2 text-gray-400">
                    <Upload size={32} />
                    <p className="text-xs font-semibold">Klik untuk pilih foto bukti transfer</p>
                    <p className="text-[10px]">JPG, PNG, WEBP — maks 2 MB</p>
                  </div>
                )}
              </div>

              {proofPreview && (
                <p className="text-[11px] text-green-600 font-semibold flex items-center gap-1">
                  <CheckCircle size={13} /> Foto dipilih. Klik tombol di bawah untuk mengirim.
                </p>
              )}

              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex gap-2">
                <Info size={14} className="text-amber-500 shrink-0 mt-0.5" />
                <p className="text-[10px] text-amber-700 leading-relaxed">
                  Pastikan nominal pembayaran sesuai. Booking akan diverifikasi admin setelah bukti diterima.
                </p>
              </div>

              <button
                onClick={handleProofUpload}
                disabled={uploadingProof || !proofFile}
                className="w-full bg-primary hover:bg-blue-700 active:scale-[0.99] text-white py-4 rounded-2xl font-bold text-sm transition-all shadow-md disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
              >
                {uploadingProof ? (
                  <>
                    <Loader2 className="animate-spin" size={20} />
                    Mengirim Bukti...
                  </>
                ) : (
                  <>
                    <Upload size={18} />
                    Kirim Bukti Pembayaran
                  </>
                )}
              </button>

              <button
                onClick={() => setShowQrisScreen(false)}
                className="w-full bg-gray-100 hover:bg-gray-200 text-gray-600 py-3 rounded-2xl text-xs font-bold transition-all cursor-pointer"
              >
                Kembali
              </button>
            </div>
          </div>

        ) : (
          /* ════════════════════════════════
              FORM PILIH METODE PEMBAYARAN
          ════════════════════════════════ */
          <div className="space-y-4">

            {/* Ringkasan sewa */}
            <div className="bg-white rounded-3xl shadow-md border border-gray-100 p-4">
              <p className="text-[10px] text-muted-foreground font-extrabold tracking-widest mb-3">RINGKASAN SEWA</p>
              <div className="flex gap-4 mb-4">
                <img src={car.imageUrl} alt={car.model} className="w-20 h-20 object-cover rounded-2xl shadow-sm border border-gray-100" />
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-sm text-gray-800 leading-tight mb-0.5">{car.model}</h3>
                  <p className="text-[11px] text-muted-foreground mb-2">{car.unitName}</p>
                  <div className="flex items-center gap-1 text-[10px] text-gray-500 font-semibold mb-1">
                    <Calendar size={12} className="text-primary" />
                    {new Date(startDate).toLocaleDateString("id-ID", { day: "numeric", month: "short" })} –{" "}
                    {new Date(endDate).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}
                  </div>
                  <p className="text-[10px] text-gray-500 font-semibold">{duration} Hari Sewa</p>
                </div>
              </div>
              <div className="border-t border-gray-100 pt-3 flex justify-between items-center">
                <span className="text-xs font-bold text-gray-600">Total Pembayaran</span>
                <span className="text-primary font-black text-lg">
                  Rp {totalCost.toLocaleString("id-ID")}
                </span>
              </div>
            </div>

            {/* Cara Pengambilan Unit — hanya muncul untuk QRIS */}
            {paymentCategory === "qris" && (
              <div className="bg-white rounded-3xl shadow-md border border-gray-100 p-5 space-y-4">
                <h3 className="font-extrabold text-gray-800 text-sm tracking-wide flex items-center gap-2">
                  <MapPin size={18} className="text-primary" />
                  Cara Pengambilan Unit
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => { setDeliveryMethod("pickup"); setDeliveryAddressError(null); }}
                    className={`relative flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                      deliveryMethod === "pickup" ? "border-primary bg-blue-50" : "border-gray-150 bg-white hover:border-gray-300"
                    }`}
                  >
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${deliveryMethod === "pickup" ? "bg-primary" : "bg-gray-100"}`}>
                      <Store size={22} className={deliveryMethod === "pickup" ? "text-white" : "text-gray-400"} />
                    </div>
                    <div className="text-center">
                      <p className={`text-xs font-extrabold leading-tight ${deliveryMethod === "pickup" ? "text-primary" : "text-gray-700"}`}>Ambil di Dealer</p>
                      <p className="text-[9px] text-gray-400 mt-0.5 leading-tight">Datang ke showroom kami</p>
                    </div>
                    {deliveryMethod === "pickup" && (
                      <div className="absolute top-2 right-2 w-5 h-5 bg-primary rounded-full flex items-center justify-center">
                        <CheckCircle size={12} className="text-white" />
                      </div>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeliveryMethod("delivery")}
                    className={`relative flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                      deliveryMethod === "delivery" ? "border-primary bg-blue-50" : "border-gray-150 bg-white hover:border-gray-300"
                    }`}
                  >
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${deliveryMethod === "delivery" ? "bg-primary" : "bg-gray-100"}`}>
                      <MapPin size={22} className={deliveryMethod === "delivery" ? "text-white" : "text-gray-400"} />
                    </div>
                    <div className="text-center">
                      <p className={`text-xs font-extrabold leading-tight ${deliveryMethod === "delivery" ? "text-primary" : "text-gray-700"}`}>Antar ke Lokasi</p>
                      <p className="text-[9px] text-gray-400 mt-0.5 leading-tight">Unit diantar ke alamat Anda</p>
                    </div>
                    {deliveryMethod === "delivery" && (
                      <div className="absolute top-2 right-2 w-5 h-5 bg-primary rounded-full flex items-center justify-center">
                        <CheckCircle size={12} className="text-white" />
                      </div>
                    )}
                  </button>
                </div>

                {deliveryMethod === "delivery" && (
                  <div className="animate-slide-up space-y-2">
                    <label className="text-xs font-bold text-gray-700 flex items-center gap-1">
                      <MapPin size={12} className="text-primary" />
                      Alamat Tujuan Pengantaran
                    </label>
                    <textarea
                      value={deliveryAddress}
                      onChange={(e) => { setDeliveryAddress(e.target.value); setDeliveryAddressError(null); }}
                      placeholder="Contoh: Jl. Raya Karawang No. 5, RT 02/RW 03, Kel. Karawang Kulon, Kec. Karawang Barat, Karawang 41315"
                      rows={3}
                      className={`w-full text-xs rounded-2xl border px-4 py-3 resize-none focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all leading-relaxed ${
                        deliveryAddressError ? "border-red-300 bg-red-50" : "border-gray-200 bg-gray-50 focus:border-primary"
                      }`}
                    />
                    {deliveryAddressError && (
                      <p className="text-[10px] text-red-500 font-semibold flex items-center gap-1">
                        <AlertCircle size={10} /> {deliveryAddressError}
                      </p>
                    )}
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex gap-2">
                      <Info size={14} className="text-amber-500 shrink-0 mt-0.5" />
                      <p className="text-[10px] text-amber-700 leading-relaxed">
                        Biaya pengantaran akan dikonfirmasi oleh admin setelah booking disetujui.
                      </p>
                    </div>
                  </div>
                )}

                {deliveryMethod === "pickup" && (
                  <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 flex gap-3">
                    <Store size={18} className="text-primary shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-primary">Lokasi Pengambilan Unit</p>
                      <p className="text-[11px] font-extrabold text-gray-800 leading-normal">{selectedShowroom.name}</p>
                      <p className="text-[10px] text-gray-600 leading-relaxed">{selectedShowroom.address}</p>
                      <p className="text-[10px] text-primary/80 leading-normal pt-1.5">
                        Silakan datang ke showroom di atas dengan membawa <strong>KTP &amp; SIM asli</strong> untuk verifikasi fisik.
                      </p>
                      <div className="pt-2">
                        <a
                          href={selectedShowroom.mapUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[10px] font-black text-blue-600 hover:underline bg-white border border-blue-200 px-3 py-1.5 rounded-lg shadow-sm"
                        >
                          Buka di Google Maps ↗
                        </a>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Pilih Tipe Pembayaran */}
            <div className="bg-white rounded-3xl shadow-md border border-gray-100 p-4">
              <h3 className="font-extrabold text-gray-800 text-sm tracking-wide mb-3 flex items-center gap-2">
                <CreditCard size={18} className="text-primary" />
                Pilih Metode Pembayaran
              </h3>
              <div className="bg-gray-100 p-1 rounded-2xl flex items-center border border-gray-150">
                <button
                  type="button"
                  onClick={() => { setPaymentCategory("cash"); setDeliveryMethod("pickup"); setDeliveryAddressError(null); }}
                  className={`flex-1 text-center py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                    paymentCategory === "cash" ? "bg-primary text-white shadow-sm" : "text-gray-450 hover:text-gray-700"
                  }`}
                >
                  Cash (Tunai)
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentCategory("qris")}
                  className={`flex-1 text-center py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                    paymentCategory === "qris" ? "bg-primary text-white shadow-sm" : "text-gray-450 hover:text-gray-700"
                  }`}
                >
                  Transfer (QRIS)
                </button>
              </div>
            </div>

            {/* ── CASH SECTION ── */}
            {paymentCategory === "cash" ? (
              <div className="space-y-4 animate-fade-in">
                <div className="bg-white rounded-3xl shadow-md border border-gray-100 p-5 space-y-4">
                  <div className="flex items-center gap-3 text-primary">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
                      <Building2 size={20} />
                    </div>
                    <div>
                      <h4 className="font-extrabold text-sm text-gray-800">Bayar Tunai di Tempat</h4>
                      <p className="text-[10px] text-muted-foreground font-semibold">Bayar cash saat mengambil mobil</p>
                    </div>
                  </div>
                  <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 text-xs text-gray-700 leading-relaxed space-y-1.5">
                    <p>Anda memilih metode pembayaran <strong className="text-primary">CASH</strong>.</p>
                    <p>Silakan lakukan pelunasan langsung saat mengambil unit kendaraan di showroom:</p>
                    <div className="bg-white/80 p-2.5 rounded-xl border border-blue-200 mt-1 space-y-0.5">
                      <p className="font-extrabold text-gray-800 text-[11px]">{selectedShowroom.name}</p>
                      <p className="text-[10px] text-gray-500 leading-tight">{selectedShowroom.address}</p>
                    </div>
                    <p className="pt-1">Harap pastikan Anda membawa <strong>KTP dan SIM asli</strong> untuk verifikasi fisik oleh admin.</p>
                  </div>
                </div>

                <button
                  onClick={handleCashSubmit}
                  disabled={isProcessing}
                  className="w-full bg-primary hover:bg-blue-700 active:scale-[0.99] text-white py-4 rounded-2xl font-bold text-base transition-all shadow-md disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="animate-spin" size={20} />
                      Membuat Transaksi...
                    </>
                  ) : (
                    `Konfirmasi Booking (Cash) • Rp ${totalCost.toLocaleString("id-ID")}`
                  )}
                </button>
              </div>

            ) : (
              /* ── QRIS SECTION ── */
              <div className="space-y-4 animate-fade-in">
                <div className="bg-white rounded-3xl shadow-md border border-gray-100 p-5 flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-blue-50 flex items-center justify-center border border-blue-100 shrink-0">
                    <QrCode size={32} className="text-primary" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-sm text-gray-800">Bayar via QRIS</h4>
                    <p className="text-[11px] text-gray-500 leading-relaxed mt-0.5">
                      Scan QR Code menggunakan aplikasi mobile banking atau e-wallet apapun yang mendukung QRIS.
                    </p>
                  </div>
                </div>

                <div className="bg-blue-50/70 border border-blue-100 rounded-2xl p-4 flex gap-3">
                  <CheckCircle className="text-primary shrink-0 mt-0.5" size={18} />
                  <div>
                    <p className="text-xs font-bold text-primary leading-tight mb-0.5">Pembayaran Aman</p>
                    <p className="text-[10px] text-primary/80 leading-relaxed">
                      Didukung oleh <strong>GPN (Gerbang Pembayaran Nasional)</strong>. Diterima oleh semua bank &amp; e-wallet berlogo QRIS.
                    </p>
                  </div>
                </div>

                <button
                  onClick={handleShowQris}
                  disabled={isProcessing}
                  className="w-full bg-primary hover:bg-blue-700 active:scale-[0.99] text-white py-4 rounded-2xl font-bold text-base transition-all shadow-md disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="animate-spin" size={20} />
                      Memproses...
                    </>
                  ) : (
                    <>
                      <QrCode size={20} />
                      Tampilkan QR Code • Rp {totalCost.toLocaleString("id-ID")}
                    </>
                  )}
                </button>
              </div>
            )}

          </div>
        )}
      </div>
    </div>
  );
}