import { createContext, useContext, useState, useEffect, ReactNode, useMemo } from 'react';

import { mockCars } from '../data/mockData';
import { showrooms, Showroom } from '../data/showrooms';

interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  memberSince: string;
  password?: string;
  username?: string;
  avatar?: string;
  fotoKtp?: string;
  fotoSim?: string;
}

interface Car {
  id: string;
  model: string;
  unitName: string;
  dailyPrice: number;
  imageUrl: string;
  images?: string[];
  available: boolean;
  transmission: string;
  fuel: string;
  seats: number;
  description: string;
  year: number;
  color: string;
  licensePlate: string;
  category: string;
  condition: string;
}

interface Rental {
  id: string;
  carId: string;
  customerId?: string;
  carModel: string;
  carUnit: string;
  startDate: string;
  endDate: string;
  duration: number;
  totalCost: number;
  status: 'booked' | 'ongoing' | 'completed' | 'cancelled' | 'pending' | 'rejected' | 'confirmed';
  imageUrl: string;
  location?: {
    lat: number;
    lng: number;
  };
  createdAt: string;
  paymentStatus?: 'pending' | 'paid' | 'refunded';
  paymentMethod?: string;
  paymentProof?: string;
  driverLicense?: string;
  idNumber?: string;
  fotoKtp?: string;
  fotoSim?: string;
  reason?: string;
}

interface AppContextType {
  currentUser: User | null;
  cars: Car[];
  rentals: Rental[];
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  register: (userData: Partial<User>) => Promise<boolean>;
  createRental: (rental: Omit<Rental, 'id' | 'createdAt' | 'status'>) => Promise<string | null>;
  updateRentalStatus: (rentalId: string, status: Rental['status']) => void;
  checkAvailability: (carId: string, startDate: string, endDate: string) => boolean;
  getUserRentals: () => Rental[];
  completeRental: (rentalId: string) => void;
  users: User[];
  deleteAccount: (password?: string) => Promise<{ success: boolean; error?: string }>;
  updateUserPassword: (email: string, newPassword: string, nameFallback?: string) => void;
  updateProfile: (updatedData: { name: string; phone: string; address: string; avatar?: string; fotoKtp?: string; fotoSim?: string }, userFallback?: User) => Promise<boolean>;
  deleteLocalUser: (userId: string) => void;
  cancelRental: (rentalId: string) => Promise<{ success: boolean; message?: string }>;
  selectedShowroom: Showroom;
  setSelectedShowroom: (showroom: Showroom) => void;
  refreshData: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [cars, setCars] = useState<Car[]>([]);
  const [rentals, setRentals] = useState<Rental[]>([]);
  const [users, setUsers] = useState<User[]>([]);

  const effectiveCars = useMemo(() => {
    return cars.map(car => {
      // Check if there is an active reservation in rentals for this car
      const hasActiveRental = rentals.some(rental =>
        rental.carId === car.id &&
        (rental.status === 'booked' || rental.status === 'ongoing' || rental.status === 'pending' || rental.status === 'confirmed')
      );
      if (hasActiveRental) {
        return { ...car, available: false };
      }
      return car;
    });
  }, [cars, rentals]);
  const [selectedShowroom, setSelectedShowroomState] = useState<Showroom>(() => {
    const saved = localStorage.getItem('selectedShowroom');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const exists = showrooms.find(s => s.id === parsed.id);
        if (exists) return exists;
      } catch (e) { }
    }
    return showrooms[0];
  });

  const setSelectedShowroom = (showroom: Showroom) => {
    setSelectedShowroomState(showroom);
    localStorage.setItem('selectedShowroom', JSON.stringify(showroom));
  };

  // Helper to map car name to local premium fallback image assets
  const getFallbackImage = (name: string): string => {
    const cleanName = name.toLowerCase();
    if (cleanName.includes('pajero')) return '/images/Pajero-12.png';
    if (cleanName.includes('brio')) return '/images/Brio-10.png';
    if (cleanName.includes('avanza')) return '/images/Avanza-1.png';
    if (cleanName.includes('civic')) return '/images/Civic-2.png';
    if (cleanName.includes('xpander')) return '/images/Xpander-3.png';
    if (cleanName.includes('fortuner')) return '/images/Fortuner-4.png';
    if (cleanName.includes('ertiga')) return '/images/Ertiga-5.png';
    if (cleanName.includes('terios')) return 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=800&q=80';
    if (cleanName.includes('xenia')) return '/images/Xenia-7.png';
    if (cleanName.includes('ayla')) return '/images/Ayla-8.png';
    if (cleanName.includes('agya')) return '/images/Agya-9.png';
    if (cleanName.includes('alphard')) return '/images/Alphard-promo.png';
    if (cleanName.includes('innova')) return '/images/Innova-13.png';
    if (cleanName.includes('mobilio')) return '/images/Mobilio-14.png';
    if (cleanName.includes('voxy')) return '/images/Voxy-16.png';
    if (cleanName.includes('hiace')) return '/images/HiAce-17.png';
    if (cleanName.includes('carry')) return '/images/Carry-18.png';
    if (cleanName.includes('lexus')) return '/images/Lexus-19.png';
    if (cleanName.includes('jazz')) return '/images/Civic-2.png';
    return 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=800&q=80';
  };

  // Function to fetch and map cars from API
  const fetchCars = async () => {
    try {
      let allCars: Car[] = [];
      let page = 1;
      let hasMore = true;

      while (hasMore) {
        const response = await fetch(`https://sewamobilyuk-api.exponic.site/api/show?page=${page}`, {
          headers: { 'Accept': 'application/json' }
        });

        if (response.ok) {
          const resData = await response.json();
          if (resData.status === 'success' && resData.data && Array.isArray(resData.data.data)) {
            const mapped = resData.data.data.map((item: any) => {
              const carName = item.name_car || item.model || 'Mobil';
              return {
                id: item.id.toString(),
                model: carName,
                unitName: `${item.passenger_capacity} Penumpang | ${item.transmisi}`,
                dailyPrice: Number(item.price),
                imageUrl: getFallbackImage(carName),
                available: item.availability_status === 'available',
                transmission: item.transmisi || 'manual',
                fuel: 'Bensin',
                seats: Number(item.passenger_capacity || 5),
                description: item.description || '',
                year: Number(item.year_of_car || 2024),
                color: 'Hitam',
                licensePlate: item.plate_number || '',
                category: item.kategori || 'MPV',
                condition: 'Sangat Baik'
              };
            });
            allCars = [...allCars, ...mapped];

            if (resData.data.next_page_url) {
              page++;
            } else {
              hasMore = false;
            }
          } else {
            hasMore = false;
          }
        } else {
          hasMore = false;
        }
      }

      if (allCars.length > 0) {
        setCars(allCars);
        localStorage.setItem('cars', JSON.stringify(allCars));
        return;
      }
    } catch (err) {
      console.error('Failed to fetch cars from API, using fallback:', err);
    }

    // Fallback to local storage or mockCars if API fails
    const storedCars = localStorage.getItem('cars');
    if (storedCars) {
      setCars(JSON.parse(storedCars));
    } else {
      setCars(mockCars);
      localStorage.setItem('cars', JSON.stringify(mockCars));
    }
  };

  // Function to fetch and map rentals history from API
  const fetchRentalsHistory = async (token: string) => {
    try {
      const response = await fetch('https://sewamobilyuk-api.exponic.site/api/history-reservation', {
        headers: {
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const resData = await response.json();
        if (resData.status === 'success' && Array.isArray(resData.data)) {
          // Read existing local rentals to preserve custom fields like paymentProof!
          const storedRentals = localStorage.getItem('rentals');
          const localMap = new Map<string, any>();
          if (storedRentals) {
            try {
              const parsed = JSON.parse(storedRentals);
              if (Array.isArray(parsed)) {
                parsed.forEach((r: any) => {
                  if (r.id) localMap.set(r.id.toString(), r);
                });
              }
            } catch (e) { }
          }

          const mappedRentals = resData.data.map((item: any) => {
            const idStr = item.id.toString();
            const localRecord = localMap.get(idStr) || {};

            return {
              id: idStr,
              carId: item.data_car_id ? item.data_car_id.toString() : '',
              customerId: item.user_id ? item.user_id.toString() : '',
              carModel: item.car?.name_car || 'Mobil',
              carUnit: item.car ? `${item.car.passenger_capacity} Penumpang` : '',
              startDate: item.start_date,
              endDate: item.end_date,
              duration: Math.ceil((new Date(item.end_date).getTime() - new Date(item.start_date).getTime()) / (1000 * 3600 * 24)) || 1,
              totalCost: Number(item.total_price || 0),
              status: (() => {
                const apiStatus = (item.reservations_status || item.status || localRecord.status || '').toLowerCase();
                if (apiStatus.includes('on-going') || apiStatus.includes('ongoing')) return 'ongoing';
                if (apiStatus.includes('reject') || apiStatus.includes('ditolak')) return 'rejected';
                if (apiStatus.includes('cancel') || apiStatus.includes('batal')) return 'cancelled';
                if (apiStatus.includes('complete') || apiStatus.includes('selesai')) return 'completed';
                if (apiStatus.includes('confirm') || apiStatus.includes('dikonfirmasi') || apiStatus.includes('confirmed')) return 'confirmed';
                if (apiStatus.includes('pending')) return 'pending';
                return 'booked';
              })(),
              imageUrl: item.car?.image_url || '',
              createdAt: item.created_at || new Date().toISOString(),
              paymentStatus: localRecord.paymentStatus || item.payment_status || 'paid',
              paymentMethod: localRecord.paymentMethod || item.payment_method || 'BCA',
              paymentProof: localRecord.paymentProof || undefined,
              reason: item.reason || item.reject_reason || item.alasan || item.alasan_ditolak || item.alasan_penolakan || ''
            };
          });
          setRentals(mappedRentals);
          localStorage.setItem('rentals', JSON.stringify(mappedRentals));
          return;
        }
      }
    } catch (err) {
      console.error('Failed to fetch rentals history, using fallback:', err);
    }

    const storedRentals = localStorage.getItem('rentals');
    if (storedRentals) {
      setRentals(JSON.parse(storedRentals));
    } else {
      setRentals([]);
      localStorage.setItem('rentals', JSON.stringify([]));
    }
  };

  const refreshData = async () => {
    await fetchCars();
    const token = localStorage.getItem('token');
    if (token) {
      await fetchRentalsHistory(token);
    }
  };

  useEffect(() => {
    // Initial fetch of cars
    fetchCars();

    // Persist login state from local storage or real API session token
    const token = localStorage.getItem('token');
    const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    const storedCurrentUser = localStorage.getItem('currentUser');

    if (token) {
      // Auto-validate session by fetching latest profile from backend
      fetch('https://sewamobilyuk-api.exponic.site/api/showProfile', {
        headers: {
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      })
        .then(res => {
          if (res.ok) return res.json();
          throw new Error('Unauthorized');
        })
        .then(profileData => {
          if (profileData.status === 'success' && profileData.data) {
            // Merge with local user info if available to preserve their real Name, Phone, and Address!
            const emailKey = (profileData.data.email || '').trim().toLowerCase();
            const storedUsers = localStorage.getItem('users');
            const latestUsers: User[] = storedUsers ? JSON.parse(storedUsers) : [];
            const localUser = latestUsers.find(u => u.email.trim().toLowerCase() === emailKey);
            const localAvatar = localStorage.getItem(`user_avatar_${emailKey}`) || localUser?.avatar || '';
            const rawAvatar = profileData.data.avatar;
            const mappedAvatar = rawAvatar
              ? (rawAvatar.startsWith('http') ? rawAvatar : `https://sewamobilyuk-api.exponic.site/storage/${rawAvatar}`)
              : (localAvatar || undefined);

            const rawIdCard = profileData.data.id_card;
            const mappedIdCard = rawIdCard
              ? (rawIdCard.startsWith('http') ? rawIdCard : `https://sewamobilyuk-api.exponic.site/storage/${rawIdCard}`)
              : undefined;

            const rawDriveLicence = profileData.data.drive_licence;
            const mappedDriveLicence = rawDriveLicence
              ? (rawDriveLicence.startsWith('http') ? rawDriveLicence : `https://sewamobilyuk-api.exponic.site/storage/${rawDriveLicence}`)
              : undefined;

            const userData: User = {
              id: profileData.data.id.toString(),
              name: profileData.data.name || localUser?.name || profileData.data.username || '',
              email: profileData.data.email || '',
              phone: profileData.data.number_phone || localUser?.phone || '',
              address: profileData.data.address || localUser?.address || '',
              memberSince: profileData.data.created_at || new Date().toISOString(),
              avatar: mappedAvatar,
              fotoKtp: mappedIdCard,
              fotoSim: mappedDriveLicence,
            };
            setCurrentUser(userData);
            localStorage.setItem('currentUser', JSON.stringify(userData));
            localStorage.setItem('isLoggedIn', 'true');
            fetchRentalsHistory(token);
          }
        })
        .catch(err => {
          console.warn('Stored token was invalid or expired:', err);
          // Clean session if unauthorized
          logout();
        });
    } else if (isLoggedIn && storedCurrentUser) {
      setCurrentUser(JSON.parse(storedCurrentUser));
      const storedRentals = localStorage.getItem('rentals');
      if (storedRentals) setRentals(JSON.parse(storedRentals));
    } else {
      setCurrentUser(null);
      localStorage.removeItem('currentUser');
      localStorage.removeItem('isLoggedIn');
    }

    // Force clear old local mock tables once for pristine start
    if (!localStorage.getItem('databaseResetV5')) {
      localStorage.removeItem('users');
      localStorage.setItem('databaseResetV5', 'true');
      setUsers([]);
    } else {
      const storedUsers = localStorage.getItem('users');
      if (storedUsers) {
        setUsers(JSON.parse(storedUsers));
      } else {
        setUsers([]);
        localStorage.setItem('users', JSON.stringify([]));
      }
    }

    // Setup polling every 10 seconds to keep the app in sync in realtime
    const intervalId = setInterval(() => {
      refreshData().catch(e => console.warn('Polling refresh failed:', e));
    }, 10000);

    // Setup window focus and tab visibility listeners
    const handleRefresh = () => {
      refreshData().catch(e => console.warn('Focus refresh failed:', e));
    };
    window.addEventListener('focus', handleRefresh);
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refreshData().catch(e => console.warn('Visibility refresh failed:', e));
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener('focus', handleRefresh);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    const cleanEmail = email.trim().toLowerCase();

    // 1. Read the absolute freshest users list from localStorage to avoid stale state issues
    const storedUsers = localStorage.getItem('users');
    const latestUsers: User[] = storedUsers ? JSON.parse(storedUsers) : [];

    // Find if there is a local user record with a password for this email (indicates local account or password reset)
    const localUser = latestUsers.find(u => u.email.trim().toLowerCase() === cleanEmail);

    // Guard: If a local password is set, and the user typed a different password, reject immediately
    // (prevents the old password from working even if the API would accept it)
    if (localUser && localUser.password && localUser.password !== password) {
      return false;
    }

    let serverChecked = false;
    let serverSuccess = false;

    try {
      const response = await fetch('https://sewamobilyuk-api.exponic.site/api/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          login: cleanEmail,
          password: password
        })
      });

      serverChecked = true;
      const resData = await response.json();
      if (response.ok && resData.status === 'success' && resData.token) {
        const token = resData.token;
        localStorage.setItem('token', token);

        // Fetch profile
        const profileResponse = await fetch('https://sewamobilyuk-api.exponic.site/api/showProfile', {
          headers: {
            'Accept': 'application/json',
            'Authorization': `Bearer ${token}`
          }
        });

        if (profileResponse.ok) {
          const profileData = await profileResponse.json();
          if (profileData.status === 'success' && profileData.data) {
            // Merge with local user info if available to preserve their real Name, Phone, and Address!
            const emailKey = (profileData.data.email || '').trim().toLowerCase();
            const localAvatar = localStorage.getItem(`user_avatar_${emailKey}`) || localUser?.avatar || '';
            const rawAvatar = profileData.data.avatar;
            const mappedAvatar = rawAvatar
              ? (rawAvatar.startsWith('http') ? rawAvatar : `https://sewamobilyuk-api.exponic.site/storage/${rawAvatar}`)
              : (localAvatar || undefined);

            const rawIdCard = profileData.data.id_card;
            const mappedIdCard = rawIdCard
              ? (rawIdCard.startsWith('http') ? rawIdCard : `https://sewamobilyuk-api.exponic.site/storage/${rawIdCard}`)
              : undefined;

            const rawDriveLicence = profileData.data.drive_licence;
            const mappedDriveLicence = rawDriveLicence
              ? (rawDriveLicence.startsWith('http') ? rawDriveLicence : `https://sewamobilyuk-api.exponic.site/storage/${rawDriveLicence}`)
              : undefined;

            const userData: User = {
              id: profileData.data.id.toString(),
              name: profileData.data.name || localUser?.name || profileData.data.username || '',
              email: profileData.data.email || '',
              phone: profileData.data.number_phone || localUser?.phone || '',
              address: profileData.data.address || localUser?.address || '',
              memberSince: profileData.data.created_at || new Date().toISOString(),
              username: profileData.data.username || '',
              avatar: mappedAvatar,
              fotoKtp: mappedIdCard,
              fotoSim: mappedDriveLicence,
            };
            setCurrentUser(userData);
            localStorage.setItem('currentUser', JSON.stringify(userData));
            localStorage.setItem('isLoggedIn', 'true');
            // Synchronize context users array state
            setUsers(latestUsers);

            // Also fetch rentals history!
            await fetchRentalsHistory(token);
            serverSuccess = true;
            return true;
          }
        }
      }
    } catch (err) {
      console.warn('Failed to login via API, checking offline mode fallback:', err);
    }

    // If the server was reached and explicitly rejected the credentials, do not log in using local storage
    if (serverChecked && !serverSuccess) {
      return false;
    }

    // Local Storage Mock fallback ONLY in case backend is offline/unreachable/network-error
    if (localUser && localUser.password === password) {
      const emailKey = localUser.email.trim().toLowerCase();
      const localAvatar = localStorage.getItem(`user_avatar_${emailKey}`) || localUser.avatar || '';
      const userWithAvatar = { ...localUser, avatar: localAvatar || undefined };
      setCurrentUser(userWithAvatar);
      localStorage.setItem('currentUser', JSON.stringify(userWithAvatar));
      localStorage.setItem('isLoggedIn', 'true');
      setUsers(latestUsers);
      return true;
    }
    return false;
  };

  const deleteAccount = async (password?: string): Promise<{ success: boolean; error?: string }> => {
    if (!currentUser) return { success: false, error: 'User tidak ditemukan.' };

    const token = localStorage.getItem('token');
    if (token) {
      try {
        const response = await fetch('https://sewamobilyuk-api.exponic.site/api/deleteAccount', {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            current_password: password
          })
        });

        let resData: any = {};
        try {
          resData = await response.json();
        } catch {
          return { success: false, error: `Terjadi kesalahan pada server (Error ${response.status}).` };
        }

        if (response.ok && (resData.status === 'success' || resData.status === 'succes')) {
          logout();
          return { success: true };
        } else {
          const errorMsg = resData.message ||
            (resData.errors && Object.values(resData.errors).flat().join(', ')) ||
            'Gagal menghapus akun dari server.';
          return { success: false, error: errorMsg };
        }
      } catch (err) {
        console.error('Failed to delete account on API:', err);
        return { success: false, error: 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.' };
      }
    }

    // Local Storage fallback
    const updatedUsers = users.filter(u => u.id !== currentUser.id);
    setUsers(updatedUsers);
    localStorage.setItem('users', JSON.stringify(updatedUsers));
    logout();
    return { success: true };
  };

  const deleteLocalUser = (userId: string) => {
    const storedUsers = localStorage.getItem('users');
    const parsed: User[] = storedUsers ? JSON.parse(storedUsers) : [];

    const updatedUsers = parsed.filter(u => u.id !== userId);
    localStorage.setItem('users', JSON.stringify(updatedUsers));
    setUsers(updatedUsers);

    if (currentUser && currentUser.id === userId) {
      localStorage.removeItem('isLoggedIn');
      localStorage.removeItem('currentUser');
      setCurrentUser(null);
      localStorage.removeItem('token');
    }
  };

  const updateUserPassword = (email: string, newPassword: string, nameFallback?: string) => {
    const cleanEmail = email.trim().toLowerCase();
    const storedUsers = localStorage.getItem('users');
    const parsed: User[] = storedUsers ? JSON.parse(storedUsers) : [];

    const existingIndex = parsed.findIndex(
      (u) => u.email.trim().toLowerCase() === cleanEmail
    );

    if (existingIndex >= 0) {
      parsed[existingIndex] = { ...parsed[existingIndex], password: newPassword };
    } else {
      const storedCurrentUser = localStorage.getItem('currentUser');
      let userData: User = {
        id: Date.now().toString(),
        name: nameFallback || cleanEmail.split('@')[0],
        email: cleanEmail,
        phone: '',
        address: '',
        password: newPassword,
        memberSince: new Date().toISOString(),
      };

      if (storedCurrentUser) {
        const current = JSON.parse(storedCurrentUser);
        if (current.email && current.email.trim().toLowerCase() === cleanEmail) {
          userData = {
            ...userData,
            id: current.id || userData.id,
            name: current.name || userData.name,
            phone: current.phone || '',
            address: current.address || '',
            memberSince: current.memberSince || userData.memberSince,
          };
        }
      }

      parsed.push(userData);
    }

    localStorage.setItem('users', JSON.stringify(parsed));
    setUsers(parsed);
  };

  const updateProfile = async (
    updatedData: {
      name: string;
      phone: string;
      address: string;
      avatar?: string;
      fotoKtp?: string;
      fotoSim?: string;
    },
    userFallback?: User
  ): Promise<boolean> => {
    const activeUser = currentUser || userFallback;
    if (!activeUser) return false;

    const token = localStorage.getItem('token');
    const cleanEmail = (activeUser.email || '').trim().toLowerCase();

    // Save avatar to localStorage under user's email if provided (or delete if it's explicitly cleared)
    if (updatedData.avatar !== undefined) {
      if (updatedData.avatar) {
        localStorage.setItem(`user_avatar_${cleanEmail}`, updatedData.avatar);
      } else {
        localStorage.removeItem(`user_avatar_${cleanEmail}`);
      }
    }

    const currentAvatar = updatedData.avatar !== undefined
      ? updatedData.avatar
      : (localStorage.getItem(`user_avatar_${cleanEmail}`) || activeUser.avatar || '');

    if (token) {
      try {
        const formData = new FormData();
        formData.append('name', updatedData.name);
        formData.append('username', activeUser.username || activeUser.email.split('@')[0].replace(/[^a-zA-Z0-9]/g, ''));
        formData.append('email', activeUser.email);
        formData.append('number_phone', updatedData.phone);
        formData.append('address', updatedData.address);

        const dataURLtoBlob = (dataurl: string) => {
          const arr = dataurl.split(',');
          const mime = arr[0].match(/:(.*?);/)?.[1];
          const bstr = atob(arr[1]);
          let n = bstr.length;
          const u8arr = new Uint8Array(n);
          while (n--) {
            u8arr[n] = bstr.charCodeAt(n);
          }
          return new Blob([u8arr], { type: mime });
        };

        if (updatedData.avatar && updatedData.avatar.startsWith('data:')) {
          try {
            formData.append('avatar', dataURLtoBlob(updatedData.avatar), 'avatar.jpg');
          } catch (e) {
            console.error('Error parsing avatar base64:', e);
          }
        }

        if (updatedData.fotoKtp && updatedData.fotoKtp.startsWith('data:')) {
          try {
            formData.append('id_card', dataURLtoBlob(updatedData.fotoKtp), 'id_card.jpg');
          } catch (e) {
            console.error('Error parsing KTP base64:', e);
          }
        }

        if (updatedData.fotoSim && updatedData.fotoSim.startsWith('data:')) {
          try {
            formData.append('drive_licence', dataURLtoBlob(updatedData.fotoSim), 'drive_licence.jpg');
          } catch (e) {
            console.error('Error parsing SIM base64:', e);
          }
        }

        const response = await fetch('https://sewamobilyuk-api.exponic.site/api/updateProfile', {
          method: 'POST',
          headers: {
            'Accept': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: formData
        });

        const resData = await response.json();
        if (response.ok && resData.status === 'success') {
          const rawAvatar = resData.data?.avatar;
          const mappedAvatar = rawAvatar
            ? (rawAvatar.startsWith('http') ? rawAvatar : `https://sewamobilyuk-api.exponic.site/storage/${rawAvatar}`)
            : (currentAvatar || undefined);

          const rawIdCard = resData.data?.id_card;
          const mappedIdCard = rawIdCard
            ? (rawIdCard.startsWith('http') ? rawIdCard : `https://sewamobilyuk-api.exponic.site/storage/${rawIdCard}`)
            : (updatedData.fotoKtp || activeUser.fotoKtp);

          const rawDriveLicence = resData.data?.drive_licence;
          const mappedDriveLicence = rawDriveLicence
            ? (rawDriveLicence.startsWith('http') ? rawDriveLicence : `https://sewamobilyuk-api.exponic.site/storage/${rawDriveLicence}`)
            : (updatedData.fotoSim || activeUser.fotoSim);

          const updatedUser = {
            ...activeUser,
            name: updatedData.name,
            phone: updatedData.phone,
            address: updatedData.address,
            username: resData.data?.username || activeUser.username,
            avatar: mappedAvatar,
            fotoKtp: mappedIdCard,
            fotoSim: mappedDriveLicence,
          };
          setCurrentUser(updatedUser);
          localStorage.setItem('currentUser', JSON.stringify(updatedUser));
          return true;
        } else {
          console.warn('Profile update server response:', resData.message || 'Error dari server');
          return false;
        }
      } catch (err: any) {
        console.error('Failed to update profile on API:', err);
        return false;
      }
    }

    // Local Storage fallback
    const updatedUser = {
      ...activeUser,
      name: updatedData.name,
      phone: updatedData.phone,
      address: updatedData.address,
      avatar: currentAvatar || undefined,
      fotoKtp: updatedData.fotoKtp || activeUser.fotoKtp,
      fotoSim: updatedData.fotoSim || activeUser.fotoSim,
    };

    setCurrentUser(updatedUser);
    localStorage.setItem('currentUser', JSON.stringify(updatedUser));

    const storedUsers = localStorage.getItem('users');
    const parsed: User[] = storedUsers ? JSON.parse(storedUsers) : [];

    const existingIndex = parsed.findIndex(
      (u) => u.email.trim().toLowerCase() === cleanEmail
    );

    if (existingIndex >= 0) {
      parsed[existingIndex] = {
        ...parsed[existingIndex],
        name: updatedData.name,
        phone: updatedData.phone,
        address: updatedData.address,
        avatar: currentAvatar || undefined,
        fotoKtp: updatedData.fotoKtp || parsed[existingIndex].fotoKtp,
        fotoSim: updatedData.fotoSim || parsed[existingIndex].fotoSim,
      };
      localStorage.setItem('users', JSON.stringify(parsed));
      setUsers(parsed);
    } else {
      const newUserRecord: User = {
        ...updatedUser,
        password: '',
      };
      parsed.push(newUserRecord);
      localStorage.setItem('users', JSON.stringify(parsed));
      setUsers(parsed);
    }

    return true;
  };

  const logout = () => {
    // Clear authentication data
    localStorage.removeItem('token');
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('currentUser');
    setCurrentUser(null);
  };

  const register = async (userData: Partial<User>): Promise<boolean> => {
    const cleanEmail = (userData.email || '').trim().toLowerCase();

    try {
      const username = (cleanEmail.split('@')[0] || 'user').replace(/[^a-zA-Z0-9]/g, '') + '_' + Math.floor(1000 + Math.random() * 9000);
      const response = await fetch('https://sewamobilyuk-api.exponic.site/api/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          name: userData.name || '',
          username: username,
          email: cleanEmail,
          password: userData.password || '',
          password_confirmation: userData.password || ''
        })
      });

      const resData = await response.json();
      if (response.ok && resData.status === 'success') {
        // Save to local users array to preserve their real name, phone, etc.
        const newUser: User = {
          id: resData.data?.id?.toString() || Date.now().toString(),
          name: userData.name || '',
          email: cleanEmail,
          phone: userData.phone || '',
          address: userData.address || '',
          password: userData.password || '',
          memberSince: new Date().toISOString(),
          username: resData.data?.username || username,
        };

        const storedUsers = localStorage.getItem('users');
        const parsedUsers: User[] = storedUsers ? JSON.parse(storedUsers) : [];
        if (!parsedUsers.some(u => u.email.trim().toLowerCase() === cleanEmail)) {
          parsedUsers.push(newUser);
          localStorage.setItem('users', JSON.stringify(parsedUsers));
          setUsers(parsedUsers);
        }

        // Automatically login the registered user
        if (userData.email && userData.password) {
          const loggedIn = await login(userData.email, userData.password);
          if (loggedIn && (userData.phone || userData.address)) {
            const fallbackUser: User = {
              id: resData.data?.id?.toString() || Date.now().toString(),
              name: userData.name || '',
              email: cleanEmail,
              phone: userData.phone || '',
              address: userData.address || '',
              memberSince: new Date().toISOString(),
              username: resData.data?.username || username
            };
            await updateProfile({
              name: userData.name || '',
              phone: userData.phone || '',
              address: userData.address || ''
            }, fallbackUser);
          }
          return loggedIn;
        }
        return true;
      } else {
        // API explicitly returned an error (e.g. email or username already taken)
        alert(`Pendaftaran gagal: ${resData.message || 'Email atau username sudah terdaftar.'}`);
        return false;
      }
    } catch (err: any) {
      console.error('Failed to register on API:', err);
      // Tidak lakukan fallback lokal jika API offline — registrasi harus via server
      return false;
    }

    // Local Storage Mock fallback (Only if API server is offline/unreachable and user chose to proceed)
    const newUser: User = {
      id: Date.now().toString(),
      name: userData.name || '',
      email: cleanEmail,
      phone: userData.phone || '',
      address: userData.address || '',
      password: userData.password || '',
      memberSince: new Date().toISOString(),
    };

    const updatedUsers = [...users, newUser];
    setUsers(updatedUsers);
    localStorage.setItem('users', JSON.stringify(updatedUsers));

    setCurrentUser(newUser);
    localStorage.setItem('currentUser', JSON.stringify(newUser));
    localStorage.setItem('isLoggedIn', 'true');
    return true;
  };

  const checkAvailability = (carId: string, startDate: string, endDate: string): boolean => {
    const start = new Date(startDate);
    const end = new Date(endDate);

    const conflictingRentals = rentals.filter(rental => {
      if (rental.carId !== carId) return false;
      if (rental.status === 'cancelled' || rental.status === 'completed') return false;

      const rentalStart = new Date(rental.startDate);
      const rentalEnd = new Date(rental.endDate);

      return (start >= rentalStart && start <= rentalEnd) ||
        (end >= rentalStart && end <= rentalEnd) ||
        (start <= rentalStart && end >= rentalEnd);
    });

    return conflictingRentals.length === 0;
  };

  const createRental = async (rentalData: Omit<Rental, 'id' | 'createdAt' | 'status'>): Promise<string | null> => {
    if (!currentUser) return null;

    const token = localStorage.getItem('token');
    const fallbackId = `RNT-${Date.now()}`;

    if (token) {
      try {
        // If checkout files (KTP / SIM) are newly uploaded, first update profile to save them in database
        const isNewKtp = rentalData.fotoKtp?.startsWith('data:');
        const isNewSim = rentalData.fotoSim?.startsWith('data:');
        if (isNewKtp || isNewSim) {
          try {
            await updateProfile({
              name: currentUser.name,
              phone: currentUser.phone || rentalData.driverLicense || '',
              address: currentUser.address || rentalData.idNumber || '',
              fotoKtp: isNewKtp ? rentalData.fotoKtp : undefined,
              fotoSim: isNewSim ? rentalData.fotoSim : undefined
            });
          } catch (profileErr) {
            console.error('Failed to pre-upload document photos to profile:', profileErr);
          }
        }

        // Helper to format payment method for backend validation
        const getApiPaymentMethod = (pm: string): string => {
          const pmLower = pm.toLowerCase();
          if (pmLower.includes('cash')) return 'cash';
          if (pmLower.includes('qris') || pmLower.includes('transfer')) return 'transfer';
          if (pmLower.includes('gopay')) return 'GOPAY';
          if (pmLower.includes('bni')) return 'BNI_VA';
          return 'cash';
        };

        const carIdNum = Number(rentalData.carId);
        const pmFormatted = getApiPaymentMethod(rentalData.paymentMethod || 'cash');
        const latVal = Number(selectedShowroom?.latitude || -6.2921282);
        const lonVal = Number(selectedShowroom?.longitude || 107.2884609);

        // Build reservation payload — includes required latitude/longitude coordinates
        const reservationPayload = {
          data_car_id: carIdNum,
          start_date: rentalData.startDate,
          end_date: rentalData.endDate,
          payment_method: pmFormatted,
          latitude: latVal,
          longitude: lonVal,
        };

        console.log('[Reservation] Sending to API:', JSON.stringify(reservationPayload));
        console.log('[Reservation] Token:', token.substring(0, 20) + '...');
        console.log('[Reservation] carId:', carIdNum, '| paymentMethod:', pmFormatted);

        let response = await fetch('https://sewamobilyuk-api.exponic.site/api/add-reservation', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(reservationPayload)
        });

        let resText = await response.text();
        console.log('[Reservation] HTTP Status:', response.status);
        console.log('[Reservation] Raw response:', resText);

        let resData: any = {};
        try {
          resData = JSON.parse(resText);
        } catch {
          console.warn('[Reservation] Response is not JSON');
        }

        // Automatic fallback: If payment fails due to 409 or 422 (e.g. broken backend Midtrans key), 
        // retry as 'cash' so that the reservation is successfully registered in the database.
        if (!response.ok && pmFormatted !== 'cash') {
          console.warn('[Reservation] Direct payment failed. Retrying as cash fallback...');
          const retryPayload = {
            ...reservationPayload,
            payment_method: 'cash'
          };
          response = await fetch('https://sewamobilyuk-api.exponic.site/api/add-reservation', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Accept': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(retryPayload)
          });
          resText = await response.text();
          console.log('[Reservation Fallback] HTTP Status:', response.status);
          console.log('[Reservation Fallback] Raw response:', resText);
          try {
            resData = JSON.parse(resText);
          } catch { }
        }

        if (response.ok && (resData.status === 'success' || resData.id)) {
          // Sukses — ambil ID dari berbagai kemungkinan field
          const reservationData = resData.reservation || resData.data || {};
          const newId = reservationData.no_reservasi ||
            (reservationData.id ? reservationData.id.toString() : null) ||
            fallbackId;

          console.log('[Reservation] ✅ Success! ID:', newId);

          const paymentId = resData.payment?.id || resData.data?.payment?.id;
          const uploadTargetId = paymentId ? paymentId.toString() : newId;

          // Upload payment proof if provided
          if (rentalData.paymentProof && rentalData.paymentProof.startsWith('data:')) {
            try {
              console.log('[Reservation] Uploading payment proof for Payment ID:', uploadTargetId);
              const arr = rentalData.paymentProof.split(',');
              const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/jpeg';
              const bstr = atob(arr[1]);
              let n = bstr.length;
              const u8arr = new Uint8Array(n);
              while (n--) {
                u8arr[n] = bstr.charCodeAt(n);
              }
              const blob = new Blob([u8arr], { type: mime });
              const file = new File([blob], `proof_${uploadTargetId}.jpg`, { type: mime });

              const formData = new FormData();
              formData.append('proof_payment', file);

              const uploadResponse = await fetch(`https://sewamobilyuk-api.exponic.site/api/upload_pembayaran/${uploadTargetId}`, {
                method: 'POST',
                headers: {
                  'Accept': 'application/json',
                  'Authorization': `Bearer ${token}`
                },
                body: formData
              });

              const uploadResText = await uploadResponse.text();
              console.log('[Reservation] Upload proof response:', uploadResponse.status, uploadResText);
            } catch (uploadErr) {
              console.error('[Reservation] Failed to upload payment proof:', uploadErr);
            }
          }

          // Store in local storage
          const storedRentals = localStorage.getItem('rentals');
          let parsed: any[] = [];
          if (storedRentals) {
            try { parsed = JSON.parse(storedRentals); } catch (e) { }
          }
          parsed = parsed.filter((r: any) => r.id !== newId);
          parsed.push({
            ...rentalData,
            id: newId,
            customerId: currentUser.id,
            imageUrl: cars.find(car => car.id === rentalData.carId)?.imageUrl || '',
            status: ['QRIS', 'GOPAY', 'transfer'].includes(rentalData.paymentMethod || '') ? 'pending' : 'booked',
            createdAt: new Date().toISOString()
          });
          localStorage.setItem('rentals', JSON.stringify(parsed));

          // Refetch rental history and cars status
          await refreshData();
          return newId;
        } else {
          // Server returned error — log details and fall through to local fallback
          console.warn('[Reservation] ❌ API error:', resData.message, '| Full:', resText);
        }
      } catch (err) {
        console.error('[Reservation] Exception during API call, using local fallback:', err);
      }
    }

    // Local Storage Fallback
    const isAvailable = checkAvailability(rentalData.carId, rentalData.startDate, rentalData.endDate);
    if (!isAvailable) {
      return null;
    }

    const newRental: Rental = {
      ...rentalData,
      id: fallbackId,
      customerId: currentUser.id,
      imageUrl: cars.find(car => car.id === rentalData.carId)?.imageUrl || '',
      status: ['QRIS', 'transfer'].includes(rentalData.paymentMethod || '') ? 'pending' : 'booked',
      createdAt: new Date().toISOString(),
    };

    const updatedRentals = [...rentals, newRental];
    setRentals(updatedRentals);
    localStorage.setItem('rentals', JSON.stringify(updatedRentals));

    const updatedCars = cars.map(car =>
      car.id === rentalData.carId ? { ...car, available: false } : car
    );
    setCars(updatedCars);
    localStorage.setItem('cars', JSON.stringify(updatedCars));

    return fallbackId;
  };

  const updateRentalStatus = (rentalId: string, status: Rental['status']) => {
    const updatedRentals = rentals.map(rental =>
      rental.id === rentalId ? { ...rental, status } : rental
    );
    setRentals(updatedRentals);
    localStorage.setItem('rentals', JSON.stringify(updatedRentals));
  };

  const completeRental = (rentalId: string) => {
    const rental = rentals.find(r => r.id === rentalId);
    if (!rental) return;

    const updatedRentals = rentals.map(r =>
      r.id === rentalId ? { ...r, status: 'completed' as const } : r
    );
    setRentals(updatedRentals);
    localStorage.setItem('rentals', JSON.stringify(updatedRentals));

    const updatedCars = cars.map(car =>
      car.id === rental.carId ? { ...car, available: true } : car
    );
    setCars(updatedCars);
    localStorage.setItem('cars', JSON.stringify(updatedCars));
  };

  const cancelRental = async (rentalId: string): Promise<{ success: boolean; message?: string }> => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        console.log(`[Cancel Rental] Sending PATCH to /api/cancel-reserv/${rentalId}`);
        const response = await fetch(`https://sewamobilyuk-api.exponic.site/api/cancel-reserv/${rentalId}`, {
          method: 'PATCH',
          headers: {
            'Accept': 'application/json',
            'Authorization': `Bearer ${token}`
          }
        });

        const resText = await response.text();
        console.log(`[Cancel Rental] API Response status: ${response.status}`, resText);

        if (response.ok) {
          // Refresh list from API
          await refreshData();
          return { success: true };
        } else {
          let errorMsg = `Server error ${response.status}`;
          try {
            const parsed = JSON.parse(resText);
            if (parsed.message) errorMsg = parsed.message;
          } catch (e) { }
          return { success: false, message: errorMsg };
        }
      } catch (err: any) {
        console.error('Failed to cancel rental on API:', err);
        return { success: false, message: err.message || 'Koneksi jaringan gagal.' };
      }
    }

    // Local Storage fallback (Offline mode only)
    const updatedRentals = rentals.map(rental =>
      rental.id === rentalId ? { ...rental, status: 'cancelled' as const } : rental
    );
    setRentals(updatedRentals);
    localStorage.setItem('rentals', JSON.stringify(updatedRentals));

    // Make car available again
    const rental = rentals.find(r => r.id === rentalId);
    if (rental) {
      const updatedCars = cars.map(car =>
        car.id === rental.carId ? { ...car, available: true } : car
      );
      setCars(updatedCars);
      localStorage.setItem('cars', JSON.stringify(updatedCars));
    }
    return { success: true };
  };

  const getUserRentals = (): Rental[] => {
    if (!currentUser) return [];
    return rentals.filter(rental => rental.customerId === currentUser.id);
  };

  return (
    <AppContext.Provider
      value={{
        currentUser,
        cars: effectiveCars,
        rentals,
        login,
        logout,
        register,
        createRental,
        updateRentalStatus,
        checkAvailability,
        getUserRentals,
        completeRental,
        users,
        deleteAccount,
        updateUserPassword,
        updateProfile,
        deleteLocalUser,
        cancelRental,
        selectedShowroom,
        setSelectedShowroom,
        refreshData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
