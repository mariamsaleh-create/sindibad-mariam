import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { useSettings } from "../../context/SettingsContext";
import { useAdminData } from "../admin/useAdminData";
import { apiRequest } from "../../services/adminApi";
import { readProfileSession } from "../../services/profileService";
import { showSindibadAlert } from "../../utils/sindibadAlert";

function formatDate(value, locale) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value).replace("T", " ");
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function guideIdKey(email) {
  return `sindibad:guide-id:${String(email || "").trim().toLowerCase()}`;
}

function readSavedGuideId(email) {
  if (!email) return null;
  try {
    return window.localStorage.getItem(guideIdKey(email)) || null;
  } catch {
    return null;
  }
}

function saveGuideId(email, guideId) {
  if (!email || guideId == null) return;
  try {
    window.localStorage.setItem(guideIdKey(email), String(guideId));
  } catch {
    // The assigned trips view can still be refreshed during this session.
  }
}

function normalizeName(value) {
  return String(value || "").trim().replace(/\s+/g, " ").toLowerCase();
}

function statusLabel(status, isArabic) {
  const labels = {
    upcoming: isArabic ? "قادمة" : "Upcoming",
    active: isArabic ? "نشطة" : "Active",
    completed: isArabic ? "مكتملة" : "Completed",
    cancelled: isArabic ? "ملغاة" : "Cancelled",
  };
  return labels[String(status || "").toLowerCase()] || status || "—";
}

function AssignedTrips({ isArabic, refreshKey }) {
  const { token } = useOutletContext();
  const [result, setResult] = useState({ data: [], loading: true, error: "" });
  const t = (ar, en) => (isArabic ? ar : en);
  const locale = isArabic ? "ar-JO" : "en-US";

  useEffect(() => {
    const controller = new AbortController();
    const session = readProfileSession();
    const email = session?.user?.email;
    const name = normalizeName(session?.user?.name || [session?.user?.firstName, session?.user?.lastName].filter(Boolean).join(" "));

    async function load() {
      setResult({ data: [], loading: true, error: "" });
      try {
        // The apply response contains guideId. The public trips response is a
        // fallback for assignments made before this page started saving it.
        let guideId = readSavedGuideId(email);
        if (!guideId) {
          const allTrips = await apiRequest("trips", { token, signal: controller.signal });
          const ownTrip = (Array.isArray(allTrips) ? allTrips : []).find((trip) => (
            trip.guideId != null && normalizeName(trip.guideName) === name
          ));
          guideId = ownTrip?.guideId == null ? null : ownTrip.guideId;
          saveGuideId(email, guideId);
        }

        if (!guideId) {
          setResult({ data: [], loading: false, error: "" });
          return;
        }

        const trips = await apiRequest(`trips/guide/${guideId}`, { token, signal: controller.signal });
        setResult({ data: Array.isArray(trips) ? trips : [], loading: false, error: "" });
      } catch (error) {
        if (!controller.signal.aborted) {
          setResult({ data: [], loading: false, error: error.message });
        }
      }
    }

    load();
    return () => controller.abort();
  }, [refreshKey, token]);

  const trips = result.data;

  return (
    <section className="ad-card ad-guide-trips">
      <div className="ad-section-heading">
        <div>
          <h2>{t("رحلاتي المسندة", "My assigned trips")}</h2>
          <p className="ad-sub">
            {t("الرحلات التي أصبحتَ المرشد المسؤول عنها.", "Trips assigned to you as the responsible guide.")}
          </p>
        </div>
        <span className="ad-count ad-count-soft">{trips.length}</span>
      </div>
      {result.loading && <p role="status">{t("جارٍ تحميل رحلاتك…", "Loading your trips…")}</p>}
      {result.error && (
        <p role="alert" className="ad-muted">
          {t("تعذّر تحميل الرحلات المسندة.", "Could not load assigned trips.")}
        </p>
      )}
      {!result.loading && !result.error && !trips.length && (
        <div className="ad-empty-state">
          <strong>{t("لا توجد رحلات مسندة إليك بعد", "No trips are assigned to you yet")}</strong>
          <span>{t("عند اختيار رحلة من القائمة أدناه ستظهر هنا مع وقتها وتفاصيلها.", "Apply to a trip below and it will appear here with its schedule and details.")}</span>
        </div>
      )}
      {!!trips.length && (
        <div className="ad-table-wrap">
          <table className="ad-table ad-guide-trip-table">
            <thead>
              <tr>
                <th scope="col">{t("الرحلة", "Trip")}</th>
                <th scope="col">{t("الوقت", "Schedule")}</th>
                <th scope="col">{t("السعر", "Price")}</th>
                <th scope="col">{t("المقاعد", "Seats")}</th>
                <th scope="col">{t("الحالة", "Status")}</th>
              </tr>
            </thead>
            <tbody>
              {trips.map((trip) => (
                <tr key={trip.tripId}>
                  <td>
                    <Link className="ad-link" to={`/tours/${trip.tripId}`}>
                      {trip.title || t("رحلة بدون عنوان", "Untitled trip")}
                    </Link>
                    {trip.categoryName && <small className="ad-table-note">{trip.categoryName}</small>}
                  </td>
                  <td>
                    <bdi>
                      {formatDate(trip.startDate, locale)}<br />
                      {formatDate(trip.endDate, locale)}
                    </bdi>
                  </td>
                  <td>{trip.pricePerPerson ?? "—"}</td>
                  <td>{trip.availableSeats ?? trip.maxParticipants ?? "—"}</td>
                  <td><span className="ad-pill soft">{statusLabel(trip.tripStatus, isArabic)}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function AvailableTrips({ isArabic, onAssigned }) {
  const source = useAdminData("trips/available");
  const [applying, setApplying] = useState(null);
  const t = (ar, en) => (isArabic ? ar : en);
  const locale = isArabic ? "ar-JO" : "en-US";
  const trips = Array.isArray(source.data) ? source.data : [];

  async function apply(trip) {
    setApplying(trip.tripId);
    try {
      const assignedTrip = await source.request(`trips/${trip.tripId}/apply`, { method: "POST" });
      const session = readProfileSession();
      saveGuideId(session?.user?.email, assignedTrip?.guideId);
      await showSindibadAlert({
        icon: "success",
        title: t("تمت إضافة الرحلة", "Trip added"),
        text: t("أصبحتَ المرشد المسؤول عن هذه الرحلة.", "You are now assigned to this trip."),
      });
      onAssigned?.();
      source.reload();
    } catch (error) {
      showSindibadAlert({
        icon: "error",
        title: t("تعذّر إضافة الرحلة", "Could not add trip"),
        text: error.message,
      });
    } finally {
      setApplying(null);
    }
  }

  return (
    <section className="ad-card ad-guide-trips">
      <div className="ad-section-heading">
        <div>
          <h2>{t("الرحلات المتاحة", "Available trips")}</h2>
          <p className="ad-sub">
            {t("اختَر الرحلة التي تناسب وقتك وقدّم طلبك عليها.", "Choose a trip that fits your schedule and apply for it.")}
          </p>
        </div>
        <span className="ad-count ad-count-soft">{trips.length}</span>
      </div>
      {source.loading && <p role="status">{t("جارٍ تحميل الرحلات…", "Loading available trips…")}</p>}
      {source.error && (
        <p role="alert" className="ad-muted">
          {t("تعذّر تحميل الرحلات المتاحة.", "Could not load available trips.")}
        </p>
      )}
      {!source.loading && !source.error && !trips.length && (
        <div className="ad-empty-state">
          <strong>{t("لا توجد رحلات متاحة حاليًا", "No trips are available right now")}</strong>
          <span>{t("ستظهر هنا الرحلات التي لم يُسند إليها مرشد بعد.", "Trips without a guide will appear here.")}</span>
        </div>
      )}
      {!!trips.length && (
        <div className="ad-table-wrap">
          <table className="ad-table ad-guide-trip-table">
            <thead>
              <tr>
                <th scope="col">{t("الرحلة", "Trip")}</th>
                <th scope="col">{t("الوقت", "Schedule")}</th>
                <th scope="col">{t("السعر", "Price")}</th>
                <th scope="col">{t("المقاعد المتاحة", "Seats")}</th>
                <th scope="col"><span className="sr-only">{t("إجراء", "Action")}</span></th>
              </tr>
            </thead>
            <tbody>
              {trips.map((trip) => (
                <tr key={trip.tripId}>
                  <td>
                    <Link className="ad-link" to={`/tours/${trip.tripId}`}>
                      {trip.title || t("رحلة بدون عنوان", "Untitled trip")}
                    </Link>
                    {trip.categoryName && <small className="ad-table-note">{trip.categoryName}</small>}
                  </td>
                  <td>
                    <bdi>
                      {formatDate(trip.startDate, locale)}<br />
                      {formatDate(trip.endDate, locale)}
                    </bdi>
                  </td>
                  <td>{trip.pricePerPerson ?? "—"}</td>
                  <td>{trip.availableSeats ?? trip.maxParticipants ?? "—"}</td>
                  <td>
                    <button
                      type="button"
                      className="ad-btn ad-btn-small"
                      disabled={applying === trip.tripId}
                      onClick={() => apply(trip)}
                    >
                      {applying === trip.tripId ? t("جارٍ التقديم…", "Applying…") : t("أضيف نفسي", "Apply")}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default function GuideOverview() {
  const { isArabic } = useSettings();
  const [assignmentVersion, setAssignmentVersion] = useState(0);
  const t = (ar, en) => (isArabic ? ar : en);

  return (
    <>
      <header className="ad-head">
        <div>
          <h1>{t("لوحة المرشد", "Guide overview")}</h1>
          <p className="ad-sub">{t("تابع رحلاتك المسندة واختر رحلة جديدة تناسب وقتك.", "Review your assigned trips and choose another trip that fits your schedule.")}</p>
        </div>
      </header>
      <AssignedTrips isArabic={isArabic} refreshKey={assignmentVersion} />
      <AvailableTrips isArabic={isArabic} onAssigned={() => setAssignmentVersion((current) => current + 1)} />
    </>
  );
}
