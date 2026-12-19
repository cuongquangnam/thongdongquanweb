export const ROOMS = [
  {
    id: 'deluxe',
    name: 'Deluxe Twin / Double',
    price: 1100000,
    image: '/rooms/deluxe/01.jpg',
    images: [
      '/rooms/deluxe/01.jpg',
      '/rooms/deluxe/02.jpg',
      '/rooms/deluxe/03.jpg',
      '/rooms/deluxe/04.jpg',
      '/rooms/deluxe/05.jpg',
      '/rooms/deluxe/06.jpg',
      '/rooms/deluxe/07.jpg',
    ],
    total: 15,
    details: {
      size: 32,
      amenities: ['balcony', 'city', 'ac', 'bathroom', 'tv', 'soundproof', 'minibar', 'wifi'],
      beds: [],
    },
  },
  {
    id: 'premier',
    name: 'Premier Deluxe Double',
    price: 1500000,
    image: '/rooms/premier/01.jpg',
    images: [
      '/rooms/premier/01.jpg',
      '/rooms/premier/02.jpg',
      '/rooms/premier/03.jpg',
      '/rooms/premier/04.jpg',
      '/rooms/premier/05.jpg',
      '/rooms/premier/06.jpg',
    ],
    total: 2,
    details: {
      size: 35,
      amenities: ['balcony', 'city', 'bath', 'ac', 'bathroom', 'tv', 'soundproof', 'minibar', 'wifi'],
      beds: ['xlDouble'],
    },
  },
  {
    id: 'family',
    name: 'Family Suite',
    price: 2200000,
    image: '/rooms/family/01.jpg',
    images: [
      '/rooms/family/01.jpg',
      '/rooms/family/02.jpg',
      '/rooms/family/03.jpg',
      '/rooms/family/04.jpg',
      '/rooms/family/05.jpg',
      '/rooms/family/06.jpg',
      '/rooms/family/07.jpg',
      '/rooms/family/08.jpg',
      '/rooms/family/09.jpg',
      '/rooms/family/10.jpg',
    ],
    total: 2,
    details: {
      size: 61,
      amenities: ['ac', 'bathroom', 'tv', 'soundproof', 'minibar', 'wifi'],
      beds: ['bedroomTwins', 'bedroomXl', 'sofa'],
      bathrooms: 2,
    },
  },
  {
    id: 'queen',
    name: 'Queen Royal Suite',
    price: 2200000,
    image: '/rooms/queen/02.jpg',
    images: [
      '/rooms/queen/01.jpg',
      '/rooms/queen/02.jpg',
      '/rooms/queen/03.jpg',
      '/rooms/queen/04.jpg',
      '/rooms/queen/05.jpg',
      '/rooms/queen/06.jpg',
      '/rooms/queen/07.jpg',
      '/rooms/queen/08.jpg',
      '/rooms/queen/09.jpg',
      '/rooms/queen/10.jpg',
      '/rooms/queen/11.jpg',
      '/rooms/queen/12.jpg',
    ],
    total: 1,
    details: {
      size: 46,
      amenities: ['bath', 'ac', 'bathroom', 'tv', 'minibar', 'wifi'],
      beds: ['xlDouble'],
    },
  },
  {
    id: 'king',
    name: 'King Royal Suite',
    price: 2500000,
    image: '/rooms/king/01.jpg',
    images: [
      '/rooms/king/01.jpg',
      '/rooms/king/02.jpg',
      '/rooms/king/03.jpg',
      '/rooms/king/04.jpg',
      '/rooms/king/05.jpg',
      '/rooms/king/06.jpg',
      '/rooms/king/07.jpg',
    ],
    total: 1,
    details: {
      size: 33,
      amenities: ['balcony', 'city', 'bath', 'ac', 'bathroom', 'tv', 'minibar', 'wifi'],
      beds: ['xlDouble'],
    },
  },
];

export function roomById(id) {
  return ROOMS.find((room) => room.id === id) || null;
}

export function mapRoomName(value) {
  const text = String(value || '').toLowerCase();
  if (/\bking\b/.test(text)) return 'king';
  if (/\bqueen\b/.test(text)) return 'queen';
  if (/\bfamily\b/.test(text)) return 'family';
  if (/\bpremiere?\b/.test(text)) return 'premier';
  if (/\btriple\b/.test(text)) return null;
  if (/\bdeluxe\b/.test(text)) return 'deluxe';
  return null;
}

export function defaultInventory() {
  return Object.fromEntries(ROOMS.map((room) => [room.id, room.total]));
}

export function formatVnd(amount) {
  return new Intl.NumberFormat('vi-VN').format(amount);
}

export function formatRoomLines(rooms) {
  return (rooms || [])
    .map((item) => {
      const room = roomById(item.roomId);
      const name = room?.name || item.roomId;
      const units = Number(item.units) || 1;
      return units > 1 ? `${name} × ${units}` : name;
    })
    .filter(Boolean);
}
