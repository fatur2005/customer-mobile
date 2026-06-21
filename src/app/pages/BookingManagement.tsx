import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { Calendar, Clock, CheckCircle, CalendarCheck, User, X } from "lucide-react";
import { toast } from "sonner";

export function BookingManagement() {
  const navigate = useNavigate();
  const { getUserRentals, completeRental, cancelRental, cars, refreshData } = useApp();
  const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
  const [activeTab, setActiveTab] = useState<'active' | 'history'>('active');
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [rentalToCancel, setRentalToCancel] = useState<string | null>(null);

  const initiateCancelRental = (rentalId: string) => {
    setRentalToCancel(rentalId);
    setShowConfirmModal(true);
  };

  useEffect(() => {
    if (isLoggedIn) {
      refreshData().catch(err => console.error("Failed to refresh app data on bookings mount:", err));
    }
  }, [isLoggedIn]);

  const handleLogin = () => {
    navigate("/login", { state: { returnTo: "/home/bookings" } });
  };

  const userRentals = getUserRentals();
  const activeRentals = userRentals.filter(r => r.status === 'booked' || r.status === 'ongoing' || r.status === 'pending' || r.status === 'confirmed');
  const completedRentals = userRentals.filter(r => r.status === 'completed' || r.status === 'cancelled' || r.status === 'rejected');

  const handleCompleteRental = (rentalId: string) => {
    if (confirm('Selesaikan rental ini?')) {
      completeRental(rentalId);
    }
  };

  const handleCancelRental = async (rentalId: string) => {
    if (confirm('Apakah Anda yakin ingin membatalkan booking ini?')) {
      const success = await cancelRental(rentalId);
      if (success) {
        toast.success('Booking berhasil dibatalkan.');
      } else {
        toast.error('Gagal membatalkan booking. Silakan coba lagi.');
      }
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-amber-500';
      case 'booked': return 'bg-primary';
      case 'confirmed': return 'bg-emerald-500';
      case 'ongoing': return 'bg-primary';
      case 'completed': return 'bg-primary';
      case 'cancelled': return 'bg-red-500';
      case 'rejected': return 'bg-red-600';
      default: return 'bg-gray-500';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'pending': return 'Menunggu Verifikasi';
      case 'booked': return 'Dipesan';
      case 'confirmed': return 'Dikonfirmasi';
      case 'ongoing': return 'Sedang Berjalan';
      case 'completed': return 'Selesai';
      case 'cancelled': return 'Dibatalkan';
      case 'rejected': return 'Ditolak';
      default: return 'Unknown';
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-muted flex flex-col animate-fade-in">
        {/* Header */}
        <div className="bg-primary text-white px-5 pt-8 pb-6 rounded-b-[2rem] shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-56 h-56 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3"></div>
          <div className="relative z-10 flex items-center justify-between">
            <h1 className="font-bold text-base tracking-wide">Booking Saya</h1>
          </div>
        </div>

        <div className="px-6 py-8 flex-1 flex items-center justify-center">
          <div className="bg-white rounded-2xl shadow-md p-8 text-center max-w-sm w-full animate-slide-up-1">
            <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
              <User className="text-muted-foreground" size={48} />
            </div>
            <h3 className="text-xl font-semibold mb-2">Belum Login</h3>
            <p className="text-muted-foreground text-sm mb-6">Login untuk melihat dan mengelola booking rental Anda</p>
            <button onClick={handleLogin} className="w-full bg-primary text-white py-3 rounded-xl font-medium hover:bg-blue-700 transition-colors active-scale">
              Login Sekarang
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted animate-fade-in">
      <style>{`
        @keyframes pageFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideUpFade {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes slideInLeft {
          from { transform: translateX(-100%); }
          to { transform: translateX(0); }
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
      `}</style>

      {/* Header */}
      <div className="bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-900 text-white px-6 pt-12 pb-16 rounded-b-[2.5rem] shadow-[0_10px_40px_-10px_rgba(29,78,216,0.5)] relative overflow-hidden animate-slide-up-1">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-blue-400/20 rounded-full blur-2xl translate-y-1/3 -translate-x-1/4"></div>

        <div className="relative z-10 flex flex-col items-center justify-center text-center">
          <h1 className="font-extrabold text-2xl tracking-wide mb-2">Booking Saya</h1>
          <p className="text-white/80 text-sm font-medium">Kelola perjalanan aktif dan riwayat sewa Anda</p>
        </div>
      </div>

      {/* Main Content */}
      <div className="px-5 py-0 max-w-4xl mx-auto -mt-10 relative z-20 animate-slide-up-2">
        {/* iOS Style Segmented Control Tabs */}
        <div className="bg-white/50 backdrop-blur-md p-1.5 rounded-2xl shadow-sm flex mb-6 border border-white/60">
          <button
            onClick={() => setActiveTab('active')}
            className={`flex-1 py-2.5 rounded-xl text-center text-sm font-bold transition-all duration-300 ${activeTab === 'active' ? 'bg-white text-blue-700 shadow-md transform scale-100' : 'text-gray-500 hover:text-gray-700 scale-95'}`}
          >
            Perjalanan Aktif
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`flex-1 py-2.5 rounded-xl text-center text-sm font-bold transition-all duration-300 ${activeTab === 'history' ? 'bg-white text-blue-700 shadow-md transform scale-100' : 'text-gray-500 hover:text-gray-700 scale-95'}`}
          >
            Riwayat Sewa
          </button>
        </div>

        {/* Content */}
        <div className="space-y-4">
          {activeTab === 'active' ? (
            activeRentals.length === 0 ? (
              <div className="text-center text-muted-foreground py-16">
                <CalendarCheck className="mx-auto text-gray-300 mb-3" size={56} />
                <p className="font-semibold">Tidak ada booking aktif</p>
                <button
                  onClick={() => navigate('/home')}
                  className="mt-4 bg-primary text-white px-6 py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-700 transition"
                >
                  Sewa Mobil Sekarang
                </button>
              </div>
            ) : (
              activeRentals.map(rental => {
                const matchedCar = cars.find(c => c.id === rental.carId);
                const displayImage = rental.imageUrl || matchedCar?.imageUrl || 'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?w=800&q=80';
                return (
                  <div key={rental.id} className="bg-white rounded-[1.5rem] p-5 shadow-[0_8px_24px_rgba(0,0,0,0.04)] border border-gray-100 mb-4 transition-transform hover:scale-[1.01]">
                    <div className="flex items-start gap-4">
                      <img src={displayImage} alt={rental.carModel} className="w-24 h-24 object-cover rounded-xl shadow-sm" />
                      <div className="flex-1">
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="font-bold text-lg text-gray-800 leading-tight">{rental.carModel}</h3>
                            <p className="text-xs text-gray-500 font-medium">{rental.carUnit}</p>
                          </div>
                          <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${rental.status === 'ongoing' ? 'bg-blue-100 text-blue-700' :
                              rental.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                                rental.status === 'confirmed' ? 'bg-emerald-100 text-emerald-700' :
                                  'bg-orange-100 text-orange-700'
                            }`}>
                            {rental.status === 'confirmed' && <CheckCircle size={10} strokeWidth={3} className="inline mr-1" />}
                            {getStatusLabel(rental.status)}
                          </span>
                        </div>

                        <div className="mt-4 flex items-center gap-4">
                          <div className="flex items-center gap-1.5 text-xs text-gray-600 font-medium">
                            <Calendar className="text-blue-600" size={14} />
                            <span>{new Date(rental.startDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })} - {new Date(rental.endDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-xs text-gray-600 font-medium">
                            <Clock className="text-blue-600" size={14} />
                            <span>{rental.duration} Hari</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Ticket Dashed Line */}
                    <div className="relative my-4">
                      <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t-2 border-dashed border-gray-200"></div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">Total Pembayaran</p>
                        <span className="text-blue-700 font-extrabold text-lg">Rp {rental.totalCost.toLocaleString('id-ID')}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {rental.carId && (
                          <button
                            onClick={() => navigate(`/car/${rental.carId}`)}
                            className="border border-blue-200 bg-blue-50 text-blue-700 px-5 py-2.5 rounded-xl font-bold text-xs hover:bg-blue-100 active-scale transition-all"
                          >
                            Detail Mobil
                          </button>
                        )}
                        {(rental.status === 'booked' || rental.status === 'confirmed') && (
                          <button
                            onClick={() => initiateCancelRental(rental.id)}
                            className="bg-red-500 text-white px-5 py-2.5 rounded-xl font-bold text-xs shadow-lg shadow-red-500/30 hover:bg-red-600 active-scale transition-all"
                          >
                            Batalkan Booking
                          </button>
                        )}
                        {rental.status === 'pending' && (
                          <div className="flex items-center gap-2">
                            {rental.paymentProof && (
                              <span className="text-[10px] text-amber-600 font-bold bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
                                Bukti Terkirim
                              </span>
                            )}
                            <button
                              onClick={() => initiateCancelRental(rental.id)}
                              className="bg-red-150 text-red-500 hover:bg-red-200 border border-red-200 px-4 py-2 rounded-xl font-bold text-xs transition-all"
                            >
                              Batalkan
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )
          ) : (
            completedRentals.length === 0 ? (
              <div className="text-center text-muted-foreground py-16">
                <CheckCircle className="mx-auto text-gray-300 mb-3" size={56} />
                <p className="font-semibold">Belum ada riwayat rental</p>
              </div>
            ) : (
              completedRentals.map(rental => {
                const matchedCar = cars.find(c => c.id === rental.carId);
                const displayImage = rental.imageUrl || matchedCar?.imageUrl || 'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?w=800&q=80';
                return (
                  <div key={rental.id} className="bg-white rounded-[1.5rem] p-5 shadow-[0_8px_24px_rgba(0,0,0,0.04)] border border-gray-100 mb-4 opacity-80 hover:opacity-100 transition-opacity">
                    <div className="flex items-start gap-4">
                      <img src={displayImage} alt={rental.carModel} className="w-20 h-20 object-cover rounded-xl shadow-sm grayscale-[30%]" />
                      <div className="flex-1">
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="font-bold text-base text-gray-800 leading-tight">{rental.carModel}</h3>
                            <p className="text-xs text-gray-500 font-medium">{rental.carUnit}</p>
                          </div>
                          {rental.status === 'completed' ? (
                            <span className="px-3 py-1 rounded-full text-[10px] font-bold bg-green-50 text-green-600 flex items-center gap-1 border border-green-100 uppercase tracking-wider">
                              <CheckCircle size={10} strokeWidth={3} /> Selesai
                            </span>
                          ) : rental.status === 'rejected' ? (
                            <span className="px-3 py-1 rounded-full text-[10px] font-bold bg-red-50 text-red-600 flex items-center gap-1 border border-red-100 uppercase tracking-wider">
                              <X size={10} strokeWidth={3} /> Ditolak
                            </span>
                          ) : (
                            <span className="px-3 py-1 rounded-full text-[10px] font-bold bg-red-50 text-red-600 flex items-center gap-1 border border-red-100 uppercase tracking-wider">
                              <CheckCircle size={10} strokeWidth={3} /> Dibatalkan
                            </span>
                          )}
                        </div>

                        {rental.status === 'rejected' && rental.reason && (
                          <div className="mt-2 p-2.5 bg-red-50/50 border border-red-100/60 rounded-xl text-xs text-red-700 font-medium leading-relaxed">
                            <span className="font-bold">Alasan Ditolak:</span> {rental.reason}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="relative my-3">
                      <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t-2 border-dashed border-gray-200"></div>
                      </div>
                    </div>

                    <div className="flex justify-between items-end">
                      <div className="flex items-center gap-1.5 text-xs text-gray-500 font-medium">
                        <Calendar size={14} />
                        <span>{new Date(rental.startDate).toLocaleDateString('id-ID', { month: 'short', year: '2-digit' })} &bull; {rental.duration} Hari</span>
                      </div>
                      <div className="text-right flex items-center gap-2">
                        {rental.carId && (
                          <button
                            onClick={() => navigate(`/car/${rental.carId}`)}
                            className="border border-blue-200 bg-blue-50 text-blue-700 px-4 py-2 rounded-xl font-bold text-xs hover:bg-blue-100 active-scale transition-all"
                          >
                            Detail Mobil
                          </button>
                        )}
                        <span className="text-gray-800 font-bold text-sm">Rp {rental.totalCost.toLocaleString('id-ID')}</span>
                      </div>
                    </div>
                  </div>
                );
              })
            )
          )}
        </div>
      </div>

      {/* Custom Confirmation Modal */}
      {showConfirmModal && (
        <>
          {/* Backdrop */}
          <div className="fixed inset-0 bg-black/60 z-[90] backdrop-blur-sm animate-fade-in" onClick={() => setShowConfirmModal(false)} />

          {/* Modal Container */}
          <div className="fixed inset-0 z-[100] flex items-center justify-center pointer-events-none">
            {/* Modal Content */}
            <div className="bg-white rounded-[2rem] p-6 shadow-2xl max-w-sm w-[90%] border border-gray-100/80 pointer-events-auto text-left" style={{ animation: 'slideUpFade 0.3s cubic-bezier(0.16, 1, 0.3, 1)' }}>
              <div className="text-center">
                <div className="w-14 h-14 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-red-100">
                  <X className="text-red-500" size={24} strokeWidth={2.5} />
                </div>
                <h3 className="text-lg font-bold text-gray-800 mb-2">Batalkan Booking</h3>
                <p className="text-sm text-gray-500 mb-6 leading-relaxed">Apakah Anda yakin ingin membatalkan booking ini? Status reservasi akan diperbarui di database.</p>

                <div className="flex gap-3">
                  <button
                    onClick={() => setShowConfirmModal(false)}
                    className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs rounded-xl active-scale transition-all"
                  >
                    Kembali
                  </button>
                  <button
                    onClick={async () => {
                      if (rentalToCancel) {
                        setShowConfirmModal(false);
                        const result = await cancelRental(rentalToCancel);
                        if (result.success) {
                          toast.success('Booking berhasil dibatalkan.');
                        } else {
                          toast.error(`Gagal membatalkan booking: ${result.message || 'Silakan coba lagi.'}`);
                        }
                        setRentalToCancel(null);
                      }
                    }}
                    className="flex-1 py-3 bg-red-500 hover:bg-red-600 text-white font-bold text-xs rounded-xl shadow-lg shadow-red-500/20 active-scale transition-all"
                  >
                    Ya, Batalkan
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

    </div>
  );
}
