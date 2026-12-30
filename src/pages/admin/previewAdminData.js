const categories = [{ categoryId: 1, categoryName: "Culture & history", description: "Guided heritage tours" }];

export const previewAdminData = {
  "admin/dashboard/stats": {
    totalPersons: 12, totalTourists: 8, totalGuides: 3, pendingGuideApprovals: 1,
    totalTrips: 1, totalBookings: 1, totalAdminEarnings: 24,
  },
  "admin/trips": [{
    tripId: 1, title: "Petra Heritage Walk", description: "A guided walk through Petra.",
    guideId: 1, guideName: "Sample guide", categoryId: 1, categoryName: categories[0].categoryName,
    startDate: "2027-04-10T09:00:00", endDate: "2027-04-10T14:00:00",
    pricePerPerson: 85, maxParticipants: 8, tripStatus: "Upcoming",
  }],
  categories,
  "admin/guides/pending": [{
    guideId: 2, firstName: "Sample", lastName: "Applicant", email: "guide@example.com",
    experienceYears: 3, availableDays: "Saturday–Thursday", approvalStatus: "Pending",
  }],
  "admin/bookings/guide-direct": [{
    bookingId: 1, touristName: "Sample traveler", guideName: "Sample guide",
    bookingDate: "2027-04-10T09:00:00", numberOfGuests: 2, totalPrice: 170, bookingStatus: "Confirmed",
  }],
};

const storageKey = "sindibad:local-admin:v1";

function getData() {
  try {
    const saved = JSON.parse(globalThis.localStorage?.getItem(storageKey) ?? "null");
    return saved ? { ...structuredClone(previewAdminData), ...saved } : structuredClone(previewAdminData);
  } catch {
    return structuredClone(previewAdminData);
  }
}

export function readLocalAdminData(path) {
  const data = getData();
  if (path === "admin/dashboard/stats") {
    return {
      ...data[path],
      totalTrips: data["admin/trips"].length,
      pendingGuideApprovals: data["admin/guides/pending"].filter((guide) => guide.approvalStatus === "Pending").length,
    };
  }
  if (path === "admin/guides/pending") return data[path].filter((guide) => guide.approvalStatus === "Pending");
  return data[path];
}

function imageUrl(file) {
  return new Promise((resolve, reject) => {
    if (!file?.type?.startsWith("image/")) {
      reject(new Error("Choose an image file."));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read the image."));
    reader.readAsDataURL(file);
  });
}

export async function updateLocalAdminData(path, { method, body }) {
  const [target, search] = path.split("?");
  const [, type, rawId, action] = target.split("/");
  const id = Number(rawId);
  const collections = {
    trips: ["admin/trips", "tripId"],
    categories: ["categories", "categoryId"],
    guides: ["admin/guides/pending", "guideId"],
  };
  const collection = collections[type];
  if (!collection) throw new Error("This action is unavailable in local admin.");
  const [key, idField] = collection;
  const replacementImage = action === "image" ? await imageUrl(body.get("image")) : null;
  const data = getData();
  const rows = data[key];
  const current = rows.find((item) => item[idField] === id);
  let result = null;

  if (type === "guides") {
    if (!current && method === "DELETE" && id === 1) {
      throw new Error("The sample guide is assigned to a trip. Use a guide ID listed in the sample applications.");
    }
    if (!current) throw new Error("Sample guide not found.");
    const status = method === "DELETE" ? "Suspended" : new URLSearchParams(search).get("status");
    if (!["Approved", "Rejected", "Suspended"].includes(status)) throw new Error("Choose a valid guide status.");
    current.approvalStatus = status;
  } else if (method === "DELETE") {
    if (!current) throw new Error("Record not found.");
    if (type === "categories" && data["admin/trips"].some((trip) => trip.categoryId === id)) {
      throw new Error("Move the trips to another category before deleting this one.");
    }
    data[key] = rows.filter((item) => item[idField] !== id);
  } else if (action === "image") {
    if (!current) throw new Error("Trip not found.");
    current.tripImageUrl = replacementImage;
    result = current;
  } else {
    if (method === "PUT" && !current) throw new Error("Record not found.");
    const nextId = Math.max(0, ...rows.map((item) => item[idField])) + 1;
    result = { ...current, ...body, [idField]: current?.[idField] ?? nextId };
    if (type === "trips") {
      const category = data.categories.find((item) => item.categoryId === result.categoryId);
      if (!category) throw new Error("Select an existing category.");
      result.categoryName = category.categoryName;
      result.guideName = current?.guideId === result.guideId ? current.guideName : "Guide #" + result.guideId;
      result.tripStatus = current?.tripStatus ?? "Upcoming";
    }
    data[key] = current ? rows.map((item) => item[idField] === id ? result : item) : [...rows, result];
    if (type === "categories") {
      for (const trip of data["admin/trips"]) {
        if (trip.categoryId === result.categoryId) trip.categoryName = result.categoryName;
      }
    }
  }

  try {
    globalThis.localStorage.setItem(storageKey, JSON.stringify(data));
  } catch (error) {
    throw new Error("Could not save in this browser. If uploading an image, try a smaller file.", { cause: error });
  }
  return result;
}
