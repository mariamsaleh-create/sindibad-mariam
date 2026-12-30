import { useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getHomeData } from "../data/homeData";
import { useSettings } from "../context/SettingsContext";
import { createDemoBooking, createPayment } from "../services/paymentService";
import { getNotificationUser } from "../services/notificationService";
import { showSindibadAlert } from "../utils/sindibadAlert";
import "./Checkout.css";

export default function Checkout() {
  const { tripId } = useParams();
  return <PaymentPreview key={tripId} tripId={tripId} />;
}

function PaymentPreview({ tripId }) {
  const { language, isArabic, currency, formatMoney } = useSettings();
  const text = (ar, en) => isArabic ? ar : en;
  const trip = getHomeData(language).trips.find((item) => String(item.id) === tripId);
  const user = getNotificationUser();
  const [guests, setGuests] = useState(1);
  const [method, setMethod] = useState("Card");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const bookingRef = useRef(null);
  const requestLock = useRef(false);
  const eligible = user && ["tourist", "admin"].includes(user.role);
  const usd = new Intl.NumberFormat(isArabic ? "ar-JO" : "en-US", {
    style: "currency", currency: "USD", currencyDisplay: "code",
  });
  const total = trip ? Math.round(trip.price * 100) * guests / 100 : 0;
  const displayPrice = (amount) => formatMoney(amount) ?? usd.format(amount);

  async function pay(event) {
    event.preventDefault();
    if (requestLock.current || result || !eligible) return;
    requestLock.current = true;
    setBusy(true);
    try {
      if (!bookingRef.current) {
        bookingRef.current = await createDemoBooking({
          tripId: trip.id, numberOfGuests: guests,
        });
      }
      const payment = await createPayment({
        bookingId: bookingRef.current.bookingId,
        amount: total,
        paymentMethod: method,
      });
      setResult(payment);
      void showSindibadAlert({
        icon: "success",
        title: text("تم الدفع التجريبي", "Demo payment recorded"),
        text: text("تم تسجيل عملية الدفع التجريبية بنجاح.", "The demo payment was recorded successfully."),
        isArabic,
      });
    } catch (failure) {
      void showSindibadAlert({
        icon: "error",
        title: text("تعذّر إكمال الدفع", "Payment failed"),
        text: failure.message || text("تعذّر حفظ العملية. جرّب مجددًا.", "The payment could not be saved. Try again."),
        isArabic,
      });
    } finally {
      setBusy(false);
      requestLock.current = false;
    }
  }

  if (!trip) return (
    <main className="cp-page container">
      <h1>{text("الرحلة غير موجودة.", "Trip not found.")}</h1>
      <Link to="/">{text("العودة للرئيسية", "Back to home")}</Link>
    </main>
  );

  const errorText = {
    AUTH: text("سجّل الدخول أولًا.", "Please sign in first."),
    ROLE: text("الدفع متاح لحساب المسافر أو الإدارة.", "Payments are available to travelers or administrators."),
    DUPLICATE: text("تم تسجيل دفعة لهذا الحجز مسبقًا.", "This booking already has a payment."),
    CANCELLED: text("الحجز ملغي.", "This booking is cancelled."),
    BOOKING: text("الحجز غير موجود لهذا الحساب.", "The booking was not found for this account."),
  };

  return (
    <main className="cp-page container">
      <header>
        <h1>{result ? text("نتيجة تجربة الدفع", "Demo payment result") : text("مراجعة الحجز والدفع", "Review booking and payment")}</h1>
        <p className="cp-demo">{text("تجربة محلية للحجز والدفع. لا يتم خصم أي مبلغ.", "Local booking and payment demo. No money is charged.")}</p>
      </header>
      <div className="cp-grid">
        <section className="cp-summary">
          {trip.img && <img className="cp-photo" src={trip.img} alt="" />}
          <h2>{trip.title}</h2>
          <p className="cp-muted">{trip.date} · {trip.days}</p>
          <p className="cp-muted">{text("المرشد", "Guide")} · {trip.guide}</p>
          <dl className="cp-totals">
            <div><dt>{text("سعر الشخص", "Price per person")}</dt><dd><bdi>{displayPrice(trip.price)}</bdi></dd></div>
            <div><dt>{text("عدد المسافرين", "Guests")}</dt><dd>{new Intl.NumberFormat(language).format(guests)}</dd></div>
            <div className="cp-total"><dt>{text("الإجمالي", "Total")}</dt><dd><bdi>{displayPrice(result?.amount ?? total)}</bdi></dd></div>
          </dl>
          <p className="cp-muted">{text("الأسعار الأساسية للتجربة بالدولار الأمريكي.", "Demo base prices are in US dollars.")}</p>
          {currency !== "USD" && <p className="cp-muted">{text("التحويل تقريبي للعرض. المبلغ الأساسي", "Conversion is an estimate. Base amount")} <bdi>{usd.format(result?.amount ?? total)}</bdi></p>}
        </section>

        <section className="cp-payment">
          {result ? (
            <>
              <h2>{text("تم تسجيل الدفعة التجريبية", "Demo payment recorded")}</h2>
              <dl className="cp-totals">
                <div><dt>{text("رقم الدفع", "Payment reference")}</dt><dd><bdi>{result.paymentId}</bdi></dd></div>
                <div><dt>{text("رقم الحجز", "Booking reference")}</dt><dd><bdi>{result.bookingId}</bdi></dd></div>
                <div><dt>{text("الطريقة", "Method")}</dt><dd>{result.paymentMethod === "Card" ? text("بطاقة", "Card") : "PayPal"}</dd></div>
                <div><dt>{text("الحالة", "Status")}</dt><dd>{result.paymentStatus === "Completed" ? text("مكتملة", "Completed") : result.paymentStatus}</dd></div>
                <div><dt>{text("التاريخ", "Date")}</dt><dd>{new Intl.DateTimeFormat(language, { dateStyle: "medium", timeStyle: "short" }).format(new Date(result.paidAt))}</dd></div>
              </dl>
            </>
          ) : (
            <form onSubmit={pay}>
              <h2>{text("تفاصيل الدفع", "Payment details")}</h2>
              <label htmlFor="cp-guests">{text("عدد المسافرين", "Guests")}</label>
              <select id="cp-guests" value={guests} disabled={busy} onChange={(event) => {
                setGuests(Number(event.target.value)); bookingRef.current = null;
              }}>
                {Array.from({ length: 10 }, (_, index) => index + 1).map((count) => (
                  <option key={count} value={count}>{new Intl.NumberFormat(language).format(count)}</option>
                ))}
              </select>
              <p className="cp-muted">{text("حد تجريبي: 10 مسافرين. التوفر الفعلي يحدده الباك عند الربط.", "Demo limit: 10 guests. Actual availability comes from the backend when connected.")}</p>
              <fieldset disabled={busy}>
                <legend>{text("طريقة الدفع", "Payment method")}</legend>
                <label className="cp-radio"><input type="radio" name="method" value="Card" checked={method === "Card"} onChange={(event) => setMethod(event.target.value)} />{text("بطاقة", "Card")}</label>
                <label className="cp-radio"><input type="radio" name="method" value="PayPal" checked={method === "PayPal"} onChange={(event) => setMethod(event.target.value)} />PayPal</label>
              </fieldset>
              {!user && <p><Link to="/login">{text("سجّل الدخول لتجربة الدفع", "Sign in to try the payment")}</Link></p>}
              {user && !eligible && <p>{errorText.ROLE}</p>}
              <button className="cp-submit" type="submit" disabled={busy || !eligible}>
                {busy ? text("جارٍ التنفيذ…", "Processing…") : text("تأكيد الدفع التجريبي", "Confirm demo payment")}
              </button>
            </form>
          )}
          <Link className="cp-back" to="/">{text("العودة للرئيسية", "Back to home")}</Link>
        </section>
      </div>
    </main>
  );
}
