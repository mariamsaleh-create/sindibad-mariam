export const redirectByRole = {
  tourist: "/",
  guide: "/guide",
  admin: "/admin",
};

function authError(code, status, fields = []) {
  const error = new Error(code);
  error.code = code;
  error.status = status;
  error.fields = fields;
  return error;
}

async function post(path, payload) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch("/api/auth/" + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      const message =
        typeof data?.message === "string" ? data.message.toLowerCase() : "";
      let code = "SERVER";
      if (response.status === 401) {
        code = /not approved|pending|awaiting/.test(message)
          ? "PENDING"
          : "CREDENTIALS";
      } else if (response.status === 400 || response.status === 409) {
        if (data?.errors) code = "VALIDATION";
        else if (
          /email/.test(message) &&
          /already|in use|exist|taken/.test(message)
        )
          code = "EMAIL";
        else if (
          /phone/.test(message) &&
          /already|in use|exist|taken/.test(message)
        )
          code = "PHONE";
        else code = "INVALID";
      } else if (response.status === 403) code = "FORBIDDEN";
      throw authError(code, response.status, Object.keys(data?.errors || {}));
    }
    if (!data || typeof data !== "object")
      throw authError("RESPONSE", response.status);
    return data;
  } catch (error) {
    if (error.code) throw error;
    throw authError(error.name === "AbortError" ? "TIMEOUT" : "NETWORK");
  } finally {
    clearTimeout(timeout);
  }
}

function normalizeResponse(data, requiredRole, allowPending = false) {
  const role = typeof data.role === "string" ? data.role.toLowerCase() : "";
  const person = data.user;
  if (
    !Object.hasOwn(redirectByRole, role) ||
    (requiredRole && role !== requiredRole) ||
    !person?.personId ||
    typeof person.email !== "string"
  ) {
    throw authError("RESPONSE");
  }
  if (
    !(allowPending && role === "guide" && data.token == null) &&
    (typeof data.token !== "string" ||
      !data.token ||
      data.token.startsWith("mock-token-"))
  ) {
    throw authError("RESPONSE");
  }
  return {
    token: data.token ?? null,
    role: data.role,
    subscriptionId: data.subscriptionId ?? null,
    user: {
      ...person,
      id: person.personId,
      name:
        [person.firstName, person.lastName].filter(Boolean).join(" ") ||
        person.email,
      role,
    },
  };
}

export async function login(email, password) {
  const response = await post("login", { email: email.trim(), password });
  return normalizeResponse(response);
}

export async function registerTourist(personalInfo) {
  const response = await post("register/tourist", personalInfo);
  return normalizeResponse(response, "tourist");
}

export async function registerGuide({
  personalInfo,
  bio,
  experienceYears,
  subscriptionType,
  experienceCertificate,
}) {
  const body = new FormData();
  body.append(
    "personalInfo",
    new Blob([JSON.stringify(personalInfo)], { type: "application/json" }),
  );
  body.append("bio", bio);
  body.append("experienceYears", String(experienceYears));
  body.append("subscriptionType", subscriptionType);
  body.append("experienceCertificate", experienceCertificate);

  let response;
  try {
    response = await fetch("/api/auth/register/guide", {
      method: "POST",
      body,
    });
  } catch (error) {
    throw authError(error.name === "AbortError" ? "TIMEOUT" : "NETWORK");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message = typeof data?.message === "string" ? data.message.toLowerCase() : "";
    let code = "SERVER";
    if (response.status === 400 || response.status === 409) {
      code = data?.errors ? "VALIDATION" : /email/.test(message) ? "EMAIL" : "INVALID";
    } else if (response.status === 403) {
      code = "FORBIDDEN";
    }
    throw authError(code, response.status, Object.keys(data?.errors || {}));
  }
  if (!data || typeof data !== "object") throw authError("RESPONSE", response.status);
  return normalizeResponse(data, "guide", true);
}

export async function activateGuideSubscription(subscriptionId, email, password) {
  const response = await post(`guide/subscribe/${subscriptionId}`, {
    email: email.trim(),
    password,
  });
  return normalizeResponse(response, "guide");
}
