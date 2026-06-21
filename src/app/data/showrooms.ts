export interface Showroom {
  id: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  mapUrl: string;
  latitude: string;
  longitude: string;
  serviceRadius: number;
}

// Data cabang sesuai dengan API: GET /api/branches
// {
//   id: 1, branch_name: "cabang Bekasi", city: "Kabupaten Bekasi",
//   address: "Karawang Barat", latitude: "-6.3086545", longitude: "107.1697862"
// },
// {
//   id: 2, branch_name: "cabang Karawang", city: "Kabupaten Karawang",
//   address: "Karawang Barat", latitude: "-6.2921282", longitude: "107.2884609"
// }
export const showrooms: Showroom[] = [
  {
    id: "1",
    name: "Cabang Karawang",
    city: "Kabupaten Karawang",
    address: "Karawang Barat, Kabupaten Karawang, Jawa Barat",
    phone: "0812-3456-7890",
    mapUrl: "https://maps.google.com/?q=-6.2921282,107.2884609",
    latitude: "-6.2921282",
    longitude: "107.2884609",
    serviceRadius: 50,
  },
  {
    id: "2",
    name: "Cabang Bekasi",
    city: "Kabupaten Bekasi",
    address: "Karawang Barat, Kabupaten Bekasi, Jawa Barat",
    phone: "0812-9876-5432",
    mapUrl: "https://maps.google.com/?q=-6.3086545,107.1697862",
    latitude: "-6.3086545",
    longitude: "107.1697862",
    serviceRadius: 50,
  },
];
