export interface Car {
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

export interface Rental {
  id: string;
  carId: string;
  carModel: string;
  carUnit: string;
  startDate: string;
  endDate: string;
  duration: number;
  totalCost: number;
  status: 'booked' | 'ongoing' | 'completed';
  imageUrl: string;
  location?: {
    lat: number;
    lng: number;
  };
  driverLicense?: string;
  idNumber?: string;
  fotoKtp?: string;
  fotoSim?: string;
}

// Minimal fallback data — only used when the API is completely unreachable.
// The real car list comes from the backend database via /api/show.
export const mockCars: Car[] = [
  {
    id: '1',
    model: 'Toyota Avanza 1.3 G MT',
    unitName: 'B 1234 XYZ',
    dailyPrice: 350000,
    imageUrl: '/images/Avanza-1.png',
    images: ['/images/Avanza-1.png'],
    available: true,
    transmission: 'Manual',
    fuel: 'Bensin',
    seats: 7,
    description: 'MPV keluarga yang luas, cocok untuk perjalanan grup.',
    year: 2023,
    color: 'Silver Metallic',
    licensePlate: 'B 1234 XYZ',
    category: 'MPV',
    condition: 'Sangat Baik'
  },
  {
    id: '2',
    model: 'Honda Civic 1.5 Turbo CVT',
    unitName: 'B 5678 ABC',
    dailyPrice: 500000,
    imageUrl: '/images/Civic-2.png',
    images: ['/images/Civic-2.png'],
    available: true,
    transmission: 'Automatic',
    fuel: 'Bensin',
    seats: 5,
    description: 'Sedan modern dengan efisiensi bahan bakar tinggi dan interior premium.',
    year: 2024,
    color: 'Pearl White',
    licensePlate: 'B 5678 ABC',
    category: 'Sedan',
    condition: 'Excellent'
  },
  {
    id: '3',
    model: 'Mitsubishi Xpander Sport AT',
    unitName: 'B 9012 DEF',
    dailyPrice: 400000,
    imageUrl: '/images/Xpander-3.png',
    images: ['/images/Xpander-3.png'],
    available: true,
    transmission: 'Automatic',
    fuel: 'Bensin',
    seats: 7,
    description: 'MPV serbaguna dengan desain modern dan fitur keamanan canggih.',
    year: 2023,
    color: 'Titanium Gray',
    licensePlate: 'B 9012 DEF',
    category: 'MPV',
    condition: 'Baik'
  }
];
