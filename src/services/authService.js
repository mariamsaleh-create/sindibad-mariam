import { apiRequest } from "./adminApi";

// Local demo accounts for the frontend prototype.
export const demoAccounts = {
  tourist: {
    id: 1,
    name: 'Demo Traveler',
    email: 'tourist@sindibad.demo',
    password: 'Demo123!',
    role: 'tourist',
  },
  guide: {
    id: 2,
    name: 'Demo Guide',
    email: 'guide@sindibad.demo',
    password: 'Demo123!',
    role: 'guide',
  },
  admin: {
    id: 3,
    name: 'Demo Admin',
    email: 'admin@sindibad.demo',
    password: 'Demo123!',
    role: 'admin',
  },
};

export const redirectByRole = {
  tourist: '/',
  guide: '/guide',
  admin: '/admin',
};

export async function login(email, password) {
  const account = Object.values(demoAccounts).find(
    (item) => item.email.toLowerCase() === email.trim().toLowerCase()
      && item.password === password
  );

  if (!account) {
    const data = await apiRequest("auth/login", {
      method: "POST",
      body: { email: email.trim(), password },
    });
    return {
      token: data.token,
      user: {
        id: data.user.personId,
        name: [data.user.firstName, data.user.lastName].filter(Boolean).join(" "),
        email: data.user.email,
        role: data.role.toLowerCase(),
      },
    };
  }

  return {
    token: 'mock-token-' + account.id,
    user: {
      id: account.id,
      name: account.name,
      email: account.email,
      role: account.role,
    },
  };
}
