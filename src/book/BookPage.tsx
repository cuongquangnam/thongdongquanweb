import { FormEvent, useEffect, useState } from 'react';
import '../App.css';
import { readStoredLanguage, storeLanguage } from '../../lib/language.js';
import { formatRoomLines, formatVnd } from '../../lib/rooms.js';
import RoomFacts from '../RoomFacts';

type RoomOffer = {
  id: string;
  name: string;
  price: number;
  image: string;
  images?: string[];
  available: number;
};

type Availability = {
  nights: number;
  rooms: RoomOffer[];
};

type Language = 'en' | 'vi';

const copy = {
  en: {
    availableRooms: 'Available rooms',
    checkIn: 'Check in',
    checkOut: 'Check out',
    check: 'Check',
    checking: 'Checking',
    available: (count: number) => `${count} available`,
    soldOut: 'Sold out',
    perNight: 'VND / night',
    roomsLabel: 'Rooms',
    guestDetails: 'Guest details',
    nights: (count: number) => `${count} night${count === 1 ? '' : 's'}`,
    fullName: 'Full name',
    email: 'Email',
    phone: 'Phone',
    continue: 'Continue to payment',
    payNote: 'You will pay on 9Pay by card, QR, or another method, then return here.',
    loadError: 'Could not load availability.',
    payError: 'Could not start payment.',
    selectRooms: 'Choose at least one room.',
    prevImage: 'Previous photo',
    nextImage: 'Next photo',
    decreaseRooms: 'Fewer rooms',
    increaseRooms: 'More rooms',
    invoice: 'Invoice',
    status: 'Status',
    statusPaid: 'Paid',
    statusCancelled: 'Cancelled',
    statusFailed: 'Failed',
    statusOther: 'Unknown',
    home: 'Return to the hotel site',
    help: 'Need help? Call 0916134599',
    lobbyAlt: 'The lobby of Thong Dong Quán',
    results: {
      paid: {
        title: 'Booking confirmed',
        body: 'Thank you for booking with us. Your payment is complete and your stay is confirmed. A confirmation email with your booking details has been sent to you.',
        action: 'Back to availability',
      },
      cancelled: {
        title: 'Payment cancelled',
        body: 'You left the payment page before finishing. No charge was recorded. You can choose the dates again whenever you are ready.',
        action: 'Choose dates again',
      },
      failed: {
        title: 'Payment was not completed',
        body: 'The payment did not go through. No charge was recorded. You can try again with the same dates.',
        action: 'Try again',
      },
      other: {
        title: 'We could not confirm the payment',
        body: 'The payment result could not be verified. If you were charged, please contact the hotel with your invoice number and we will help.',
        action: 'Back to availability',
      },
    },
  },
  vi: {
    availableRooms: 'Phòng còn trống',
    checkIn: 'Nhận phòng',
    checkOut: 'Trả phòng',
    check: 'Kiểm tra',
    checking: 'Đang kiểm tra',
    available: (count: number) => `Còn ${count} phòng`,
    soldOut: 'Hết phòng',
    perNight: 'VND / đêm',
    roomsLabel: 'Số phòng',
    guestDetails: 'Thông tin khách',
    nights: (count: number) => `${count} đêm`,
    fullName: 'Họ và tên',
    email: 'Email',
    phone: 'Điện thoại',
    continue: 'Tiếp tục thanh toán',
    payNote: 'Quý khách sẽ thanh toán trên 9Pay bằng thẻ, QR hoặc phương thức khác, rồi quay lại đây.',
    loadError: 'Không tải được tình trạng phòng.',
    payError: 'Không bắt đầu được thanh toán.',
    selectRooms: 'Vui lòng chọn ít nhất một phòng.',
    prevImage: 'Ảnh trước',
    nextImage: 'Ảnh sau',
    decreaseRooms: 'Giảm số phòng',
    increaseRooms: 'Tăng số phòng',
    invoice: 'Hóa đơn',
    status: 'Trạng thái',
    statusPaid: 'Đã thanh toán',
    statusCancelled: 'Đã hủy',
    statusFailed: 'Không thành công',
    statusOther: 'Chưa xác định',
    home: 'Về trang khách sạn',
    help: 'Cần hỗ trợ? Gọi 0916134599',
    lobbyAlt: 'Sảnh Thong Dong Quán',
    results: {
      paid: {
        title: 'Đặt phòng đã được xác nhận',
        body: 'Cảm ơn quý khách đã đặt phòng. Thanh toán đã hoàn tất và kỳ nghỉ của quý khách đã được xác nhận. Email xác nhận kèm chi tiết đặt phòng đã được gửi đến quý khách.',
        action: 'Quay lại chọn phòng',
      },
      cancelled: {
        title: 'Thanh toán đã hủy',
        body: 'Quý khách đã rời trang thanh toán trước khi hoàn tất. Không phát sinh khoản phí nào. Quý khách có thể chọn lại ngày khi sẵn sàng.',
        action: 'Chọn lại ngày',
      },
      failed: {
        title: 'Thanh toán chưa hoàn tất',
        body: 'Thanh toán không thành công. Không phát sinh khoản phí nào. Quý khách có thể thử lại với cùng ngày.',
        action: 'Thử lại',
      },
      other: {
        title: 'Không xác nhận được thanh toán',
        body: 'Kết quả thanh toán chưa thể xác minh. Nếu quý khách đã bị trừ tiền, vui lòng liên hệ khách sạn kèm số hóa đơn để được hỗ trợ.',
        action: 'Quay lại chọn phòng',
      },
    },
  },
} as const;

function vietnamDate(daysFromToday: number) {
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  const date = new Date(`${today}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + daysFromToday);
  return date.toISOString().slice(0, 10);
}

function resultCopy(status: string | null, language: Language) {
  const texts = copy[language].results;
  if (status === 'paid') return { ...texts.paid, tone: 'paid' as const };
  if (status === 'cancelled') return { ...texts.cancelled, tone: 'missed' as const };
  if (status === 'failed') return { ...texts.failed, tone: 'missed' as const };
  return { ...texts.other, tone: 'missed' as const };
}

function RoomGallery({
  images,
  name,
  prevLabel,
  nextLabel,
}: {
  images: string[];
  name: string;
  prevLabel: string;
  nextLabel: string;
}) {
  const slides = images.length ? images : [];
  const [index, setIndex] = useState(0);
  const current = slides.length ? index % slides.length : 0;

  if (!slides.length) return null;

  function shift(delta: number) {
    setIndex((value) => (value + delta + slides.length) % slides.length);
  }

  return (
    <div className="desk-room-gallery">
      {slides.map((src, slide) => (
        <img
          key={src}
          src={src}
          alt={slide === current ? name : ''}
          className={slide === current ? 'is-active' : undefined}
          aria-hidden={slide === current ? undefined : true}
        />
      ))}
      {slides.length > 1 && (
        <>
          <button type="button" className="desk-room-nav is-prev" aria-label={prevLabel} onClick={() => shift(-1)}>‹</button>
          <button type="button" className="desk-room-nav is-next" aria-label={nextLabel} onClick={() => shift(1)}>›</button>
          <span className="desk-room-count">{current + 1}/{slides.length}</span>
        </>
      )}
    </div>
  );
}

export default function BookPage() {
  const params = new URLSearchParams(window.location.search);
  const resultStatus = window.location.pathname.startsWith('/book/result') ? params.get('status') : null;
  const invoice = params.get('invoice') || '';
  const [language, setLanguage] = useState<Language>(() => readStoredLanguage());
  const t = copy[language];
  const result = resultStatus ? resultCopy(resultStatus, language) : null;
  const [checkIn, setCheckIn] = useState(vietnamDate(0));
  const [checkOut, setCheckOut] = useState(vietnamDate(1));
  const [availability, setAvailability] = useState<Availability | null>(null);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [guestName, setGuestName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  const [loading, setLoading] = useState(false);

  async function loadAvailability(event?: FormEvent) {
    event?.preventDefault();
    setError('');
    setChecking(true);
    try {
      const response = await fetch(`/api/availability?checkIn=${checkIn}&checkOut=${checkOut}`);
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || t.loadError);
      setAvailability(body);
      setQuantities({});
    } catch (err) {
      setAvailability(null);
      setError(err instanceof Error ? err.message : t.loadError);
    } finally {
      setChecking(false);
    }
  }

  useEffect(() => {
    if (!resultStatus) loadAvailability();
  }, []);

  function setRoomQuantity(roomId: string, available: number, next: number) {
    const units = Math.max(0, Math.min(available, next));
    setQuantities((current) => {
      const updated = { ...current };
      if (units < 1) delete updated[roomId];
      else updated[roomId] = units;
      return updated;
    });
  }

  async function pay(event: FormEvent) {
    event.preventDefault();
    setError('');
    const rooms = Object.entries(quantities)
      .filter(([, units]) => units > 0)
      .map(([roomId, units]) => ({ roomId, units }));
    if (!rooms.length) {
      setError(t.selectRooms);
      return;
    }
    setLoading(true);
    try {
      const response = await fetch('/api/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ checkIn, checkOut, rooms, guestName, email, phone, language }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || t.payError);
      window.location.href = body.paymentUrl;
    } catch (err) {
      setError(err instanceof Error ? err.message : t.payError);
      setLoading(false);
    }
  }

  function toggleLanguage() {
    setLanguage(storeLanguage(language === 'en' ? 'vi' : 'en'));
  }

  const selectedRooms = (availability?.rooms || [])
    .map((room) => ({ ...room, units: quantities[room.id] || 0 }))
    .filter((room) => room.units > 0);
  const amount = selectedRooms.reduce(
    (sum, room) => sum + room.price * room.units * (availability?.nights || 0),
    0,
  );
  const selectionSummary = formatRoomLines(
    selectedRooms.map((room) => ({ roomId: room.id, units: room.units })),
  ).join(' · ');

  return (
    <div className="desk" lang={language}>
      <header className="desk-bar">
        <a href="/">Thong Dong Quán</a>
        <div className="desk-bar-actions">
          <button className="language-toggle desk-language" type="button" onClick={toggleLanguage} aria-label="Toggle language">
            {language === 'en' ? 'VI' : 'EN'}
          </button>
        </div>
      </header>
      <main className="desk-main">
        {result ? (
          <section className={`book-result is-${result.tone}`} aria-live="polite">
            <div className="book-result-media">
              <img src="/lobby-hd.jpg" alt={t.lobbyAlt} />
            </div>
            <div className="book-result-body">
              <p className="book-result-eyebrow">Thong Dong Quán</p>
              <h1>{result.title}</h1>
              <p className="book-result-copy">{result.body}</p>
              {invoice && (
                <dl className="book-result-meta">
                  <div>
                    <dt>{t.invoice}</dt>
                    <dd>{invoice}</dd>
                  </div>
                  <div>
                    <dt>{t.status}</dt>
                    <dd className="status">
                      {resultStatus === 'paid' ? t.statusPaid
                        : resultStatus === 'cancelled' ? t.statusCancelled
                          : resultStatus === 'failed' ? t.statusFailed
                            : t.statusOther}
                    </dd>
                  </div>
                </dl>
              )}
              <div className="book-result-actions">
                <a className="desk-button" href="/book">{result.action}</a>
                <a className="desk-text" href="/">{t.home}</a>
              </div>
              <p className="book-result-contact">{t.help}</p>
            </div>
          </section>
        ) : (
          <>
            <section className="desk-card">
              <h1>{t.availableRooms}</h1>
              <form className="desk-dates" onSubmit={loadAvailability}>
                <label>{t.checkIn}<input type="date" value={checkIn} onChange={(event) => setCheckIn(event.target.value)} required disabled={checking} /></label>
                <label>{t.checkOut}<input type="date" value={checkOut} onChange={(event) => setCheckOut(event.target.value)} required disabled={checking} /></label>
                <button className={`desk-button${checking ? ' is-loading' : ''}`} type="submit" disabled={checking} aria-busy={checking}>
                  {checking && <span className="desk-spinner" aria-hidden="true" />}
                  <span>{checking ? t.checking : t.check}</span>
                </button>
              </form>
              {error && <p className="desk-error">{error}</p>}
              <div className={`desk-rooms${checking ? ' is-loading' : ''}`}>
                {availability?.rooms.map((item) => {
                  const units = quantities[item.id] || 0;
                  const images = item.images?.length ? item.images : [item.image];
                  const soldOut = item.available < 1;
                  return (
                    <article key={item.id} className={`desk-room${units > 0 ? ' is-selected' : ''}${soldOut ? ' is-soldout' : ''}`}>
                      <RoomGallery
                        images={images}
                        name={item.name}
                        prevLabel={t.prevImage}
                        nextLabel={t.nextImage}
                      />
                      <div className="desk-room-body">
                        <div className="desk-room-top">
                          <div className="desk-room-copy">
                            <strong>{item.name}</strong>
                            <em>{formatVnd(item.price)} {t.perNight}</em>
                            <small>{soldOut ? t.soldOut : t.available(item.available)}</small>
                          </div>
                          <div className="desk-room-qty">
                            <span>{t.roomsLabel}</span>
                            <div className="desk-qty-controls">
                              <button
                                type="button"
                                aria-label={t.decreaseRooms}
                                disabled={checking || units < 1}
                                onClick={() => setRoomQuantity(item.id, item.available, units - 1)}
                              >
                                −
                              </button>
                              <strong>{units}</strong>
                              <button
                                type="button"
                                aria-label={t.increaseRooms}
                                disabled={checking || soldOut || units >= item.available}
                                onClick={() => setRoomQuantity(item.id, item.available, units + 1)}
                              >
                                +
                              </button>
                            </div>
                          </div>
                        </div>
                        <RoomFacts roomId={item.id} language={language} />
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
            {selectedRooms.length > 0 && (
              <section className="desk-card">
                <h2>{t.guestDetails}</h2>
                <p>{selectionSummary} · {t.nights(availability?.nights || 0)} · {formatVnd(amount)} VND</p>
                <form className="desk-form" onSubmit={pay}>
                  <label>{t.fullName}<input value={guestName} onChange={(event) => setGuestName(event.target.value)} required /></label>
                  <label>{t.email}<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
                  <label>{t.phone}<input value={phone} onChange={(event) => setPhone(event.target.value)} required /></label>
                  <button className="desk-button" type="submit" disabled={loading}>{t.continue}</button>
                </form>
                <p className="desk-note">{t.payNote}</p>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
