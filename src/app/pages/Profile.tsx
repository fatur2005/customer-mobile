import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { User, Mail, Phone, MapPin, Calendar, LogOut, Edit2, X, Camera, Trash2, Loader2, AlertTriangle, CheckCircle } from "lucide-react";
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

export function Profile() {
  const navigate = useNavigate();
  const { currentUser, logout, updateProfile, deleteAccount } = useApp();
  const [isEditing, setIsEditing] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const [avatarLoadError, setAvatarLoadError] = useState(false);
  const [previewLoadError, setPreviewLoadError] = useState(false);

  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmModalType, setConfirmModalType] = useState<"logout" | "delete" | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deletePasswordInput, setDeletePasswordInput] = useState("");
  const [deleteErrorMsg, setDeleteErrorMsg] = useState("");

  const [editForm, setEditForm] = useState({
    name: "",
    phone: "",
    address: "",
    avatar: "",
    fotoKtp: "",
    fotoSim: "",
  });

  const [isConvertingKtp, setIsConvertingKtp] = useState(false);
  const [isConvertingSim, setIsConvertingSim] = useState(false);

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
          setEditForm(prev => ({ ...prev, [type === 'ktp' ? 'fotoKtp' : 'fotoSim']: compressed }));
        } catch {
          setEditForm(prev => ({ ...prev, [type === 'ktp' ? 'fotoKtp' : 'fotoSim']: base64Data }));
        }
      };
      img.src = base64Data;
    } catch {
      setEditForm(prev => ({ ...prev, [type === 'ktp' ? 'fotoKtp' : 'fotoSim']: base64Data }));
    }
  };

  const handleDocChange = async (e: React.ChangeEvent<HTMLInputElement>, type: 'ktp' | 'sim') => {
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
  const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';

  const handleLogout = () => {
    setConfirmModalType("logout");
    setShowConfirmModal(true);
  };

  const handleDeleteAccount = async () => {
    setDeletePasswordInput("");
    setDeleteErrorMsg("");
    setConfirmModalType("delete");
    setShowConfirmModal(true);
  };

  const handleLogin = () => {
    navigate("/login", { state: { returnTo: "/home/profile" } });
  };

  const startEditing = () => {
    setPreviewLoadError(false);
    setEditForm({
      name: currentUser?.name || "",
      phone: currentUser?.phone || "",
      address: currentUser?.address || "",
      avatar: currentUser?.avatar || "",
      fotoKtp: currentUser?.fotoKtp || "",
      fotoSim: currentUser?.fotoSim || "",
    });
    setIsEditing(true);
  };

  const handleEditToggle = () => {
    if (isEditing) {
      setIsEditing(false);
    } else {
      startEditing();
    }
  };

  const handleSave = async () => {
    if (!editForm.name.trim()) {
      alert("Nama tidak boleh kosong.");
      return;
    }
    const success = await updateProfile(editForm);
    if (success) {
      setIsEditing(false);
      setAvatarLoadError(false);
      alert("Profil berhasil diperbarui.");
    } else {
      alert("Gagal memperbarui profil.");
    }
  };

  const compressAndSetAvatar = (base64Data: string) => {
    try {
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          const MAX_WIDTH = 250;
          const MAX_HEIGHT = 250;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx?.drawImage(img, 0, 0, width, height);
          const compressedBase64 = canvas.toDataURL("image/jpeg", 0.7);
          setEditForm(prev => ({ ...prev, avatar: compressedBase64 }));
        } catch (canvasErr) {
          console.warn("Canvas compression failed, keeping original base64:", canvasErr);
        }
      };
      img.src = base64Data;
    } catch (err) {
      console.warn("Compression setup failed:", err);
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setPreviewLoadError(false);
    const fileName = file.name.toLowerCase();
    const isHEIC = fileName.endsWith(".heic") || fileName.endsWith(".heif") || file.type === "image/heic" || file.type === "image/heif";

    if (isHEIC) {
      setIsConverting(true);
      try {
        const heic2any = await loadHeic2Any();
        const convertedBlob = await heic2any({
          blob: file,
          toType: "image/jpeg",
          quality: 0.7
        });
        
        const blobToRead = Array.isArray(convertedBlob) ? convertedBlob[0] : convertedBlob;
        const reader = new FileReader();
        reader.onload = (event) => {
          const base64 = event.target?.result as string;
          if (base64) {
            setEditForm(prev => ({ ...prev, avatar: base64 }));
            compressAndSetAvatar(base64);
          }
          setIsConverting(false);
        };
        reader.onerror = () => {
          setIsConverting(false);
          alert("Gagal membaca file hasil konversi.");
        };
        reader.readAsDataURL(blobToRead);
      } catch (err) {
        console.error("HEIC conversion error:", err);
        alert("Gagal memproses gambar HEIC. Silakan coba pilih file gambar lain.");
        setIsConverting(false);
      }
    } else {
      const reader = new FileReader();
      reader.onload = (event) => {
        const originalBase64 = event.target?.result as string;
        if (!originalBase64) return;
        setEditForm(prev => ({ ...prev, avatar: originalBase64 }));
        compressAndSetAvatar(originalBase64);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveAvatar = () => {
    setEditForm(prev => ({ ...prev, avatar: "" }));
    setPreviewLoadError(false);
  };




  const styles = `
    @keyframes pageFadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes slideUpFade { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes slideInLeft { from { transform: translateX(-100%); } to { transform: translateX(0); } }
    @keyframes modalFadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes modalScaleUp { from { transform: scale(0.9); opacity: 0; } to { transform: scale(1); opacity: 1; } }
    .animate-fade-in { animation: pageFadeIn 0.4s ease-out forwards; }
    .animate-slide-up-1 { opacity: 0; animation: slideUpFade 0.5s cubic-bezier(0.16, 1, 0.3, 1) 0.1s forwards; }
    .animate-slide-up-2 { opacity: 0; animation: slideUpFade 0.5s cubic-bezier(0.16, 1, 0.3, 1) 0.2s forwards; }
    .animate-modal-backdrop { animation: modalFadeIn 0.2s ease-out forwards; }
    .animate-modal-card { animation: modalScaleUp 0.3s cubic-bezier(0.34, 1.56, 0.64, 1) forwards; }
  `;

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-muted animate-fade-in">
        <style>{styles}</style>

        {/* Header */}
        <div className="bg-primary text-white px-5 pt-8 pb-6 rounded-b-[2rem] shadow-xl relative overflow-hidden animate-slide-up-1">
          <div className="absolute top-0 right-0 w-56 h-56 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3"></div>
          <div className="relative z-10 flex items-center justify-between">
            <h1 className="font-bold text-base tracking-wide">Profil</h1>
            <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center border border-white/20 text-white font-bold text-xs">?</div>
          </div>
        </div>

        <div className="px-6 py-8 animate-slide-up-1">
          <div className="bg-white rounded-2xl shadow-md p-8 text-center">
            <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
              <User className="text-muted-foreground" size={48} />
            </div>
            <h3 className="text-xl font-semibold mb-2">Belum Login</h3>
            <p className="text-muted-foreground mb-6">Login untuk mengakses profil dan riwayat rental Anda</p>
            <button onClick={handleLogin} className="w-full bg-primary text-white py-3 rounded-xl font-medium hover:bg-blue-700 transition-colors">
              Login Sekarang
            </button>
          </div>
        </div>


      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted animate-fade-in">
      <style>{styles}</style>

      {/* Header */}
      <div className="bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-900 text-white px-6 pt-12 pb-24 rounded-b-[2.5rem] shadow-[0_10px_40px_-10px_rgba(29,78,216,0.5)] relative overflow-hidden animate-slide-up-1">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-blue-400/20 rounded-full blur-2xl translate-y-1/3 -translate-x-1/4"></div>

        <div className="relative z-10 flex flex-col items-center justify-center text-center">
          <h1 className="font-extrabold text-2xl tracking-wide mb-2">Profil Saya</h1>
          <p className="text-white/80 text-sm font-medium">Kelola informasi pribadi Anda</p>
        </div>
      </div>

      {/* Content */}
      <div className="px-5 py-0 max-w-lg mx-auto -mt-10 relative z-20 animate-slide-up-2">
        {/* Avatar & Name Card */}
        <div className="bg-white rounded-[2rem] shadow-[0_8px_30px_rgba(0,0,0,0.06)] p-6 pt-8 mb-6 relative">

          <div className="absolute -top-12 left-1/2 -translate-x-1/2">
            <div className="w-24 h-24 bg-gradient-to-tr from-blue-500 to-indigo-600 rounded-full p-1 shadow-xl relative">
              <div className="w-full h-full bg-white rounded-full flex items-center justify-center border-4 border-white overflow-hidden relative">
                {isConverting && (
                  <div className="absolute inset-0 bg-blue-900/60 flex flex-col items-center justify-center text-white text-[9px] font-bold p-1 text-center z-10">
                    <span className="animate-spin text-sm mb-1">⏳</span>
                    Konversi...
                  </div>
                )}
                {isEditing ? (
                  editForm.avatar && !previewLoadError ? (
                    <img 
                      src={editForm.avatar} 
                      alt="Preview Avatar" 
                      className="w-full h-full object-cover" 
                      onError={() => setPreviewLoadError(true)}
                    />
                  ) : (
                    <span className="text-blue-600 font-extrabold text-3xl">{editForm.name?.[0]?.toUpperCase() || 'U'}</span>
                  )
                ) : (
                  currentUser?.avatar && !avatarLoadError ? (
                    <img 
                      src={currentUser.avatar} 
                      alt="Profile" 
                      className="w-full h-full object-cover" 
                      onError={() => setAvatarLoadError(true)}
                    />
                  ) : (
                    <span className="text-blue-600 font-extrabold text-3xl">{currentUser?.name?.[0]?.toUpperCase() || 'U'}</span>
                  )
                )}
              </div>

              {isEditing && (
                <div className="absolute -bottom-1 -right-1 flex gap-1">
                  <label className="w-8 h-8 bg-blue-600 hover:bg-blue-700 text-white rounded-full flex items-center justify-center cursor-pointer shadow-lg transition-all border border-white">
                    <Camera size={14} />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarChange}
                      className="hidden"
                    />
                  </label>
                  {editForm.avatar && (
                    <button
                      type="button"
                      onClick={handleRemoveAvatar}
                      className="w-8 h-8 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center cursor-pointer shadow-lg transition-all border border-white"
                      title="Hapus foto"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="text-center mt-12 mb-6">
            <h3 className="text-2xl font-bold mb-1 text-gray-800">{currentUser?.name}</h3>
            <span className="inline-block px-3 py-1 bg-green-50 text-green-600 rounded-full text-xs font-bold uppercase tracking-wider border border-green-100">
              Verified Member
            </span>
          </div>

          <button
            onClick={handleEditToggle}
            className="w-full mb-6 bg-gray-50 text-gray-700 py-3.5 rounded-2xl font-bold text-sm hover:bg-gray-100 transition-colors flex items-center justify-center gap-2 border border-gray-200"
          >
            {isEditing ? <X size={18} /> : <Edit2 size={18} />}
            {isEditing ? "Batal Edit" : "Edit Profil"}
          </button>

          {isEditing ? (
            <div className="space-y-4 mb-2">
              <div>
                <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1.5 ml-2">Nama Lengkap</label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-600" size={18} />
                  <input
                    type="text"
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    placeholder="Nama Lengkap Anda"
                    className="w-full pl-12 pr-4 py-3.5 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm font-semibold"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1.5 ml-2">Nomor Telepon</label>
                <div className="relative">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-600" size={18} />
                  <input
                    type="tel"
                    value={editForm.phone}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                    placeholder="Nomor HP / WhatsApp"
                    className="w-full pl-12 pr-4 py-3.5 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1.5 ml-2">Alamat</label>
                <div className="relative">
                  <MapPin className="absolute left-4 top-4 text-blue-600" size={18} />
                  <textarea
                    value={editForm.address}
                    onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                    placeholder="Alamat Lengkap Anda"
                    rows={2}
                    className="w-full pl-12 pr-4 py-3.5 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm font-semibold resize-none"
                  />
                </div>
              </div>

              {/* Edit Foto SIM */}
              <div>
                <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1.5 ml-2">Foto SIM Anda</label>
                {isConvertingSim ? (
                  <div className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-blue-200 bg-blue-50/50 rounded-2xl animate-pulse">
                    <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mb-2" />
                    <p className="text-[11px] font-extrabold text-blue-700">Mengonversi Gambar HEIC...</p>
                  </div>
                ) : editForm.fotoSim ? (
                  <div className="relative rounded-2xl overflow-hidden border border-gray-100 shadow-sm group aspect-video flex items-center justify-center bg-gray-50 max-h-48 animate-fade-in">
                    <img src={editForm.fotoSim} alt="Preview SIM" className="max-h-full max-w-full object-contain" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3 backdrop-blur-[2px]">
                      <label className="p-2 bg-white/25 hover:bg-white/40 transition-colors backdrop-blur-md rounded-xl cursor-pointer border border-white/20 active-scale" title="Ganti Foto">
                        <Camera size={18} className="text-white" />
                        <input type="file" accept="image/*,.heic,.heif" className="hidden" onChange={(e) => handleDocChange(e, 'sim')} />
                      </label>
                      <button type="button" onClick={() => setEditForm(prev => ({ ...prev, fotoSim: "" }))} className="p-2 bg-red-650/60 hover:bg-red-650/85 transition-colors backdrop-blur-md rounded-xl border border-red-500/20 active-scale" title="Hapus Foto">
                        <Trash2 size={18} className="text-white" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center p-5 border-2 border-dashed border-gray-200 hover:border-blue-400 hover:bg-blue-50/10 transition-all cursor-pointer rounded-2xl group active-scale">
                    <Camera className="text-gray-400 group-hover:text-blue-500 transition-colors mb-2" size={24} />
                    <p className="text-xs font-extrabold text-gray-700 group-hover:text-blue-600 transition-colors">Unggah Foto SIM Anda</p>
                    <p className="text-[9px] font-semibold text-gray-400 mt-1 uppercase tracking-wide">Format: JPG, PNG, HEIC. Maks. 5MB</p>
                    <input type="file" accept="image/*,.heic,.heif" className="hidden" onChange={(e) => handleDocChange(e, 'sim')} />
                  </label>
                )}
              </div>

              {/* Edit Foto KTP */}
              <div>
                <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1.5 ml-2">Foto KTP Anda</label>
                {isConvertingKtp ? (
                  <div className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-blue-200 bg-blue-50/50 rounded-2xl animate-pulse">
                    <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mb-2" />
                    <p className="text-[11px] font-extrabold text-blue-700">Mengonversi Gambar HEIC...</p>
                  </div>
                ) : editForm.fotoKtp ? (
                  <div className="relative rounded-2xl overflow-hidden border border-gray-100 shadow-sm group aspect-video flex items-center justify-center bg-gray-50 max-h-48 animate-fade-in">
                    <img src={editForm.fotoKtp} alt="Preview KTP" className="max-h-full max-w-full object-contain" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3 backdrop-blur-[2px]">
                      <label className="p-2 bg-white/25 hover:bg-white/40 transition-colors backdrop-blur-md rounded-xl cursor-pointer border border-white/20 active-scale" title="Ganti Foto">
                        <Camera size={18} className="text-white" />
                        <input type="file" accept="image/*,.heic,.heif" className="hidden" onChange={(e) => handleDocChange(e, 'ktp')} />
                      </label>
                      <button type="button" onClick={() => setEditForm(prev => ({ ...prev, fotoKtp: "" }))} className="p-2 bg-red-650/60 hover:bg-red-650/85 transition-colors backdrop-blur-md rounded-xl border border-red-500/20 active-scale" title="Hapus Foto">
                        <Trash2 size={18} className="text-white" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center p-5 border-2 border-dashed border-gray-200 hover:border-blue-400 hover:bg-blue-50/10 transition-all cursor-pointer rounded-2xl group active-scale">
                    <Camera className="text-gray-400 group-hover:text-blue-500 transition-colors mb-2" size={24} />
                    <p className="text-xs font-extrabold text-gray-700 group-hover:text-blue-600 transition-colors">Unggah Foto KTP Anda</p>
                    <p className="text-[9px] font-semibold text-gray-400 mt-1 uppercase tracking-wide">Format: JPG, PNG, HEIC. Maks. 5MB</p>
                    <input type="file" accept="image/*,.heic,.heif" className="hidden" onChange={(e) => handleDocChange(e, 'ktp')} />
                  </label>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1.5 ml-2">Email (Tidak dapat diubah)</label>
                <div className="relative opacity-60">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-600" size={18} />
                  <input
                    type="email"
                    value={currentUser?.email || ""}
                    disabled
                    className="w-full pl-12 pr-4 py-3.5 bg-gray-50 border border-gray-200 rounded-2xl text-sm font-semibold cursor-not-allowed"
                  />
                </div>
              </div>

              <button onClick={handleSave} className="w-full mt-6 bg-blue-600 text-white py-3.5 rounded-2xl font-bold hover:bg-blue-700 transition-colors shadow-lg shadow-blue-500/30 active-scale">
                Simpan Perubahan
              </button>
            </div>
          ) : (
            <>
              <div className="bg-gray-50 rounded-2xl overflow-hidden border border-gray-100">
                {[
                  { icon: Mail, label: 'Alamat Email', value: currentUser?.email },
                  { icon: Phone, label: 'Nomor Telepon', value: currentUser?.phone },
                  { icon: MapPin, label: 'Alamat Rumah', value: currentUser?.address },
                  { icon: Calendar, label: 'Anggota Sejak', value: currentUser?.memberSince ? new Date(currentUser.memberSince).toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' }) : '-' },
                ].map(({ icon: Icon, label, value }, idx, arr) => (
                  <div key={label} className={`flex items-center gap-4 p-4 ${idx !== arr.length - 1 ? 'border-b border-gray-200' : ''}`}>
                    <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shadow-sm shrink-0 text-blue-600">
                      <Icon size={18} />
                    </div>
                    <div className="flex-1">
                      <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">{label}</p>
                      <p className="text-sm font-semibold text-gray-800">{value || 'Belum diatur'}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Dokumen Identitas (KTP & SIM) */}
              <div className="bg-gray-50 rounded-2xl overflow-hidden border border-gray-200 mt-4 p-5 animate-slide-up-2">
                <h4 className="font-extrabold text-gray-800 text-[11px] uppercase tracking-wider mb-4 flex items-center gap-2 border-b border-gray-200 pb-2">
                  <div className="w-1.5 h-3.5 bg-blue-600 rounded-full" />
                  Dokumen Identitas (KTP & SIM)
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  {/* KTP Card */}
                  <div className="bg-white border border-gray-150 rounded-2xl p-3 flex flex-col items-center justify-center text-center relative overflow-hidden min-h-[140px] shadow-sm">
                    {currentUser?.fotoKtp ? (
                      <div className="w-full h-full flex flex-col items-center justify-center">
                        <div className="w-full aspect-video rounded-lg overflow-hidden border border-gray-150 mb-2 bg-gray-50 flex items-center justify-center">
                          <img src={currentUser.fotoKtp} alt="KTP" className="max-h-full max-w-full object-contain" />
                        </div>
                        <span className="text-[10px] font-extrabold text-green-700 bg-green-50 px-2 py-0.5 rounded-full border border-green-100 flex items-center gap-1">
                          <CheckCircle size={10} className="text-green-600" /> KTP Terunggah
                        </span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-4 text-gray-400">
                        <div className="w-9 h-9 bg-gray-100 rounded-xl flex items-center justify-center mb-2 border border-gray-200">
                          <Camera size={16} />
                        </div>
                        <p className="text-[11px] font-extrabold text-gray-700">Foto KTP</p>
                        <p className="text-[9px] font-semibold mt-0.5">Belum diunggah</p>
                      </div>
                    )}
                  </div>

                  {/* SIM Card */}
                  <div className="bg-white border border-gray-150 rounded-2xl p-3 flex flex-col items-center justify-center text-center relative overflow-hidden min-h-[140px] shadow-sm">
                    {currentUser?.fotoSim ? (
                      <div className="w-full h-full flex flex-col items-center justify-center">
                        <div className="w-full aspect-video rounded-lg overflow-hidden border border-gray-150 mb-2 bg-gray-50 flex items-center justify-center">
                          <img src={currentUser.fotoSim} alt="SIM" className="max-h-full max-w-full object-contain" />
                        </div>
                        <span className="text-[10px] font-extrabold text-green-700 bg-green-50 px-2 py-0.5 rounded-full border border-green-100 flex items-center gap-1">
                          <CheckCircle size={10} className="text-green-600" /> SIM Terunggah
                        </span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-4 text-gray-400">
                        <div className="w-9 h-9 bg-gray-100 rounded-xl flex items-center justify-center mb-2 border border-gray-200">
                          <Camera size={16} />
                        </div>
                        <p className="text-[11px] font-extrabold text-gray-700">Foto SIM</p>
                        <p className="text-[9px] font-semibold mt-0.5">Belum diunggah</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="flex flex-col gap-3 mb-10">
          <button
            onClick={handleLogout}
            className="w-full bg-white text-gray-700 border border-gray-200 py-4 rounded-2xl font-bold shadow-sm hover:bg-gray-50 active-scale transition-all flex items-center justify-center gap-2"
          >
            <LogOut size={20} />
            Keluar dari Akun
          </button>

          <button
            onClick={handleDeleteAccount}
            className="w-full bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 py-4 rounded-2xl font-bold shadow-sm active-scale transition-all flex items-center justify-center gap-2"
          >
            <X size={20} className="text-red-650" />
            Hapus Akun secara Permanen
          </button>
        </div>
      </div>

      {/* Custom Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex flex-col items-center overflow-y-auto p-4 bg-black/60 backdrop-blur-sm animate-modal-backdrop">
          <div className="bg-white w-full max-w-sm rounded-[2rem] overflow-hidden shadow-2xl p-6 border border-gray-100 animate-modal-card text-center my-auto">
            {confirmModalType === "delete" ? (
              <>
                <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-3 animate-bounce">
                  <AlertTriangle size={32} />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-1">Hapus Akun Permanen?</h3>
                <p className="text-xs text-gray-500 leading-relaxed mb-4">
                  PERINGATAN: Semua data reservasi Anda akan hilang dan tindakan ini tidak dapat dibatalkan.
                </p>

                {deleteErrorMsg && (
                  <div className="bg-red-50 border border-red-200 rounded-xl p-3 mb-4 text-left">
                    <p className="text-xs font-semibold text-red-700">{deleteErrorMsg}</p>
                  </div>
                )}

                <div className="mb-4 text-left">
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1 ml-1">Masukkan Kata Sandi Anda</label>
                  <input
                    type="password"
                    value={deletePasswordInput}
                    onChange={(e) => {
                      setDeletePasswordInput(e.target.value);
                      setDeleteErrorMsg("");
                    }}
                    placeholder="Masukkan password akun"
                    disabled={isDeleting}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 transition-all text-xs font-semibold"
                  />
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      setShowConfirmModal(false);
                      setConfirmModalType(null);
                    }}
                    disabled={isDeleting}
                    className="flex-1 bg-gray-100 hover:bg-gray-250 text-gray-700 py-3.5 rounded-2xl font-bold text-sm transition-all active-scale"
                  >
                    Batal
                  </button>
                  <button
                    onClick={async () => {
                      if (!deletePasswordInput.trim()) {
                        setDeleteErrorMsg("Kata sandi harus diisi.");
                        return;
                      }
                      setIsDeleting(true);
                      setDeleteErrorMsg("");
                      const res = await deleteAccount(deletePasswordInput);
                      setIsDeleting(false);
                      if (res.success) {
                        setShowConfirmModal(false);
                        setConfirmModalType(null);
                        navigate("/home");
                      } else {
                        setDeleteErrorMsg(res.error || "Gagal menghapus akun.");
                      }
                    }}
                    disabled={isDeleting}
                    className="flex-1 bg-red-600 hover:bg-red-700 text-white py-3.5 rounded-2xl font-bold text-sm transition-all shadow-lg shadow-red-500/20 active-scale flex items-center justify-center gap-1.5"
                  >
                    {isDeleting ? (
                      <>
                        <Loader2 className="animate-spin" size={16} />
                        Menghapus...
                      </>
                    ) : (
                      "Ya, Hapus"
                    )}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="w-16 h-16 bg-amber-50 text-amber-500 rounded-full flex items-center justify-center mx-auto mb-4">
                  <LogOut size={32} />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">Konfirmasi Logout</h3>
                <p className="text-sm text-gray-500 leading-relaxed mb-6">
                  Apakah Anda yakin ingin keluar dari akun Anda saat ini? Anda harus login kembali untuk menyewa mobil.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      setShowConfirmModal(false);
                      setConfirmModalType(null);
                    }}
                    className="flex-1 bg-gray-100 hover:bg-gray-250 text-gray-700 py-3.5 rounded-2xl font-bold text-sm transition-all active-scale"
                  >
                    Batal
                  </button>
                  <button
                    onClick={() => {
                      setShowConfirmModal(false);
                      setConfirmModalType(null);
                      logout();
                      navigate("/home");
                    }}
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3.5 rounded-2xl font-bold text-sm transition-all shadow-lg shadow-blue-500/20 active-scale"
                  >
                    Keluar
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
