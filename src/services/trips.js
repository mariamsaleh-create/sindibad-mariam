async function requestData(url, signal) {
  const response = await fetch(url, { signal });
  if (!response.ok) {
    const error = new Error("Failed to load data (" + response.status + ")");
    error.status = response.status;
    throw error;
  }
  return response.json();
}

export async function getTrips({
  keyword = "",
  categoryId = null,
  signal,
} = {}) {
  const value = String(keyword).trim();
  const url =
    categoryId != null
      ? "/api/trips/category/" + encodeURIComponent(categoryId)
      : value
        ? "/api/trips/search?" + new URLSearchParams({ keyword: value })
        : "/api/trips";
  const data = await requestData(url, signal);
  if (!Array.isArray(data)) throw new Error("Expected a list of trips");
  return data;
}

export async function getTrip(tripId, { signal } = {}) {
  const data = await requestData(
    "/api/trips/" + encodeURIComponent(tripId),
    signal,
  );
  if (
    !data ||
    typeof data !== "object" ||
    Array.isArray(data) ||
    data.tripId == null
  ) {
    throw new Error("Expected a trip");
  }
  return data;
}

// Arabic copy for the seeded demo trip. Other trips use translations from the API when available.
export function localizeTrip(trip, language) {
  if (!trip || language !== "ar") return trip;

  const isDemo =
    trip.title === "Wadi Rum Stargazing (Demo)" &&
    trip.guideName === "Demo Guide";

  return {
    ...trip,
    title:
      trip.titleAr?.trim() ||
      (isDemo ? "ليلة تحت نجوم وادي رم (رحلة تجريبية)" : trip.title),
    description:
      trip.descriptionAr?.trim() ||
      (isDemo
        ? "أمسية في وادي رم لمشاهدة النجوم والاستمتاع بهدوء الصحراء."
        : trip.description),
    guideName:
      trip.guideNameAr?.trim() || (isDemo ? "مرشد تجريبي" : trip.guideName),
  };
}

export async function getTripCategories({ signal } = {}) {
  const data = await requestData("/api/categories", signal);
  if (!Array.isArray(data)) throw new Error("Expected a list of categories");
  return data;
}

// Keep backend-created trips visually complete even before an admin uploads a photo.
export function getTripImage(trip) {
  if (trip?.tripImageUrl) return trip.tripImageUrl;
  const text = `${trip?.title ?? ""} ${trip?.categoryName ?? ""}`.toLowerCase();
  const matches = [
    ["petra", "petra"],
    ["wadi rum", "wadirum"],
    ["rum", "wadirum"],
    ["dead sea", "deadsea"],
    ["jerash", "jerash"],
    ["aqaba", "aqaba"],
    ["amman", "amman"],
    ["madaba", "madaba"],
    ["ajloun", "ajloun"],
    ["karak", "karak"],
  ];
  const match = matches.find(([name]) => text.includes(name));
  return `/images/destinations/${match?.[1] ?? "amman"}.jpg`;
}
