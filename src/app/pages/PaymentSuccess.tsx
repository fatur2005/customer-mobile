import { useNavigate, useLocation } from "react-router-dom";

// Remove duplicate canvas block (lines 83-131) that was extraneous code.
import { CheckCircle, Download, Calendar, MapPin, Store } from "lucide-react";

export function PaymentSuccess() {
  const navigate = useNavigate();
  const location = useLocation();
  const data = (location.state as any) || {};

  const { rentalId, car, startDate, endDate, totalCost, paymentMethod, paymentStatus, deliveryMethod, deliveryAddress, selectedShowroom } = data;

  const pm = paymentMethod?.toUpperCase();
  const isQrMethod = pm === 'QRIS' || pm === 'GOPAY' || pm === 'TRANSFER';
  const isVaMethod = pm === 'BCA_VA' || pm === 'BNI_VA' || pm === 'BRI_VA';
  const isCash = pm === 'CASH';
  const isDelivery = deliveryMethod === 'delivery';

  // Generate a PNG image of the ticket and trigger download
  const downloadTicketImage = () => {
    const canvas = document.createElement('canvas');
    const width = 400;
    const height = 700;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let headerTitle = 'Sewa Mobil Yuk';
    let headerBg = '#004085'; // Default blue

    if (pm === 'QRIS' || pm === 'TRANSFER') {
    headerTitle = 'QRIS';
    headerBg = '#df2329'; // QRIS standard red
  } else if (pm === 'GOPAY') {
    headerTitle = 'GoPay';
    headerBg = '#00880A'; // GoPay green
  } else if (pm === 'BCA_VA') {
    headerTitle = 'Bank BCA';
    headerBg = '#004085'; // BCA Blue
  } else if (pm === 'BNI_VA') {
    headerTitle = 'Bank BNI';
    headerBg = '#f26522'; // BNI Orange
  } else if (pm === 'BRI_VA') {
    headerTitle = 'Bank BRI';
    headerBg = '#00529c'; // BRI Blue
  } else if (isCash) {
    headerTitle = 'Tunai / Cash';
    headerBg = '#0d9488'; // Teal
  }

  // White background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  // Outer border
  ctx.strokeStyle = '#cccccc';
  ctx.lineWidth = 2;
  ctx.strokeRect(5, 5, width - 10, height - 10);

  // Header with bank branding
  ctx.fillStyle = headerBg;
  ctx.fillRect(0, 0, width, 80);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(headerTitle, width / 2, 38);
  ctx.font = '14px Arial';
  ctx.fillText('E‑Ticket', width / 2, 62);

  // Receipt details
  ctx.fillStyle = '#000000';
  ctx.font = '16px Arial';
  ctx.textAlign = 'left';
  const startX = 20;
  let y = 110;
  const lines = [
    `ID Sewa: ${rentalId}`,
    `Mobil: ${car}`,
    `Periode: ${new Date(startDate).toLocaleDateString('id-ID')} - ${new Date(endDate).toLocaleDateString('id-ID')}`,
    `Total: Rp ${totalCost?.toLocaleString('id-ID')}`,
    `Metode: ${paymentMethod}`,
    deliveryMethod === 'delivery' ? `Alamat: ${deliveryAddress}` : `Showroom: ${selectedShowroom?.name || 'Karawang (Pusat)'}`,
    `Tanggal: ${new Date().toLocaleDateString('id-ID')} ${new Date().toLocaleTimeString('id-ID')}`,
  ];
  lines.forEach(line => {
    ctx.fillText(line, startX, y);
    y += 30;
  });

  // Footer separator line
  ctx.strokeStyle = headerBg;
  ctx.beginPath();
  ctx.moveTo(startX, y);
  ctx.lineTo(width - startX, y);
  ctx.stroke();
  y += 20;

  // Footer note
  ctx.fillStyle = '#555555';
  ctx.font = '12px Arial';
  ctx.fillText('Terima kasih telah menggunakan layanan kami', startX, y);

  // Export to PNG and trigger download
  canvas.toBlob(blob => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `e-ticket-${rentalId}.png`;
    a.click();
    URL.revokeObjectURL(url);
  }, 'image/png');
};

  return (
    <div className="min-h-screen bg-muted flex flex-col items-center w-full overflow-y-auto px-6 py-12 animate-fade-in">
      <style>{`
        @keyframes pageFadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUpFade { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes popIn { from { opacity: 0; transform: scale(0.85); } to { opacity: 1; transform: scale(1); } }
        .animate-fade-in { animation: pageFadeIn 0.4s ease-out forwards; }
        .animate-slide-up-1 { opacity: 0; animation: slideUpFade 0.5s cubic-bezier(0.16, 1, 0.3, 1) 0.1s forwards; }
        .animate-slide-up-2 { opacity: 0; animation: slideUpFade 0.5s cubic-bezier(0.16, 1, 0.3, 1) 0.25s forwards; }
        .animate-pop-in { opacity: 0; animation: popIn 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275) 0.1s forwards; }
      `}</style>
      <div className="max-w-md w-full my-auto">
        <div className="bg-card rounded-2xl shadow-lg overflow-hidden animate-pop-in">
          <div className="bg-gradient-to-br from-green-500 to-green-600 p-8 text-center">
            <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="text-green-500" size={48} />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">
              {isQrMethod
                ? 'Menunggu Verifikasi!' 
                : isCash
                ? 'Pemesanan Berhasil!'
                : 'Pembayaran Berhasil!'}
            </h2>
            <p className="text-green-50">
              {isQrMethod
                ? 'Selesaikan pembayaran via QR/GoPay untuk konfirmasi' 
                : isCash
                ? 'Silakan bayar tunai saat mengambil unit'
                : 'Booking Anda telah dikonfirmasi dan sedang diproses'}
            </p>
          </div>

          <div className="p-6 space-y-4 animate-slide-up-2">
            <div className="bg-muted rounded-xl p-4">
              <div className="flex justify-between items-center mb-3">
                <span className="text-sm text-muted-foreground">ID Booking</span>
                <span className="font-mono font-bold text-primary">{rentalId}</span>
              </div>
              <div className="flex justify-between items-center mb-3">
                <span className="text-sm text-muted-foreground">Status</span>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold text-white ${
                  isQrMethod || paymentStatus === 'pending' || isCash
                    ? 'bg-amber-500'
                    : 'bg-blue-500'
                }`}>
                  {isQrMethod || paymentStatus === 'pending' || isCash ? 'Pending' : 'Dipesan'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Pembayaran</span>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  isQrMethod || paymentStatus === 'pending'
                    ? 'bg-amber-100 text-amber-700'
                    : isCash
                    ? 'bg-blue-100 text-blue-700'
                    : isVaMethod
                    ? 'bg-green-100 text-green-700'
                    : 'bg-green-100 text-green-700'
                }`}>
                  {isQrMethod || paymentStatus === 'pending' 
                    ? 'Menunggu Pembayaran' 
                    : isCash
                    ? 'Bayar di Tempat'
                    : 'Lunas'}
                </span>
              </div>
            </div>

            <div className="border-t border-border pt-4">
              <h3 className="font-bold mb-3">Detail Rental</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Mobil</span>
                  <span className="font-semibold text-right">{car}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Periode</span>
                  <span className="font-semibold text-right">
                    {new Date(startDate).toLocaleDateString('id-ID')} - {new Date(endDate).toLocaleDateString('id-ID')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total Bayar</span>
                  <span className="font-bold text-primary text-base">
                    Rp {totalCost?.toLocaleString('id-ID')}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-blue-50 border border-primary/20 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <Calendar className="text-primary flex-shrink-0 mt-0.5" size={20} />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-primary mb-1">
                    {isQrMethod
                      ? 'Instruksi Pembayaran QR' 
                      : isCash
                      ? 'Pembayaran Cash'
                      : isVaMethod
                      ? 'Booking Terkonfirmasi'
                      : 'Langkah Selanjutnya'}
                  </p>
                  <p className="text-xs text-primary/80">
                    {isQrMethod
                      ? `Selesaikan pembayaran melalui ${pm === 'GOPAY' ? 'aplikasi Gojek' : 'aplikasi apapun yang support QRIS'}. Status akan diperbarui otomatis setelah pembayaran berhasil.`
                      : isCash
                      ? `Silakan datang ke showroom ${selectedShowroom?.name || 'Karawang'} untuk mengambil unit mobil Anda dengan membawa dokumen asli KTP & SIM, serta melakukan pelunasan secara cash.`
                      : isVaMethod
                      ? `Reservasi Anda berhasil dibuat! Datang ke showroom ${selectedShowroom?.name || 'Karawang'} pada tanggal mulai sewa dengan membawa SIM dan KTP asli. Pembayaran telah tercatat.`
                      : `Silakan datang ke showroom ${selectedShowroom?.name || 'Karawang'} pada tanggal mulai sewa dengan membawa SIM dan KTP asli.`}
                  </p>
                </div>
              </div>
            </div>

            {/* Cara Pengambilan Unit */}
            <div className={`rounded-xl p-4 border ${isDelivery ? 'bg-amber-50 border-amber-200' : 'bg-green-50 border-green-200'}`}>
              <div className="flex items-start gap-3">
                {isDelivery
                  ? <MapPin className="text-amber-500 flex-shrink-0 mt-0.5" size={20} />
                  : <Store className="text-green-600 flex-shrink-0 mt-0.5" size={20} />
                }
                <div className="flex-1">
                  <p className={`text-sm font-bold mb-1 ${isDelivery ? 'text-amber-700' : 'text-green-700'}`}>
                    {isDelivery ? 'Unit Diantar ke Lokasi Anda' : 'Ambil Unit di Dealer'}
                  </p>
                  {isDelivery ? (
                    <div>
                      <p className="text-xs text-amber-700/80 mb-1">Alamat pengantaran:</p>
                      <p className="text-xs font-semibold text-amber-800 bg-amber-100 rounded-lg px-3 py-2 leading-relaxed">
                        {deliveryAddress || '-'}
                      </p>
                      <p className="text-[10px] text-amber-600 mt-2 leading-relaxed">
                        Admin akan menghubungi Anda untuk konfirmasi biaya pengantaran dan estimasi waktu tiba.
                      </p>
                    </div>
                  ) : (
                    <div className="text-xs text-green-700/80 leading-relaxed space-y-1.5">
                      <p>Silakan datang ke showroom pilihan Anda untuk serah terima unit kendaraan:</p>
                      <div className="bg-green-100/50 p-2.5 rounded-xl border border-green-200 mt-1 space-y-0.5">
                        <p className="font-extrabold text-green-950 text-[11px]">{selectedShowroom?.name || 'Showroom Karawang (Pusat)'}</p>
                        <p className="text-[10px] text-green-800 leading-tight">{selectedShowroom?.address || 'Jl. Raya Kampus UBP Karawang No. 12'}</p>
                      </div>
                      <p className="pt-1">Membawa <strong>KTP & SIM asli</strong>. Unit sudah siap untuk diambil.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-3 pt-4">
              {!isCash && (
                <button onClick={downloadTicketImage} className="w-full bg-muted text-foreground py-3 rounded-xl font-medium hover:bg-accent transition-colors flex items-center justify-center gap-2">
                  <Download size={20} />
                  Unduh E-Tiket
                </button>
              )}
              <button
                onClick={() => navigate('/home/bookings')}
                className="w-full bg-primary text-white py-3 rounded-xl font-semibold hover:bg-blue-700 transition-colors"
              >
                Lihat Booking Saya
              </button>
              <button
                onClick={() => navigate('/home')}
                className="w-full text-primary py-3 rounded-xl font-medium hover:bg-primary/5 transition-colors"
              >
                Kembali ke Beranda
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
