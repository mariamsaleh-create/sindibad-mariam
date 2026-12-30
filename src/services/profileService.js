export function readProfileSession() {
  for (const storage of [localStorage, sessionStorage]) {
    try {
      const token = storage.getItem("token");
      const user = JSON.parse(storage.getItem("user") || "null");
      if (token && user?.email) return { token, user, storage };
    } catch {
      // Ignore invalid saved session data.
    }
  }
  return null;
}

function checkSession(session) {
  const current = readProfileSession();
  if (!current || current.token !== session?.token || current.token.startsWith("mock-token-")) {
    const error = new Error("Authentication required");
    error.status = 401;
    throw error;
  }
}

export async function updateProfileImage(session, file) {
  checkSession(session);
  const body = new FormData();
  body.append("image", file);
  const response = await fetch("/api/profile/image", {
    method: "POST",
    headers: { Authorization: `Bearer ${session.token}` },
    body,
  });
  if (!response.ok) {
    const error = new Error("Image upload failed");
    error.status = response.status;
    throw error;
  }
  const data = await response.json();
  if (typeof data.profileImage !== "string" || !data.profileImage) {
    throw new Error("Unexpected image response");
  }
  return data.profileImage;
}

export async function deleteProfileImage(session) {
  checkSession(session);
  const response = await fetch("/api/profile/image", {
    method: "DELETE",
    headers: { Authorization: `Bearer ${session.token}` },
  });
  if (!response.ok) {
    const error = new Error("Image deletion failed");
    error.status = response.status;
    throw error;
  }
}

export function saveProfileImage(session, profileImage) {
  checkSession(session);
  const currentUser = JSON.parse(session.storage.getItem("user"));
  const user = { ...currentUser, profileImage };
  session.storage.setItem("user", JSON.stringify(user));
  window.dispatchEvent(new Event("profile-updated"));
  return user;
}
