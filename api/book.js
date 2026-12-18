import crypto from 'node:crypto';
import { availabilityForStay, createDirectBooking, markDirectPaid } from '../lib/db.js';
import { nightsBetween } from '../lib/dates.js';
import { isLocal } from '../lib/env.js';
import { readJson, requestOrigin, sendJson } from '../lib/http.js';
import { normalizeLanguage } from '../lib/language.js';
import { sendBookingMail } from '../lib/mail.js';
import { createPaymentUrl, ninepayConfigured } from '../lib/ninepay.js';
import { formatRoomLines, roomById } from '../lib/rooms.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed.' });
  const localCheckout = isLocal() && !ninepayConfigured();
  if (!ninepayConfigured() && !isLocal()) {
    return sendJson(res, 503, { error: 'Card and QR payment is not switched on yet.' });
  }
  const body = await readJson(req);
  const checkIn = String(body.checkIn || '');
  const checkOut = String(body.checkOut || '');
  const nights = nightsBetween(checkIn, checkOut);
  const guestName = String(body.guestName || '').trim();
  const email = String(body.email || '').trim();
  const phone = String(body.phone || '').trim();
  const language = normalizeLanguage(body.language);
  const requested = Array.isArray(body.rooms)
    ? body.rooms
    : body.roomId
      ? [{ roomId: body.roomId, units: 1 }]
      : [];
  const rooms = [];
  for (const item of requested) {
    const room = roomById(item.roomId);
    const units = Math.max(0, Math.min(20, Number(item.units) || 0));
    if (!room || units < 1) continue;
    rooms.push({ roomId: room.id, name: room.name, price: room.price, units });
  }
  if (!rooms.length || nights < 1 || nights > 30) {
    return sendJson(res, 400, { error: 'Choose rooms and a valid stay.' });
  }
  if (guestName.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || phone.length < 8) {
    return sendJson(res, 400, { error: 'Enter the guest name, email, and phone number.' });
  }

  const amount = rooms.reduce((sum, room) => sum + room.price * room.units * nights, 0);
  const invoice = `TDQ${Date.now().toString(36)}${crypto.randomBytes(2).toString('hex')}`.slice(0, 30).toUpperCase();
  try {
    const available = await availabilityForStay(checkIn, checkOut);
    for (const room of rooms) {
      const offer = available.find((item) => item.id === room.roomId);
      if (!offer || offer.available < room.units) {
        return sendJson(res, 409, { error: `${room.name} is no longer available for these dates.` });
      }
    }
    await createDirectBooking({
      reference: invoice,
      guestName,
      email,
      phone,
      checkIn,
      checkOut,
      amount,
      rooms: rooms.map((room) => ({ roomId: room.roomId, units: room.units })),
      language,
    });
  } catch (error) {
    return sendJson(res, error.status || 500, { error: error.message });
  }

  const origin = requestOrigin(req);
  if (localCheckout) {
    const { booking, alreadyPaid } = await markDirectPaid(invoice);
    if (booking && !alreadyPaid) {
      try {
        await sendBookingMail(booking);
      } catch (error) {
        console.error('Booking email failed', error);
      }
    }
    return sendJson(res, 200, {
      paymentUrl: `${origin}/book/result?status=paid&invoice=${encodeURIComponent(invoice)}`,
      invoice,
      amount,
      local: true,
    });
  }

  // 9Pay's Huỷ uses return_url with a failed result, same as their sample app.
  const returnUrl = `${origin}/api/pay/return`;
  const description = `${formatRoomLines(rooms).join(', ')} ${checkIn} to ${checkOut}`.slice(0, 255);
  const paymentUrl = createPaymentUrl({
    invoiceNo: invoice,
    amount,
    description,
    returnUrl,
    backUrl: returnUrl,
  });
  return sendJson(res, 200, { paymentUrl, invoice, amount });
}
