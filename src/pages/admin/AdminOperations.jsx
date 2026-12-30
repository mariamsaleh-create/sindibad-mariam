import { useEffect, useState } from "react";
import { useAdminData } from "./useAdminData";
import { confirmSindibadAction, showSindibadAlert } from "../../utils/sindibadAlert";
import "./AdminOperations.css";

function useOperation() {
  const [busy, setBusy] = useState(false);
  async function run(action, success) {
    setBusy(true);
    try {
      await action();
      if (success) {
        showSindibadAlert({ icon: "success", title: "Success", text: success });
      }
    }
    catch (failure) {
      showSindibadAlert({ icon: "error", title: "Action failed", text: failure.message });
    }
    finally { setBusy(false); }
  }
  return { busy, run };
}

function Heading({ title }) {
  return <header className="ad-head"><h1>{title}</h1></header>;
}

function Feedback({ source, empty }) {
  useEffect(() => {
    if (source.error) {
      showSindibadAlert({ icon: "error", title: "Could not load data", text: source.error });
    }
  }, [source.error]);

  return <>
    {source.loading && <p role="status">Loading…</p>}
    {source.error && <p className="ad-muted">Could not load this data. Refresh the page to try again.</p>}
    {!source.loading && !source.error && !source.data?.length && <p>{empty}</p>}
  </>;
}

export function GuideApprovals() {
  return <>
    <Heading title="Guide Management" />
    <section className="ad-card ad-ops-section">
      <h2>Guide approvals and availability</h2>
      <p className="ad-muted">The current backend exposes guide suspension only. Approval and availability endpoints are not available yet.</p>
    </section>
  </>;
}

export function BookingFollowUp() {
  const source = useAdminData("admin/bookings/guide-direct");
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const rows = source.data?.filter((booking) => [booking.bookingId, booking.touristName, booking.guideName, booking.bookingStatus].join(" ").toLowerCase().includes(needle)) ?? [];

  return <>
    <Heading title="Direct Guide Bookings" source={source} />
    <section className="ad-card ad-ops-section">
      <div className="ad-ops-filters"><label>Search bookings<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} /></label></div>
      <Feedback source={source} empty="No direct guide bookings." />
      {!rows.length && !!source.data?.length && <p>No matching bookings.</p>}
      {!!rows.length && <div className="ad-table-wrap"><table className="ad-table">
        <thead><tr>{["ID", "Traveler", "Guide", "Date", "Guests", "Total", "Status"].map((label) => <th scope="col" key={label}>{label}</th>)}</tr></thead>
        <tbody>{rows.map((booking) => <tr key={booking.bookingId}>
          <td>#{booking.bookingId}</td><td>{booking.touristName}</td><td>{booking.guideName}</td>
          <td>{booking.bookingDate?.replace("T", " ")}</td><td>{booking.numberOfGuests}</td><td>{booking.totalPrice}</td><td>{booking.bookingStatus}</td>
        </tr>)}</tbody>
      </table></div>}
    </section>
  </>;
}

export function ManageCategories() {
  const source = useAdminData("categories");
  const operation = useOperation();
  const [draft, setDraft] = useState(null);

  function save(event) {
    event.preventDefault();
    const categoryName = draft.categoryName.trim();
    if (!categoryName) return;
    void operation.run(async () => {
      await source.request(draft.categoryId ? `admin/categories/${draft.categoryId}` : "admin/categories", {
        method: draft.categoryId ? "PUT" : "POST",
        body: { categoryName, description: draft.description?.trim() ?? "" },
      });
      setDraft(null);
      source.reload();
    }, "Category saved.");
  }

  return <>
    <Heading title="Trip Categories" source={source} />
    <section className="ad-card ad-ops-section">
      <button className="ad-btn" disabled={operation.busy} onClick={() => setDraft({ categoryName: "", description: "" })}>Add category</button>
      <Feedback source={source} empty="No categories." />
      {draft && <form className="ad-ops-filters" onSubmit={save}>
        <label>Name<input required value={draft.categoryName} onChange={(event) => setDraft({ ...draft, categoryName: event.target.value })} /></label>
        <label>Description<input value={draft.description ?? ""} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></label>
        <button className="ad-btn" disabled={operation.busy}>Save category</button>
        <button type="button" className="ad-ghost" disabled={operation.busy} onClick={() => setDraft(null)}>Cancel</button>
      </form>}
      {source.data?.map((category) => <article key={category.categoryId} className="ad-guide ad-ops-guide">
        <div className="grow"><strong>{category.categoryName}</strong><p className="ad-muted">{category.description}</p></div>
        <div className="ad-ops-actions">
          <button className="ad-ghost" disabled={operation.busy} onClick={() => setDraft(category)}>Edit</button>
          <button className="ad-ghost" disabled={operation.busy} onClick={async () => {
            const confirmation = await confirmSindibadAction({ title: "Delete category?", text: `Delete "${category.categoryName}"?`, confirmText: "Delete" });
            if (confirmation.isConfirmed) void operation.run(async () => {
              await source.request(`admin/categories/${category.categoryId}`, { method: "DELETE" });
              setDraft((current) => current?.categoryId === category.categoryId ? null : current);
              source.reload();
            }, "Category deleted.");
          }}>Delete</button>
        </div>
      </article>)}
    </section>
  </>;
}
