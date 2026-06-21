import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Bell, CheckCheck, Trash2, List, MailOpen, Mail } from "lucide-react";
import { useNotifications, Notification, NotifType } from "../context/NotificationContext";

type TabType = "all" | "unread" | "read";

const typeConfig: Record<NotifType, { bg: string; border: string; dot: string }> = {
  promo:     { bg: "bg-green-50",  border: "border-green-100",  dot: "bg-green-400"  },
  expiring:  { bg: "bg-orange-50", border: "border-orange-100", dot: "bg-orange-400" },
  pending:   { bg: "bg-red-50",    border: "border-red-100",    dot: "bg-red-400"    },
  confirmed: { bg: "bg-blue-50",   border: "border-blue-100",   dot: "bg-blue-400"   },
  cancelled: { bg: "bg-gray-50",   border: "border-gray-100",   dot: "bg-gray-400"   },
  info:      { bg: "bg-purple-50", border: "border-purple-100", dot: "bg-purple-400" },
};

function timeAgo(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - new Date(date).getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffSec < 60) return "Baru saja";
  if (diffMin < 60) return `${diffMin} menit lalu`;
  if (diffHour < 24) return `${diffHour} jam lalu`;
  if (diffDay < 7) return `${diffDay} hari lalu`;
  return new Date(date).toLocaleDateString("id-ID", { day: "numeric", month: "short" });
}

function NotifCard({ notif, onRead }: { notif: Notification; onRead: () => void }) {
  const cfg = typeConfig[notif.type];
  return (
    <div
      onClick={onRead}
      className={`relative flex gap-3 p-4 rounded-2xl border cursor-pointer transition-all active:scale-[0.98] hover:shadow-sm ${
        notif.read ? "bg-white border-gray-100" : `${cfg.bg} ${cfg.border}`
      }`}
    >
      {/* Unread dot */}
      {!notif.read && (
        <span className="absolute top-3 right-3 w-2 h-2 rounded-full bg-blue-500 shadow-sm animate-pulse" />
      )}
      {/* Color accent bar */}
      <div className={`w-1 rounded-full shrink-0 self-stretch ${notif.read ? "bg-gray-200" : cfg.dot}`} />

      {/* Content */}
      <div className="flex-1 min-w-0 pr-4">
        <p className={`text-xs font-extrabold mb-0.5 ${notif.read ? "text-gray-500" : "text-gray-800"}`}>
          {notif.title}
        </p>
        <p className="text-[10px] text-gray-500 leading-relaxed line-clamp-2">
          {notif.message}
        </p>
        <p className="text-[9px] text-gray-400 font-semibold mt-1.5">
          {timeAgo(notif.time)}
        </p>
      </div>
    </div>
  );
}

function EmptyState({ tab }: { tab: TabType }) {
  const messages: Record<TabType, { icon: string; title: string; desc: string }> = {
    all: {
      icon: "",
      title: "Belum Ada Notifikasi",
      desc: "Notifikasi tentang booking, pembayaran, dan promo menarik akan muncul di sini.",
    },
    unread: {
      icon: "",
      title: "Semua Sudah Dibaca",
      desc: "Tidak ada notifikasi yang belum dibaca. Kamu selalu up-to-date!",
    },
    read: {
      icon: "",
      title: "Belum Ada yang Dibaca",
      desc: "Notifikasi yang sudah kamu buka akan muncul di sini.",
    },
  };

  const msg = messages[tab];

  return (
    <div className="mt-16 flex flex-col items-center text-center px-6">
      <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-4 text-4xl">
        {msg.icon}
      </div>
      <h3 className="font-extrabold text-gray-700 text-base mb-1">{msg.title}</h3>
      <p className="text-gray-400 text-xs max-w-xs leading-relaxed">{msg.desc}</p>
    </div>
  );
}

export function Notifications() {
  const navigate = useNavigate();
  const { notifications, unreadCount, markAsRead, markAllAsRead, clearAll } = useNotifications();
  const [activeTab, setActiveTab] = useState<TabType>("all");

  const unread = notifications.filter((n) => !n.read);
  const read = notifications.filter((n) => n.read);

  const filteredNotifs =
    activeTab === "all" ? notifications :
      activeTab === "unread" ? unread :
        read;

  const tabs: { id: TabType; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: "all", label: "Semua", icon: <List size={14} />, count: notifications.length },
    { id: "unread", label: "Belum Dibaca", icon: <Mail size={14} />, count: unread.length },
    { id: "read", label: "Sudah Dibaca", icon: <MailOpen size={14} />, count: read.length },
  ];

  return (
    <div className="min-h-screen bg-[#F8F9FC]">
      <style>{`
        @keyframes pageFadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUpFade { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes tabSlide { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        .page-fade { animation: pageFadeIn 0.3s ease-out forwards; }
        .slide-up { opacity: 0; animation: slideUpFade 0.4s cubic-bezier(0.16, 1, 0.3, 1) 0.1s forwards; }
        .tab-content { animation: tabSlide 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
      `}</style>

      {/* Header */}
      <div className="bg-[#1C6CF2] text-white px-5 pt-12 pb-6 rounded-b-[2rem] shadow-[0_8px_30px_rgba(28,108,242,0.18)] relative overflow-hidden page-fade">
        <div className="absolute top-0 right-0 w-56 h-56 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4" />
        <div className="absolute bottom-0 left-0 w-40 h-40 bg-blue-400/20 rounded-full blur-2xl translate-y-1/3 -translate-x-1/4" />

        {/* Top row */}
        <div className="relative z-10 flex items-center gap-3 mb-5">
          <button
            onClick={() => navigate(-1)}
            className="w-9 h-9 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center transition-colors border border-white/10"
          >
            <ArrowLeft size={18} />
          </button>
          <div className="flex-1">
            <h1 className="font-extrabold text-lg leading-tight">Notifikasi</h1>
            <p className="text-white/70 text-[10px] font-medium">
              {unreadCount > 0 ? `${unreadCount} belum dibaca` : "Semua sudah dibaca"}
            </p>
          </div>
          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 border border-white/10 px-3 py-1.5 rounded-full text-[10px] font-bold transition-colors"
            >
              <CheckCheck size={13} />
              Tandai Semua
            </button>
          )}
        </div>

        {/* Tabs */}
        <div className="relative z-10 flex gap-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-bold transition-all ${activeTab === tab.id
                  ? "bg-white text-[#1C6CF2] shadow-md"
                  : "bg-white/15 text-white/80 hover:bg-white/25 border border-white/10"
                }`}
            >
              {tab.icon}
              {tab.label}
              {tab.count !== undefined && tab.count > 0 && (
                <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full ml-0.5 ${activeTab === tab.id
                    ? "bg-[#1C6CF2] text-white"
                    : "bg-white/20 text-white"
                  }`}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Body */}
      <div className="px-5 py-5 pb-24 slide-up">
        {/* Section header actions */}
        {activeTab === "read" && read.length > 0 && (
          <div className="flex justify-end mb-3">
            <button
              onClick={clearAll}
              className="flex items-center gap-1.5 text-[10px] font-bold text-gray-400 hover:text-red-500 transition-colors"
            >
              <Trash2 size={12} />
              Bersihkan Semua
            </button>
          </div>
        )}

        {/* Notification list */}
        <div key={activeTab} className="tab-content">
          {filteredNotifs.length === 0 ? (
            <EmptyState tab={activeTab} />
          ) : (
            <div className="flex flex-col gap-2.5">
              {filteredNotifs.map((n) => (
                <NotifCard
                  key={n.id}
                  notif={n}
                  onRead={() => {
                    if (!n.read) markAsRead(n.id);
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
