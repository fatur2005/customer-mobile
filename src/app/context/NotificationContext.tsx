import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { useApp } from './AppContext';

export type NotifType = 'promo' | 'expiring' | 'pending' | 'confirmed' | 'cancelled' | 'info';

export interface Notification {
  id: string;
  type: NotifType;
  title: string;
  message: string;
  time: Date;
  read: boolean;
  rentalId?: string;
}

interface NotificationContextType {
  notifications: Notification[];
  unreadCount: number;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  addNotification: (notif: Omit<Notification, 'id' | 'time' | 'read'>) => void;
  clearAll: () => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

const STORAGE_KEY = 'app_notifications';
const READ_KEY = 'app_notifications_read';

const STATIC_PROMOS: Omit<Notification, 'read'>[] = [
  {
    id: 'promo-1',
    type: 'promo',
    title: 'Promo Weekend Spesial!',
    message: 'Diskon 20% untuk semua mobil setiap Sabtu & Minggu. Gunakan kode: WEEKEND20',
    time: new Date(Date.now() - 1000 * 60 * 60 * 2),
  },
  {
    id: 'promo-2',
    type: 'promo',
    title: 'New Arrival: Toyota Alphard 2024',
    message: 'Armada baru sudah tersedia! Toyota Alphard 2024 kini bisa Anda sewa. Cek sekarang!',
    time: new Date(Date.now() - 1000 * 60 * 60 * 24),
  },
  {
    id: 'promo-3',
    type: 'info',
    title: 'Tips Menyewa Mobil',
    message: 'Pastikan SIM dan KTP Anda masih aktif sebelum menyewa. Siapkan dokumen dari jauh-jauh hari!',
    time: new Date(Date.now() - 1000 * 60 * 60 * 48),
  },
];

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());

  // Load read status from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(READ_KEY);
      if (stored) {
        setReadIds(new Set(JSON.parse(stored)));
      }
    } catch {
      // ignore
    }
  }, []);

  const { rentals, currentUser } = useApp();

  // Build notifications from rentals + static promos
  useEffect(() => {
    const buildNotifications = () => {
      const dynamicNotifs: Omit<Notification, 'read'>[] = [];

      const userRentals = currentUser
        ? rentals.filter((r: any) => r.customerId === currentUser.id)
        : [];

      for (const rental of userRentals) {
        // Pending payment
        if (rental.status === 'pending') {
          dynamicNotifs.push({
            id: `pending-${rental.id}`,
            type: 'pending',
            title: 'Pembayaran Masih Pending',
            message: `Pembayaran untuk ${rental.carModel} (${rental.carUnit}) belum dikonfirmasi. Segera lakukan pembayaran agar booking tidak dibatalkan.`,
            time: new Date(rental.createdAt || Date.now()),
            rentalId: rental.id,
          });
        }

        // Expiring soon (within 2 days)
        if (rental.status === 'ongoing' && rental.endDate) {
          const endDate = new Date(rental.endDate);
          const now = new Date();
          const diffMs = endDate.getTime() - now.getTime();
          const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
          if (diffDays >= 0 && diffDays <= 2) {
            dynamicNotifs.push({
              id: `expiring-${rental.id}`,
              type: 'expiring',
              title: 'Masa Sewa Hampir Habis!',
              message: `Masa sewa ${rental.carModel} akan berakhir ${diffDays === 0 ? 'hari ini' : `dalam ${diffDays} hari`} (${new Date(rental.endDate).toLocaleDateString('id-ID')}). Perpanjang sekarang jika perlu.`,
              time: new Date(),
              rentalId: rental.id,
            });
          }
        }

        // Booking created
        if (rental.status === 'booked') {
          dynamicNotifs.push({
            id: `booked-${rental.id}`,
            type: 'confirmed',
            title: 'Booking Berhasil Dibuat',
            message: `Booking ${rental.carModel} (${rental.carUnit}) berhasil dibuat! Menunggu konfirmasi admin. Periode sewa: ${new Date(rental.startDate).toLocaleDateString('id-ID')} – ${new Date(rental.endDate).toLocaleDateString('id-ID')}.`,
            time: new Date(rental.createdAt || Date.now()),
            rentalId: rental.id,
          });
        }

        // Booking confirmed by admin
        if (rental.status === 'confirmed') {
          dynamicNotifs.push({
            id: `confirmed-${rental.id}`,
            type: 'confirmed',
            title: 'Booking Dikonfirmasi Admin ✅',
            message: `Booking ${rental.carModel} (${rental.carUnit}) telah dikonfirmasi oleh admin! Silakan persiapkan diri untuk periode sewa: ${new Date(rental.startDate).toLocaleDateString('id-ID')} – ${new Date(rental.endDate).toLocaleDateString('id-ID')}.`,
            time: new Date(rental.createdAt || Date.now()),
            rentalId: rental.id,
          });
        }

        // Booking cancelled
        if (rental.status === 'cancelled') {
          dynamicNotifs.push({
            id: `cancelled-${rental.id}`,
            type: 'cancelled',
            title: 'Booking Dibatalkan',
            message: `Booking ${rental.carModel} (${rental.carUnit}) telah dibatalkan. Jika ada pertanyaan, hubungi customer service kami.`,
            time: new Date(rental.createdAt || Date.now()),
            rentalId: rental.id,
          });
        }

        // Booking rejected
        if (rental.status === 'rejected') {
          dynamicNotifs.push({
            id: `rejected-${rental.id}`,
            type: 'cancelled',
            title: 'Booking Ditolak',
            message: `Booking ${rental.carModel} (${rental.carUnit}) ditolak oleh admin. Silakan hubungi customer service kami untuk informasi lebih lanjut.`,
            time: new Date(rental.createdAt || Date.now()),
            rentalId: rental.id,
          });
        }
      }

      // Merge static promos + dynamic
      const allRaw = [...dynamicNotifs, ...STATIC_PROMOS];

      // Sort by time desc
      const sorted = allRaw.sort((a, b) => b.time.getTime() - a.time.getTime());

      // Apply read status
      const withReadStatus: Notification[] = sorted.map((n) => ({
        ...n,
        read: readIds.has(n.id),
      }));

      setNotifications(withReadStatus);
    };

    buildNotifications();
  }, [rentals, currentUser, readIds]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAsRead = useCallback((id: string) => {
    setReadIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      localStorage.setItem(READ_KEY, JSON.stringify([...next]));
      return next;
    });
  }, []);

  const markAllAsRead = useCallback(() => {
    setReadIds((prev) => {
      const next = new Set(prev);
      notifications.forEach((n) => next.add(n.id));
      localStorage.setItem(READ_KEY, JSON.stringify([...next]));
      return next;
    });
  }, [notifications]);

  const addNotification = useCallback((notif: Omit<Notification, 'id' | 'time' | 'read'>) => {
    const newNotif: Notification = {
      ...notif,
      id: `custom-${Date.now()}`,
      time: new Date(),
      read: false,
    };
    setNotifications((prev) => [newNotif, ...prev]);
  }, []);

  const clearAll = useCallback(() => {
    const allIds = notifications.map((n) => n.id);
    setReadIds((prev) => {
      const next = new Set(prev);
      allIds.forEach((id) => next.add(id));
      localStorage.setItem(READ_KEY, JSON.stringify([...next]));
      return next;
    });
  }, [notifications]);

  return (
    <NotificationContext.Provider value={{ notifications, unreadCount, markAsRead, markAllAsRead, addNotification, clearAll }}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be used within NotificationProvider');
  return ctx;
}
