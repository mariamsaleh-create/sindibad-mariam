import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useAdminData } from "./useAdminData";
import { showSindibadAlert } from "../../utils/sindibadAlert";

const metrics = [
  ["totalPersons", "Registered users"],
  ["totalTrips", "Total trips"],
  ["totalBookings", "Total bookings"],
  ["totalAdminEarnings", "Admin earnings"],
];

const activity = [
  ["totalTourists", "Tourists"],
  ["totalGuides", "Approved guides"],
  ["totalTrips", "Trips"],
  ["totalBookings", "Bookings"],
];

const number = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });
const date = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });
const display = (value) => (value == null ? "—" : number.format(value));
const displayDate = (value) => (value ? date.format(new Date(value)) : "—");

function ActivityChart({ stats }) {
  const maximum = Math.max(1, ...activity.map(([field]) => stats[field] ?? 0));
  const step = Math.ceil(maximum / 4);
  const limit = step * 4;

  return (
    <section
      className="ad-card ad-overview-activity"
      aria-labelledby="ad-activity-title"
    >
      <h2 id="ad-activity-title">Platform activity</h2>
      <p className="ad-sub">Current counts across the platform</p>
      <div className="ad-overview-chart">
        <div className="ad-chart-scale" aria-hidden="true">
          {[limit, step * 3, step * 2, step, 0].map((tick) => (
            <span key={tick}>{number.format(tick)}</span>
          ))}
        </div>
        <dl className="ad-chart-columns">
          {activity.map(([field, label]) => (
            <div key={field} className="ad-chart-column">
              <dt>{label}</dt>
              <dd
                style={{
                  "--bar-height": `${((stats[field] ?? 0) / limit) * 100}%`,
                }}
              >
                <span className="ad-chart-value">{display(stats[field])}</span>
                <span className="ad-chart-fill" aria-hidden="true" />
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function UpcomingTrips({ trips }) {
  const upcoming = (trips.data ?? [])
    .filter((trip) => trip.tripStatus === "Upcoming")
    .sort((a, b) => (a.startDate ?? "").localeCompare(b.startDate ?? ""))
    .slice(0, 5);

  return (
    <section className="ad-card ad-overview-trips">
      <header>
        <h2>Upcoming trips</h2>
        <Link className="ad-link" to="/admin/trips">
          Manage trips →
        </Link>
      </header>
      {trips.loading && (
        <p role="status" className="ad-sub">
          Loading trips…
        </p>
      )}
      {trips.error && <p className="ad-sub">Could not load trips. Reload the page to try again.</p>}
      {!trips.loading && !trips.error && upcoming.length === 0 && (
        <p className="ad-sub">No upcoming trips.</p>
      )}
      {upcoming.length > 0 && (
        <div className="ad-table-wrap">
          <table className="ad-table">
            <thead>
              <tr>
                <th scope="col">Trip</th>
                <th scope="col">Departure</th>
                <th scope="col">Guide</th>
                <th scope="col">Capacity</th>
              </tr>
            </thead>
            <tbody>
              {upcoming.map((trip) => (
                <tr key={trip.tripId}>
                  <th scope="row">{trip.title}</th>
                  <td>{displayDate(trip.startDate)}</td>
                  <td>{trip.guideName || "—"}</td>
                  <td>{display(trip.maxParticipants)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default function Overview() {
  const stats = useAdminData("admin/dashboard/stats");
  const trips = useAdminData("admin/trips");

  useEffect(() => {
    if (stats.error) showSindibadAlert({ icon: "error", title: "Could not load statistics", text: stats.error });
  }, [stats.error]);

  useEffect(() => {
    if (trips.error) showSindibadAlert({ icon: "error", title: "Could not load trips", text: trips.error });
  }, [trips.error]);

  return (
    <div className="ad-overview">
      <header className="ad-head">
        <h1>Dashboard Overview</h1>
      </header>
      {stats.loading && (
        <p role="status" className="ad-sub">
          Loading statistics…
        </p>
      )}
      {stats.error && <p className="ad-sub">Could not load statistics. Reload the page to try again.</p>}
      {stats.data && (
        <>
          <div className="ad-overview-metrics">
            {metrics.map(([field, label]) => (
              <div key={field} className="ad-card ad-overview-metric">
                <h2>{label}</h2>
                <p className="ad-big">{display(stats.data[field])}</p>
              </div>
            ))}
          </div>
          <div className="ad-overview-grid">
            <ActivityChart stats={stats.data} />
            <section className="ad-card ad-overview-approvals">
              <h2>Guide approvals</h2>
              <p className="ad-big">
                {display(stats.data.pendingGuideApprovals)}
              </p>
              <p className="ad-sub">Applications awaiting review</p>
              <Link className="ad-link" to="/admin/guides">
                Review applications →
              </Link>
            </section>
          </div>
        </>
      )}
      <UpcomingTrips trips={trips} />
    </div>
  );
}
