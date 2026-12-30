import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useSettings } from "../context/SettingsContext";
import { getTrips, getTrip, getTripImage } from "../services/trips";
import { showSindibadAlert } from "../utils/sindibadAlert";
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
      <header className="tours-intro">
        <div className="container tours-intro-layout">
          <div>
            <h1>{text("اختَر رحلتك في الأردن", "Find your Jordan tour")}</h1>
            <p>
              {text(
                "ابحث بكلمة من عنوان الرحلة.",
                "Search for a word in the trip title.",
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
      </header>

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
              <div className="tours-grid">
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
                        <span className="tours-date-tag">
                          {date(trip.startDate)}
                        </span>
                      )}
                      {trip.maxParticipants != null && (
                        <span className="tours-seats-tag">
                          {text("حتى", "Up to")} {trip.maxParticipants} {text("مسافرين", "guests")}
                        </span>
                      )}
                      {trip.pricePerPerson != null && (
                        <span className="tours-price-tag">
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
                          <span className="tours-avatar">{trip.guideName.trim().split(/\s+/).map((word) => word[0]).slice(0, 2).join("")}</span>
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
  const facts = trip ? [
    trip.startDate && { label: text("موعد الانطلاق", "Starts"), value: date(trip.startDate) },
    trip.endDate && { label: text("موعد الانتهاء", "Ends"), value: date(trip.endDate) },
    trip.guideName && { label: text("المرشد", "Guide"), value: trip.guideName },
    trip.maxParticipants != null && { label: text("الحد الأقصى للمجموعة", "Maximum group size"), value: new Intl.NumberFormat(language).format(trip.maxParticipants) },
    trip.tripStatus && { label: text("حالة الرحلة", "Status"), value: trip.tripStatus },
  ].filter(Boolean) : [];
  return (
    <main className="tours-page">
      <div className="container tours-detail">
        <Link
          className="tours-link"
          to={keyword ? "/tours?" + new URLSearchParams({ keyword }) : "/tours"}
        >
          {text("العودة للنتائج", "Back to results")}
        </Link>
        <RequestState {...result} text={text} />
        {result.status === "ready" && trip && (
          <article className="tours-detail-card">
            <div
              className="tours-detail-hero"
              style={{ backgroundImage: `linear-gradient(180deg, rgba(8, 16, 28, .12) 20%, rgba(8, 16, 28, .92) 100%), url("${getTripImage(trip)}")` }}
            >
              <div className="tours-detail-hero-content">
                <p className="tours-meta">{trip.categoryName || text("رحلة سياحية", "Jordan experience")}</p>
                <h1><bdi>{trip.title}</bdi></h1>
                {trip.description && <p className="tours-detail-hero-copy"><bdi>{trip.description}</bdi></p>}
                {trip.pricePerPerson != null && (
                  <span className="tours-detail-price">
                    <bdi>{displayPrice(trip.pricePerPerson)}</bdi> / {text("للشخص", "person")}
                  </span>
                )}
              </div>
            </div>
            {facts.length > 0 && (
              <dl className="tours-detail-facts">
                {facts.map((fact) => (
                  <div key={fact.label}>
                    <dt>{fact.label}</dt>
                    <dd><bdi>{fact.value}</bdi></dd>
                  </div>
                ))}
              </dl>
            )}
            {trip.description && (
              <section className="tours-detail-about">
                <p className="tours-meta">{text("عن الرحلة", "About this trip")}</p>
                <h2><bdi>{trip.title}</bdi></h2>
                <p><bdi>{trip.description}</bdi></p>
              </section>
            )}
            {trip.tripImageUrl && (
              <p className="tours-detail-credit" role="note">
                {text("الصورة المرفوعة متاحة لهذه الرحلة.", "A custom image is available for this trip.")}
              </p>
            )}
          </article>
        )}
      </div>
    </main>
  );
}
