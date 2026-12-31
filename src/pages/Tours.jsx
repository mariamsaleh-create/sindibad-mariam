import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useSettings } from "../context/SettingsContext";
import { getTrips, getTrip, getTripImage } from "../services/trips";
import { showSindibadAlert } from "../utils/sindibadAlert";
import "./Home.css";
import "./Tours.css";
import "./DestinationDetails.css";

function useTripRequest(keyword, tripId) {
  const key = tripId == null ? "search:" + keyword : "trip:" + tripId;
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({
    key: "",
    attempt: -1,
    data: null,
    status: "loading",
    statusCode: null,
  });

  useEffect(() => {
    const controller = new AbortController();
    const request =
      tripId == null
        ? getTrips({ keyword, signal: controller.signal })
        : getTrip(tripId, { signal: controller.signal });
    request
      .then((data) => {
        if (!controller.signal.aborted)
          setState({ key, attempt, data, status: "ready", statusCode: null });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setState({
            key,
            attempt,
            data: null,
            status: "error",
            statusCode: error.status,
          });
      });
    return () => controller.abort();
  }, [keyword, tripId, key, attempt]);

  const current = state.key === key && state.attempt === attempt;
  return {
    data: current ? state.data : null,
    status: current ? state.status : "loading",
    statusCode: current ? state.statusCode : null,
    retry: () => setAttempt((value) => value + 1),
  };
}

function RequestState({ status, statusCode, retry, text, isArabic }) {
  useEffect(() => {
    if (status !== "error") return;
    const localized = (ar, en) => (isArabic ? ar : en);
    void showSindibadAlert({
      icon: statusCode === 404 ? "warning" : "error",
      title: statusCode === 404
        ? localized("الرحلة غير موجودة", "Trip not found")
        : localized("تعذّر تحميل الرحلات", "Could not load trips"),
      text: statusCode === 404
        ? localized("تأكد من رابط الرحلة.", "Check the trip link.")
        : localized("تأكد أن الباك إند شغّال وجرّب مجددًا.", "Check the backend and try again."),
      isArabic,
    });
  }, [status, statusCode, isArabic]);

  if (status === "loading")
    return <p role="status">{text("جارٍ تحميل الرحلات…", "Loading trips…")}</p>;
  if (status !== "error") return null;
  return (
    <div className="tours-empty">
      <p role="alert">
        {statusCode === 404
          ? text("الرحلة غير موجودة.", "This trip was not found.")
          : text(
              "تعذّر تحميل البيانات. تأكد أن الباك إند شغّال وجرّب مجددًا.",
              "Could not load trips. Check the backend and try again.",
            )}
      </p>
      {statusCode !== 404 && (
        <button
          type="button"
          className="tours-link"
          style={{ background: "transparent", padding: "8px 0" }}
          onClick={retry}
        >
          {text("إعادة المحاولة", "Try again")}
        </button>
      )}
    </div>
  );
}

export default function Tours() {
  const { isArabic, language, formatMoney } = useSettings();
  const text = (ar, en) => (isArabic ? ar : en);
  const [params, setParams] = useSearchParams();
  const keyword = (params.get("keyword") || "").trim();
  const result = useTripRequest(keyword, null);
  const trips = (result.data || []).filter(
    (trip) =>
      !(
        trip.title === "Wadi Rum Stargazing (Demo)" &&
        trip.guideName === "Demo Guide"
      ),
  );
  const number = (value) => new Intl.NumberFormat(language).format(value);

  function date(value) {
    const parsed = new Date(value);
    return !value || Number.isNaN(parsed.getTime())
      ? ""
      : new Intl.DateTimeFormat(language, { dateStyle: "medium" }).format(
          parsed,
        );
  }

  function displayPrice(value) {
    if (value == null || value === "") return "";
    return formatMoney(value) ?? `${value} USD`;
  }

  return (
    <main className="tours-page">
      <section className="section container tours-list-header">
        <div className="sec-head">
          <div>
            <h1>{text("اختَر رحلتك في الأردن", "Find your Jordan tour")}</h1>
            <p>
              {text(
                "استكشف الرحلات القادمة واختر التجربة اللي بتناسبك.",
                "Explore upcoming trips and find the experience that suits you.",
              )}
            </p>
          </div>
          <form
            className="tours-keyword-search"
            role="search"
            aria-label={text("البحث عن رحلة", "Trip search")}
            onSubmit={(event) => {
              event.preventDefault();
              const value = String(
                new FormData(event.currentTarget).get("keyword") || "",
              ).trim();
              setParams(value ? { keyword: value } : {});
            }}
          >
            <label htmlFor="tours-keyword">
              {text("عنوان الرحلة", "Trip title")}
            </label>
            <div>
              <input
                key={keyword}
                id="tours-keyword"
                name="keyword"
                type="search"
                defaultValue={keyword}
                placeholder={text(
                  "اكتب كلمة من العنوان",
                  "Enter a title keyword",
                )}
              />
              <button type="submit">{text("بحث", "Search")}</button>
            </div>
          </form>
        </div>
      </section>

      <section
        className="container tours-results"
        aria-label={text("نتائج الرحلات", "Trip results")}
      >
        <RequestState {...result} text={text} isArabic={isArabic} />
        {result.status === "ready" && (
          <>
            <p className="tours-count" role="status">
              {text("عدد الرحلات", "Trips found")} {number(trips.length)}
              {keyword && (
                <>
                  {" "}
                  · <bdi>“{keyword}”</bdi>
                </>
              )}
            </p>
            {trips.length ? (
              <div className="cards3 tours-grid">
                {trips.map((trip) => (
                  <Link
                    className="card dd-expedition tours-card"
                    key={trip.tripId}
                    to={{
                      pathname: "/tours/" + trip.tripId,
                      search: keyword
                        ? "?" + new URLSearchParams({ keyword })
                        : "",
                    }}
                  >
                    <div className="trip-img" style={{ backgroundImage: `url("${getTripImage(trip)}")` }}>
                      {trip.startDate && (
                        <span className="date tours-date-tag">
                          {date(trip.startDate)}
                        </span>
                      )}
                      {trip.maxParticipants != null && (
                        <span className="seats tours-seats-tag">
                          {text("حتى", "Up to")} {trip.maxParticipants} {text("مسافرين", "guests")}
                        </span>
                      )}
                      {trip.pricePerPerson != null && (
                        <span className="price-tag tours-price-tag">
                          <bdi>{displayPrice(trip.pricePerPerson)}</bdi> / {text("للشخص", "person")}
                        </span>
                      )}
                    </div>
                    <div className="card-body tours-card-content">
                      <p className="meta">
                        {[trip.categoryName, trip.maxParticipants && `${text("حتى", "Max")} ${trip.maxParticipants} ${text("مسافرين", "travelers")}`]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      <h3><bdi>{trip.title}</bdi></h3>
                      {trip.description && <p className="dd-copy"><bdi>{trip.description}</bdi></p>}
                      {trip.startDate && <p className="stops">{text("الانطلاق", "Starts")} · {date(trip.startDate)}</p>}
                      {trip.guideName && (
                        <div className="tours-guide">
                          <span className="avatar tours-avatar">{trip.guideName.trim().split(/\s+/).map((word) => word[0]).slice(0, 2).join("")}</span>
                          <span><strong><bdi>{trip.guideName}</bdi></strong><small>{text("المرشد", "Guide")}</small></span>
                        </div>
                      )}
                      <div className="card-foot">
                        <span className="btn dd-dossier">
                          {text("عرض التفاصيل", "View details")}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="tours-empty">
                <p>
                  {keyword
                    ? text(
                        "ما في رحلات مطابقة. جرّب كلمة ثانية من عنوان الرحلة.",
                        "No trips match. Try another word from the trip title.",
                      )
                    : text(
                        "ما في رحلات قادمة حاليًا.",
                        "No upcoming trips right now.",
                      )}
                </p>
                {keyword && (
                  <Link className="tours-link" to="/tours">
                    {text("عرض الرحلات القادمة", "Show upcoming trips")}
                  </Link>
                )}
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
}

function TourActions({ tourId, isArabic }) {
  const key = `sindibad:saved-tour:${tourId}`;
  const [saved, setSaved] = useState(
    () => typeof window !== "undefined" && window.localStorage.getItem(key) === "true",
  );
  const text = (ar, en) => (isArabic ? ar : en);

  function toggleSave() {
    const next = !saved;
    window.localStorage.setItem(key, String(next));
    setSaved(next);
    void showSindibadAlert({
      icon: "success",
      title: next ? text("تم الحفظ", "Saved") : text("تمت الإزالة", "Removed"),
      text: next
        ? text("تم حفظ الرحلة.", "The trip was saved.")
        : text("تمت إزالة الرحلة من المحفوظات.", "The trip was removed from saved items."),
      isArabic,
    });
  }

  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ url: window.location.href });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        void showSindibadAlert({
          icon: "success",
          title: text("تم النسخ", "Link copied"),
          text: text("تم نسخ رابط الرحلة.", "The trip link was copied."),
          isArabic,
        });
      }
    } catch (error) {
      if (error?.name !== "AbortError") {
        void showSindibadAlert({
          icon: "warning",
          title: text("تعذّرت المشاركة", "Sharing unavailable"),
          text: text("انسخ رابط الصفحة للمشاركة.", "Copy the page URL to share this trip."),
          isArabic,
        });
      }
    }
  }

  return (
    <div className="dd-actions">
      <button type="button" onClick={toggleSave} aria-label={text("حفظ الرحلة", "Save trip")} aria-pressed={saved}>
        {saved ? "♥" : "♡"}
      </button>
      <button type="button" onClick={share} aria-label={text("مشاركة الرحلة", "Share trip")}>
        ↗
      </button>
    </div>
  );
}

export function TourDetails() {
  const { isArabic, language, formatMoney } = useSettings();
  const text = (ar, en) => (isArabic ? ar : en);
  const { tourId } = useParams();
  const [params] = useSearchParams();
  const keyword = (params.get("keyword") || "").trim();
  const result = useTripRequest("", tourId);
  const trip = result.data;
  function date(value) {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime())
      ? value
      : new Intl.DateTimeFormat(language, {
          dateStyle: "long",
          timeStyle: "short",
        }).format(parsed);
  }
  function displayPrice(value) {
    if (value == null || value === "") return "";
    return formatMoney(value) ?? `${value} USD`;
  }
  const facts = trip
    ? [
        ["◷", text("موعد الانطلاق", "Starts"), trip.startDate && date(trip.startDate)],
        ["◷", text("موعد الانتهاء", "Ends"), trip.endDate && date(trip.endDate)],
        ["△", text("الحد الأقصى للمجموعة", "Maximum group size"), trip.maxParticipants != null && new Intl.NumberFormat(language).format(trip.maxParticipants)],
        ["✓", text("المقاعد المتاحة", "Available seats"), trip.availableSeats != null && new Intl.NumberFormat(language).format(trip.availableSeats)],
        ["◈", text("السعر", "Price"), trip.pricePerPerson != null && `${displayPrice(trip.pricePerPerson)} / ${text("شخص", "person")}`],
      ].filter(([, , value]) => value)
    : [];

  return (
    <main className="dd-page ex-directory tour-detail-page">
      <RequestState {...result} text={text} isArabic={isArabic} />
      {result.status === "ready" && trip && (
        <>
          <header className="dd-hero">
            <div
              className="tour-detail-image"
              style={{ backgroundImage: `url("${getTripImage(trip)}")` }}
              aria-hidden="true"
            />
            <div className="dd-container dd-hero-content">
              <nav aria-label="Breadcrumb">
                <Link to="/">{text("الرئيسية", "Home")}</Link>
                <span>/</span>
                <Link to={keyword ? "/tours?" + new URLSearchParams({ keyword }) : "/tours"}>
                  {text("الرحلات", "Tours")}
                </Link>
                <span>/</span>
                <span aria-current="page"><bdi>{trip.title}</bdi></span>
              </nav>
              <TourActions tourId={trip.tripId} isArabic={isArabic} />
              <div className="dd-hero-copy">
                <p className="dd-hero-label">
                  <span>{trip.categoryName || text("رحلة سياحية", "Jordan experience")}</span>
                  {trip.guideName || text("مرشد محلي", "Local guide")}
                </p>
                <h1><bdi>{trip.title}</bdi></h1>
                {trip.description && <p><bdi>{trip.description}</bdi></p>}
                <ul className="dd-stats">
                  {trip.tripStatus && <li><span>◆</span> <bdi>{trip.tripStatus}</bdi></li>}
                  {trip.pricePerPerson != null && <li><span>◈</span> {text("السعر", "Price")} <bdi>{displayPrice(trip.pricePerPerson)}</bdi> / {text("شخص", "person")}</li>}
                  {trip.availableSeats != null && <li><span>◷</span> {text("المقاعد المتاحة", "Available seats")} <bdi>{trip.availableSeats}</bdi></li>}
                </ul>
              </div>
            </div>
          </header>

          <div className="dd-container">
            {facts.length > 0 && (
              <dl className="card dd-facts" style={{ "--dd-facts": facts.length }}>
                {facts.map(([icon, label, value]) => (
                  <div key={label}>
                    <span aria-hidden="true">{icon}</span>
                    <div><dt>{label}</dt><dd><bdi>{value}</bdi></dd></div>
                  </div>
                ))}
              </dl>
            )}
            <div className="dd-layout">
              <div className="dd-main">
                <section>
                  <div className="dd-heading">
                    <p className="eyebrow">{text("عن الرحلة", "About this trip")}</p>
                    <h2><bdi>{trip.title}</bdi></h2>
                  </div>
                  <p className="dd-copy"><bdi>{trip.description || text("تفاصيل الرحلة ستتوفر قريباً.", "Trip details will be available soon.")}</bdi></p>
                </section>
                <section>
                  <div className="dd-heading">
                    <p className="eyebrow">{text("التفاصيل", "Trip details")}</p>
                    <h2>{text("معلومات الرحلة", "Journey information")}</h2>
                  </div>
                  <div className="dd-three">
                    {trip.startDate && <article className="card card-body"><h3>{text("الانطلاق", "Departure")}</h3><p className="dd-copy"><bdi>{date(trip.startDate)}</bdi></p></article>}
                    {trip.endDate && <article className="card card-body"><h3>{text("العودة", "Return")}</h3><p className="dd-copy"><bdi>{date(trip.endDate)}</bdi></p></article>}
                    {trip.guideName && <article className="card card-body"><h3>{text("المرشد", "Guide")}</h3><p className="dd-copy"><bdi>{trip.guideName}</bdi></p></article>}
                  </div>
                </section>
              </div>
              <aside className="dd-sidebar">
                <div className="card dd-booking">
                  <p className="dd-book-price">{text("السعر من ", "From ")}<strong>{displayPrice(trip.pricePerPerson)}</strong> / {text("شخص", "person")}</p>
                  <p className="meta">{text("السعر حسب بيانات الرحلة.", "Price based on the trip data.")}</p>
                  <div className="dd-estimate"><span>{text("المقاعد المتاحة", "Available seats")}</span><output>{trip.availableSeats ?? "—"}</output></div>
                  <Link className="btn btn-blue" to={`/checkout/${trip.tripId}`}>{text("احجز مقعدك", "Reserve Your Seat")}</Link>
                  <Link className="btn dd-outline" to="/contact">{text("اسأل مختصاً", "Ask a Specialist")}</Link>
                </div>
              </aside>
            </div>
          </div>
        </>
      )}
    </main>
  );
}
