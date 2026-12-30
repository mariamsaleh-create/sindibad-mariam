import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useSettings } from "../context/SettingsContext";
import { getTrip, localizeTrip } from "../services/trips";
import "./Tours.css";

// The API returns local date/time values without a time zone.
function tripDateTime(value) {
  return value ? new Date(`${value}Z`) : null;
}

export default function BackendTripDetails() {
  const { tripId } = useParams();
  const { isArabic, language } = useSettings();
  const [result, setResult] = useState(null);
  const text = (ar, en) => isArabic ? ar : en;
  const current = result?.id === tripId ? result : null;
  const trip = localizeTrip(current?.trip, language);
  const locale = isArabic ? "ar-JO" : "en-US";
  const number = new Intl.NumberFormat(locale);
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" });
  const time = new Intl.DateTimeFormat(locale, { timeStyle: "short", timeZone: "UTC" });
  const start = tripDateTime(trip?.startDate);
  const end = tripDateTime(trip?.endDate);
  const minutes = start && end ? Math.floor((end - start) / 60000) : 0;
  const durationUnits = [
    ["day", Math.floor(minutes / 1440)],
    ["hour", Math.floor((minutes % 1440) / 60)],
    ["minute", minutes % 60],
  ];
  const duration = minutes > 0 ? durationUnits.filter(([, value]) => value > 0)
    .map(([unit, value]) => new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay: "long" }).format(value))
    .join(isArabic ? "، " : ", ") : null;

  useEffect(() => {
    const controller = new AbortController();
    getTrip(tripId, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setResult({ id: tripId, trip: data });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ id: tripId, error: true });
      });
    return () => controller.abort();
  }, [tripId]);

  return <main className="tours-page"><div className="container tours-detail">
    <Link className="tours-link" to="/trips">{text("الرجوع للرحلات", "Back to trips")}</Link>
    {!current && <p role="status">{text("جارٍ تحميل الرحلة…", "Loading trip…")}</p>}
    {current?.error && <p role="alert">{text("تعذّر تحميل تفاصيل الرحلة.", "Could not load the trip details.")}</p>}
    {current && !current.error && !trip && <h1>{text("الرحلة غير متاحة", "Trip unavailable")}</h1>}
    {trip && <article className="tours-detail-card">
      {trip.tripImageUrl && <img className="tours-photo" src={trip.tripImageUrl} alt="" />}
      <div className="tours-card-content">
        {trip.categoryName && <p className="tours-meta">{trip.categoryName}</p>}
        <h1><bdi>{trip.title}</bdi></h1>
        {trip.description && <p><bdi>{trip.description}</bdi></p>}
        <dl>
          {start && Number.isFinite(+start) && <>
            <div><dt>{text("تاريخ الرحلة", "Departure date")}</dt><dd><time dateTime={trip.startDate}><bdi>{date.format(start)}</bdi></time></dd></div>
            <div><dt>{text("وقت الانطلاق", "Departure time")}</dt><dd><bdi>{time.format(start)}</bdi></dd></div>
          </>}
          {end && Number.isFinite(+end) && <div><dt>{text("انتهاء الرحلة", "Ends")}</dt><dd><time dateTime={trip.endDate}><bdi>{date.format(end)} · {time.format(end)}</bdi></time></dd></div>}
          {duration && <div><dt>{text("مدة الرحلة", "Duration")}</dt><dd>{duration}</dd></div>}
          {trip.maxParticipants != null && <div><dt>{text("الحد الأقصى للمشاركين", "Group capacity")}</dt><dd>{number.format(trip.maxParticipants)}</dd></div>}
          {trip.pricePerPerson != null && <div><dt>{text("السعر للشخص", "Price per person")}</dt><dd>{number.format(trip.pricePerPerson)}</dd></div>}
          {trip.guideName && <div><dt>{text("المرشد", "Guide")}</dt><dd>{trip.guideName}</dd></div>}
          {trip.tripStatus && <div><dt>{text("حالة الرحلة", "Trip status")}</dt><dd><bdi>{trip.tripStatus}</bdi></dd></div>}
        </dl>
        {trip.pricePerPerson != null && <p className="meta">{text("عملة السعر غير محددة في بيانات الرحلة.", "The trip data does not specify a currency.")}</p>}
      </div>
    </article>}
  </div></main>;
}
