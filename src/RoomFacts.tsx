import { roomById } from '../lib/rooms.js';

type Language = 'en' | 'vi';

const amenities = {
  en: {
    balcony: 'Balcony',
    city: 'City view',
    bath: 'Bath',
    ac: 'Air conditioning',
    bathroom: 'Private bathroom',
    tv: 'Flat-screen TV',
    soundproof: 'Soundproofing',
    minibar: 'Minibar',
    wifi: 'Free WiFi',
  },
  vi: {
    balcony: 'Ban công',
    city: 'Nhìn ra thành phố',
    bath: 'Bồn tắm',
    ac: 'Điều hòa',
    bathroom: 'Phòng tắm riêng',
    tv: 'TV màn hình phẳng',
    soundproof: 'Cách âm',
    minibar: 'Minibar',
    wifi: 'WiFi miễn phí',
  },
} as const;

const beds = {
  en: {
    xlDouble: '1 extra-large double bed',
    bedroomTwins: 'Bedroom 1: 2 single beds',
    bedroomXl: 'Bedroom 2: 1 extra-large double bed',
    sofa: 'Living room: 1 sofa bed',
  },
  vi: {
    xlDouble: '1 giường đôi ngoại cỡ',
    bedroomTwins: 'Phòng ngủ 1: 2 giường đơn',
    bedroomXl: 'Phòng ngủ 2: 1 giường đôi ngoại cỡ',
    sofa: 'Phòng khách: 1 giường sofa',
  },
} as const;

type AmenityId = keyof typeof amenities.en;
type BedId = keyof typeof beds.en;

type RoomDetails = {
  size: number;
  amenities: string[];
  beds: string[];
  bathrooms?: number;
};

function isAmenity(value: string): value is AmenityId {
  return value in amenities.en;
}

function isBed(value: string): value is BedId {
  return value in beds.en;
}

function Icon({ name }: { name: string }) {
  const common = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  if (name === 'size') {
    return (
      <svg {...common}>
        <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
      </svg>
    );
  }
  if (name === 'balcony') {
    return (
      <svg {...common}>
        <path d="M4 10h16M6 10v8M10 10v8M14 10v8M18 10v8M4 18h16M8 10V7h8v3" />
      </svg>
    );
  }
  if (name === 'city') {
    return (
      <svg {...common}>
        <path d="M3 21h18M5 21V9l5-3v15M14 21V11h5v10M8 12h.01M8 16h.01" />
      </svg>
    );
  }
  if (name === 'bath') {
    return (
      <svg {...common}>
        <path d="M4 13h16v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-3zM6 13V7a2 2 0 0 1 2-2h1" />
      </svg>
    );
  }
  if (name === 'ac') {
    return (
      <svg {...common}>
        <path d="M12 2v20M4.9 6.5l14.2 11M19.1 6.5 4.9 17.5" />
      </svg>
    );
  }
  if (name === 'bathroom') {
    return (
      <svg {...common}>
        <path d="M5 20h14M7 20V9a3 3 0 0 1 6 0M10 6V4M8 9h4M12 12v1.5M15 12v1.5M18 12v1.5" />
      </svg>
    );
  }
  if (name === 'tv') {
    return (
      <svg {...common}>
        <rect x="3" y="6" width="18" height="12" rx="2" />
        <path d="M8 21h8" />
      </svg>
    );
  }
  if (name === 'soundproof') {
    return (
      <svg {...common}>
        <path d="M11 5 6 9H3v6h3l5 4V5z" />
        <path d="m16.5 9.5 5 5M21.5 9.5l-5 5" />
      </svg>
    );
  }
  if (name === 'minibar') {
    return (
      <svg {...common}>
        <path d="M8 3h8l-1.2 6.4a3.2 3.2 0 0 1-5.6 0L8 3zM12 12.4V19M9 21h6" />
      </svg>
    );
  }
  if (name === 'wifi') {
    return (
      <svg {...common}>
        <path d="M5 12.5a10 10 0 0 1 14 0M8.2 15.6a6 6 0 0 1 7.6 0M12 19h.01" />
      </svg>
    );
  }
  return null;
}

export default function RoomFacts({ roomId, language }: { roomId: string; language: Language }) {
  const details = roomById(roomId)?.details as RoomDetails | undefined;
  if (!details) return null;
  const amenityLabels = amenities[language];
  const bedLabels = beds[language];
  const bedLines = details.beds.filter(isBed).map((id) => bedLabels[id]);
  const roomSize = language === 'vi' ? `Diện tích: ${details.size} m²` : `Room size: ${details.size} m²`;
  const bathroomLine = details.bathrooms
    ? language === 'vi'
      ? `Phòng tắm: ${details.bathrooms}`
      : `Bathrooms: ${details.bathrooms}`
    : null;

  return (
    <div className="room-facts">
      <div className="room-specs">
        <p className="room-size">{roomSize}</p>
        {bedLines.length > 0 && (
          <ul className="room-beds">
            {bedLines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        )}
        {bathroomLine && <p className="room-baths">{bathroomLine}</p>}
      </div>
      <ul className="room-amenities">
        {details.amenities.filter(isAmenity).map((id) => (
          <li key={id}>
            <Icon name={id} />
            <span>{amenityLabels[id]}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
