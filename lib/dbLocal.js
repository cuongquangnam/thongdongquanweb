import fs from 'node:fs';
import path from 'node:path';
import { eachNight } from './dates.js';
import { ROOMS, defaultInventory } from './rooms.js';

const STORE_PATH = path.join(process.cwd(), '.data', 'store.json');
const HOLD_MS = 30 * 60 * 1000;

function emptyStore() {
  return {
    inventory: defaultInventory(),
    bookings: [],
    settings: {},
  };
}

function normalizeStore(input) {
  const store = { ...emptyStore(), ...(input || {}) };
  if (!store.inventory || typeof store.inventory !== 'object' || Array.isArray(store.inventory)) {
    store.inventory = defaultInventory();
  }
  if (!Array.isArray(store.bookings)) store.bookings = [];
  if (!store.settings || typeof store.settings !== 'object' || Array.isArray(store.settings)) {
    store.settings = {};
  }
  store.bookings = store.bookings.map((row) => ({
    ...row,
    booking_rooms: Array.isArray(row?.booking_rooms) ? row.booking_rooms : [],
  }));
  return store;
}

function readStore() {
  try {
    return normalizeStore(JSON.parse(fs.readFileSync(STORE_PATH, 'utf8')));
  } catch {
    return emptyStore();
  }
}

function writeStore(store) {
  fs.mkdirSync(path.dirname(STORE_PATH), { recursive: true });
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2));
}

function bookingBlocks(booking, now) {
  if (booking.source === 'direct') {
    if (booking.status === 'paid') return true;
    if (booking.status !== 'pending') return false;
    return now - Date.parse(booking.created_at) < HOLD_MS;
  }
  return ['confirmed', 'operational', 'completed', 'onrequest', 'outstanding', 'paid', 'unsettled'].includes(booking.status);
}

function mapDirectBooking(data) {
  const rooms = (data.booking_rooms || []).map((item) => ({
    roomId: item.room_id,
    units: item.units || 1,
  }));
  return {
    invoice: data.reference,
    guestName: data.guest_name,
    email: data.email,
    phone: data.phone,
    roomId: rooms[0]?.roomId,
    rooms,
    checkIn: data.check_in,
    checkOut: data.check_out,
    amount: data.amount,
    status: data.status,
    language: data.language === 'vi' ? 'vi' : 'en',
  };
}

function listed(rows) {
  return (rows || []).map((row) => ({
    id: row.reference,
    guestName: row.guest_name,
    email: row.email || '',
    phone: row.phone || '',
    channel: row.channel || (row.source === 'direct' ? 'Website' : ''),
    source: row.source,
    checkIn: row.check_in,
    checkOut: row.check_out,
    amount: row.amount,
    status: row.status,
    channelUpdated: row.channel_updated,
    rooms: (row.booking_rooms || []).map((room) => ({ roomId: room.room_id, units: room.units })),
    roomId: row.booking_rooms?.[0]?.room_id,
  }));
}

export async function getInventory() {
  const store = readStore();
  if (!store.inventory || !Object.keys(store.inventory).length) {
    store.inventory = defaultInventory();
    writeStore(store);
  }
  return { ...defaultInventory(), ...store.inventory };
}

export async function availabilityForStay(checkIn, checkOut) {
  const store = readStore();
  const now = Date.now();
  const inventory = await getInventory();
  const blocking = store.bookings.filter((booking) => (
    booking.check_in < checkOut
    && booking.check_out > checkIn
    && bookingBlocks(booking, now)
  ));
  const nights = eachNight(checkIn, checkOut);
  return ROOMS.map((room) => {
    const total = Number(inventory[room.id] ?? room.total);
    let left = total;
    for (const night of nights) {
      const used = blocking.reduce((sum, booking) => {
        if (booking.check_in > night || night >= booking.check_out) return sum;
        const line = booking.booking_rooms?.find((item) => item.room_id === room.id);
        return sum + (line?.units || 0);
      }, 0);
      left = Math.min(left, Math.max(0, total - used));
    }
    return {
      id: room.id,
      name: room.name,
      price: room.price,
      image: room.image,
      images: room.images || [room.image],
      total,
      available: left,
    };
  });
}

export async function saveChannelBookings(incoming) {
  const store = readStore();
  const known = new Map(store.bookings.map((row) => [row.reference, row.source]));
  let added = 0;
  let updated = 0;
  for (const [reference, rows] of incoming) {
    if (known.get(reference) === 'direct') continue;
    if (known.get(reference) === 'channel') updated += 1;
    else added += 1;
    const first = rows[0];
    store.bookings = store.bookings.filter((row) => row.reference !== reference);
    store.bookings.push({
      reference,
      source: 'channel',
      guest_name: first.guestName || '',
      email: '',
      phone: '',
      channel: first.channel || '',
      check_in: first.checkIn,
      check_out: first.checkOut,
      status: first.status,
      amount: first.amount || 0,
      language: 'en',
      channel_updated: false,
      created_at: new Date().toISOString(),
      booking_rooms: rows.map((row) => ({ room_id: row.roomId, units: row.units || 1 })),
    });
  }
  const lastImportAt = new Date().toISOString();
  store.settings.last_import_at = lastImportAt;
  writeStore(store);
  return { added, updated, lastImportAt };
}

export async function createDirectBooking(booking) {
  const rooms = (booking.rooms || []).map((item) => ({
    room_id: item.roomId,
    units: Math.max(1, Number(item.units) || 1),
  }));
  if (!rooms.length) {
    const error = new Error('Choose at least one room.');
    error.status = 400;
    throw error;
  }
  const store = readStore();
  if (store.bookings.some((row) => row.reference === booking.reference)) {
    const error = new Error('That booking already exists.');
    error.status = 409;
    throw error;
  }
  store.bookings.push({
    reference: booking.reference,
    source: 'direct',
    guest_name: booking.guestName,
    email: booking.email,
    phone: booking.phone,
    channel: '',
    check_in: booking.checkIn,
    check_out: booking.checkOut,
    status: 'pending',
    amount: booking.amount,
    language: booking.language === 'vi' ? 'vi' : 'en',
    channel_updated: false,
    created_at: new Date().toISOString(),
    booking_rooms: rooms,
  });
  writeStore(store);
}

export async function cancelPendingBooking(invoice) {
  const reference = String(invoice || '').trim().toUpperCase();
  if (!reference) return { deleted: false };
  const store = readStore();
  const index = store.bookings.findIndex((row) => (
    row.reference === reference && row.source === 'direct' && row.status === 'pending'
  ));
  if (index < 0) return { deleted: false };
  store.bookings.splice(index, 1);
  writeStore(store);
  return { deleted: true };
}

export async function markDirectPaid(invoice) {
  const store = readStore();
  const booking = store.bookings.find((row) => row.reference === invoice);
  if (!booking) return { booking: null, alreadyPaid: false };
  if (booking.source === 'direct' && booking.status === 'pending') {
    booking.status = 'paid';
    booking.paid_at = new Date().toISOString();
    writeStore(store);
    return { booking: mapDirectBooking(booking), alreadyPaid: false };
  }
  return {
    booking: mapDirectBooking(booking),
    alreadyPaid: booking.status === 'paid',
  };
}

export async function markChannelUpdated(reference) {
  const store = readStore();
  const booking = store.bookings.find((row) => row.reference === reference);
  if (booking) {
    booking.channel_updated = true;
    writeStore(store);
  }
}

export async function saveInventory(inventory) {
  const store = readStore();
  store.inventory = { ...defaultInventory(), ...inventory };
  writeStore(store);
}

export async function adminSnapshot() {
  const store = readStore();
  const inventory = await getInventory();
  const direct = store.bookings
    .filter((row) => row.source === 'direct')
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  const bookings = [...store.bookings].sort((a, b) => String(b.check_in).localeCompare(String(a.check_in)));
  return {
    inventory,
    lastImportAt: store.settings.last_import_at || null,
    channelCount: store.bookings.filter((row) => row.source === 'channel').length,
    bookings: listed(bookings),
    direct: listed(direct),
  };
}
