import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useSettings } from "../context/SettingsContext";
import { getTrips, getTrip } from "../services/trips";
import "./Tours.css";

function TourPhoto({ src }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return null;
  return (
    <img
      className="tours-photo"
      src={src}
      alt=""
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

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

function RequestState({ status, statusCode, retry, text }) {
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
  const { isArabic, language } = useSettings();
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
        <RequestState {...result} text={text} />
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
                  <article className="tours-card" key={trip.tripId}>
                    <TourPhoto
                      key={trip.tripImageUrl}
                      src={trip.tripImageUrl}
                    />
                    <div className="tours-card-content">
                      {trip.categoryName && (
                        <p className="tours-meta">
                          <bdi>{trip.categoryName}</bdi>
                        </p>
                      )}
                      <h2>
                        <bdi>{trip.title}</bdi>
                      </h2>
                      {trip.description && (
                        <p className="tours-route">
                          <bdi>{trip.description}</bdi>
                        </p>
                      )}
                      {trip.startDate && (
                        <p className="tours-route">
                          {text("الانطلاق", "Starts")} · {date(trip.startDate)}
                        </p>
                      )}
                      {trip.guideName && (
                        <p className="tours-route">
                          {text("المرشد", "Guide")} ·{" "}
                          <bdi>{trip.guideName}</bdi>
                        </p>
                      )}
                      <div className="tours-card-footer">
                        <Link
                          className="tours-link"
                          to={{
                            pathname: "/tours/" + trip.tripId,
                            search: keyword
                              ? "?" + new URLSearchParams({ keyword })
                              : "",
                          }}
                        >
                          {text("عرض التفاصيل", "View details")}
                        </Link>
                      </div>
                    </div>
                  </article>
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
  const { isArabic, language } = useSettings();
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
            <TourPhoto key={trip.tripImageUrl} src={trip.tripImageUrl} />
            <div className="tours-card-content">
              {trip.categoryName && (
                <p className="tours-meta">
                  <bdi>{trip.categoryName}</bdi>
                </p>
              )}
              <h1>
                <bdi>{trip.title}</bdi>
              </h1>
              {trip.description && (
                <p className="tours-route">
                  <bdi>{trip.description}</bdi>
                </p>
              )}
              <dl>
                {trip.startDate && (
                  <div>
                    <dt>{text("موعد الانطلاق", "Starts")}</dt>
                    <dd>{date(trip.startDate)}</dd>
                  </div>
                )}
                {trip.endDate && (
                  <div>
                    <dt>{text("موعد الانتهاء", "Ends")}</dt>
                    <dd>{date(trip.endDate)}</dd>
                  </div>
                )}
                {trip.guideName && (
                  <div>
                    <dt>{text("المرشد", "Guide")}</dt>
                    <dd>
                      <bdi>{trip.guideName}</bdi>
                    </dd>
                  </div>
                )}
                {trip.maxParticipants != null && (
                  <div>
                    <dt>
                      {text("الحد الأقصى للمجموعة", "Maximum group size")}
                    </dt>
                    <dd>
                      {new Intl.NumberFormat(language).format(
                        trip.maxParticipants,
                      )}
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          </article>
        )}
      </div>
    </main>
  );
}
