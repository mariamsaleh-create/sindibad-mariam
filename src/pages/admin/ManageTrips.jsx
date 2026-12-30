import { useEffect, useState } from "react";
import { useAdminData } from "./useAdminData";
import { confirmSindibadAction, showSindibadAlert } from "../../utils/sindibadAlert";
import "./ManageTrips.css";

const blank = { categoryId: "", title: "", description: "", startDate: "", endDate: "", maxParticipants: "", pricePerPerson: "" };
const fields = [
  ["title", "Title", "text"],
  ["startDate", "Start date", "datetime-local"],
  ["endDate", "End date", "datetime-local"],
  ["maxParticipants", "Maximum participants", "number"],
  ["pricePerPerson", "Price per person", "number"],
];

function formatTripDate(value) {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(parsed).replace(/, (?=\d{1,2}:)/, " · ");
}

export default function ManageTrips() {
  const { data, error, loading, request, reload } = useAdminData("admin/trips");
  const categories = useAdminData("categories");
  const [draft, setDraft] = useState(null);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const shown = (data ?? []).filter((trip) => `${trip.title} ${trip.guideName ?? ""} ${trip.categoryName ?? ""}`.toLowerCase().includes(query.trim().toLowerCase()));

  useEffect(() => {
    if (error) showSindibadAlert({ icon: "error", title: "Could not load trips", text: error });
  }, [error]);

  useEffect(() => {
    if (categories.error) showSindibadAlert({ icon: "error", title: "Could not load categories", text: categories.error });
  }, [categories.error]);

  function edit(trip) {
    setDraft(trip ? {
      ...trip,
      startDate: trip.startDate?.slice(0, 16) ?? "",
      endDate: trip.endDate?.slice(0, 16) ?? "",
    } : { ...blank });
  }

  async function act(task, success) {
    setBusy(true);
    try {
      await task();
      reload();
      showSindibadAlert({ icon: "success", title: "Success", text: success });
    } catch (error) {
      showSindibadAlert({ icon: "error", title: "Action failed", text: error.message });
    } finally {
      setBusy(false);
    }
  }

  function save(event) {
    event.preventDefault();
    const requiredFields = [
      [draft.title, "Title"],
      [draft.startDate, "Start date"],
      [draft.endDate, "End date"],
      [draft.maxParticipants, "Maximum participants"],
      [draft.pricePerPerson, "Price per person"],
      [draft.categoryId, "Category"],
      [draft.description, "Description"],
    ];
    if (requiredFields.some(([value]) => String(value ?? "").trim() === "")) {
      showSindibadAlert({
        icon: "warning",
        title: "Missing information",
        text: "Please complete all required fields.",
      });
      return;
    }

    const startTime = Date.parse(draft.startDate);
    const endTime = Date.parse(draft.endDate);
    const maxParticipants = Number(draft.maxParticipants);
    const pricePerPerson = Number(draft.pricePerPerson);
    if (!Number.isFinite(startTime) || !Number.isFinite(endTime)) {
      showSindibadAlert({
        icon: "warning",
        title: "Invalid date",
        text: "Please enter valid start and end dates.",
      });
      return;
    }
    if (
      !Number.isInteger(maxParticipants) || maxParticipants < 1
      || !Number.isInteger(pricePerPerson) || pricePerPerson <= 0
    ) {
      showSindibadAlert({
        icon: "warning",
        title: "Invalid trip details",
        text: "Check the participants and price values. Price must be a whole number.",
      });
      return;
    }
    if (startTime <= Date.now() || endTime <= Date.now()) {
      showSindibadAlert({
        icon: "warning",
        title: "Invalid date",
        text: "Both trip dates must be in the future.",
      });
      return;
    }
    if (endTime <= startTime) {
      showSindibadAlert({ icon: "warning", title: "Check the dates", text: "End date must be after the start date." });
      return;
    }
    const body = {
      title: draft.title.trim(), description: draft.description.trim(),
      categoryId: Number(draft.categoryId),
      startDate: draft.startDate, endDate: draft.endDate,
      maxParticipants, pricePerPerson,
      tripImageUrl: draft.tripImageUrl ?? null,
    };
    void act(async () => {
      await request(draft.tripId ? `admin/trips/${draft.tripId}` : "admin/trips", { method: draft.tripId ? "PUT" : "POST", body });
      setDraft(null);
    }, "Trip saved.");
  }

  function upload(event, tripId) {
    const image = event.currentTarget.files[0];
    event.currentTarget.value = "";
    if (!image) return;
    const body = new FormData();
    body.append("image", image);
    void act(async () => {
      const updated = await request(`admin/trips/${tripId}/image`, { method: "POST", body });
      setDraft((current) => current?.tripId === tripId ? { ...current, tripImageUrl: updated.tripImageUrl } : current);
    }, "Trip image uploaded.");
  }

  return <>
    <header className="ad-head"><h1>Manage Trips</h1><button className="ad-btn" disabled={busy} onClick={() => edit(null)}>Add trip</button></header>
    {draft && <form className="ad-card ad-trips-form" noValidate onInvalid={(event) => event.preventDefault()} onSubmit={save}>
      <h2>{draft.tripId ? "Edit trip" : "New trip"}</h2>
      <div className="ad-trips-fields">
        {fields.map(([name, label, type]) => <label key={name}>{label}
          <input required type={type} value={draft[name]} onChange={(event) => setDraft({ ...draft, [name]: event.target.value })}
            maxLength={name === "title" ? 200 : undefined}
            min={type === "number" ? "1" : undefined}
            step="1" />
        </label>)}
        <label>Category<select required value={draft.categoryId} onChange={(event) => setDraft({ ...draft, categoryId: event.target.value })}>
          <option value="">Select category</option>
          {(categories.data ?? []).map((category) => <option key={category.categoryId} value={category.categoryId}>{category.categoryName}</option>)}
        </select></label>
      </div>
      <label>Description<textarea required value={draft.description} rows={4} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></label>
      <div className="ad-trips-actions">
        <button className="ad-btn" type="submit" disabled={busy || categories.loading}>Save trip</button>
        <button className="ad-ghost" type="button" disabled={busy} onClick={() => setDraft(null)}>Cancel</button>
      </div>
    </form>}
    <section className="ad-card">
      <div className="ad-trips-toolbar">
        <h2>Trip catalog</h2>
        <label className="ad-trips-search">Search trips<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
      </div>
      {loading && <p role="status">Loading trips…</p>}
      {!loading && !error && !shown.length && <p>No matching trips.</p>}
      {shown.length > 0 && <div className="ad-table-wrap"><table className="ad-table">
        <thead><tr>{["Trip", "Start / End", "Price per person", "Capacity", "Status", "Actions"].map((label) => <th scope="col" key={label}>{label}</th>)}</tr></thead>
        <tbody>{shown.map((trip) => <tr key={trip.tripId}>
          <td><strong>{trip.title}</strong><p className="ad-muted">{trip.categoryName} · {trip.guideName}</p></td>
          <td>{formatTripDate(trip.startDate)}<br />{formatTripDate(trip.endDate)}</td>
          <td>{trip.pricePerPerson}</td><td>{trip.maxParticipants}</td><td>{trip.tripStatus}</td>
          <td><div className="ad-trips-actions">
            <button className="ad-ghost" disabled={busy} onClick={() => edit(trip)}>Edit</button>
            <label className="ad-trip-upload" title={trip.tripImageUrl ? "Change trip image" : "Add trip image"}>
              <input type="file" accept="image/*" disabled={busy} aria-label={`${trip.tripImageUrl ? "Change" : "Add"} image for ${trip.title}`} onChange={(event) => upload(event, trip.tripId)} />
              <span className="ad-trip-upload-button"><span className="ad-trip-upload-plus" aria-hidden="true">+</span>{trip.tripImageUrl ? "Change image" : "Add image"}</span>
            </label>
            <button className="ad-ghost" disabled={busy} onClick={async () => {
              const confirmation = await confirmSindibadAction({ title: "Delete trip?", text: `Delete "${trip.title}"?`, confirmText: "Delete" });
              if (confirmation.isConfirmed) void act(async () => {
                await request(`admin/trips/${trip.tripId}`, { method: "DELETE" });
                setDraft((current) => current?.tripId === trip.tripId ? null : current);
              }, "Trip deleted.");
            }}>Delete</button>
          </div></td>
        </tr>)}</tbody>
      </table></div>}
    </section>
  </>;
}
