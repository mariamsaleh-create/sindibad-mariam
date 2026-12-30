import { trips } from "../data/homeData";

function actor() {
  for (const storage of [localStorage, sessionStorage]) {
    try {
      const user = JSON.parse(storage.getItem("user") || "null");
      if (storage.getItem("token") && user?.email) return user;
    } catch {
      // Ignore an invalid saved session.
    }
  }
  throw new Error("AUTH");
}

function database(user) {
  const key = "sindibad:demo-payments:v1:" + user.email.toLowerCase();
  const raw = localStorage.getItem(key);
  const data = raw ? JSON.parse(raw) : { bookings: [], payments: [] };
  return { key, data };
}

export async function createDemoBooking({ tripId, numberOfGuests }) {
  const user = actor();
  if (!["tourist", "admin"].includes(user.role)) throw new Error("ROLE");
  const trip = trips.find((item) => String(item.id) === String(tripId));
  if (!trip) throw new Error("TRIP");
  if (!Number.isInteger(numberOfGuests) || numberOfGuests < 1 || numberOfGuests > 10) {
    throw new Error("GUESTS");
  }
  const { key, data } = database(user);
  const booking = {
    bookingId: Date.now(),
    tripId: trip.id,
    numberOfGuests,
    bookingStatus: "Pending",
    unitPrice: trip.price,
  };
  data.bookings.push(booking);
  localStorage.setItem(key, JSON.stringify(data));
  return booking;
}

// PaymentRequestDTO -> PaymentResponseDTO, simulated locally.
export async function createPayment({ bookingId, amount, paymentMethod }) {
  const user = actor();
  if (!["tourist", "admin"].includes(user.role)) throw new Error("ROLE");
  if (!Number.isFinite(amount) || amount <= 0 || !paymentMethod?.trim() || paymentMethod.length > 50) {
    throw new Error("INVALID");
  }
  const { key, data } = database(user);
  const booking = data.bookings.find((item) => item.bookingId === bookingId);
  if (!booking) throw new Error("BOOKING");
  if (booking.bookingStatus === "Cancelled") throw new Error("CANCELLED");
  if (booking.bookingStatus === "Confirmed" || data.payments.some((item) => item.bookingId === bookingId)) {
    throw new Error("DUPLICATE");
  }

  const now = new Date();
  const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  const payment = {
    paymentId: Date.now(),
    bookingId,
    amount: Math.round(booking.unitPrice * 100) * booking.numberOfGuests / 100,
    paymentMethod: paymentMethod.trim(),
    paymentStatus: "Completed",
    paidAt: localDate.toISOString().slice(0, 19),
  };
  booking.bookingStatus = "Confirmed";
  data.payments.push(payment);
  localStorage.setItem(key, JSON.stringify(data));
  return payment;
}
