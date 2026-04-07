const BASE = import.meta.env.VITE_API_URL || "http://localhost:4001/api";

function getToken() {
  return localStorage.getItem("token");
}

async function request(path: string, options: RequestInit = {}, requireAuth = false) {
  const token = getToken();
  if (requireAuth && !token) throw new Error("Not authenticated");
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

export const api = {
  // Auth
  login: (email: string, password: string) =>
    request("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  signup: (email: string, password: string, display_name: string) =>
    request("/auth/signup", { method: "POST", body: JSON.stringify({ email, password, display_name }) }),
  me: () => request("/auth/me", {}, true),
  changePassword: (current_password: string, new_password: string) =>
    request("/auth/change-password", { method: "POST", body: JSON.stringify({ current_password, new_password }) }, true),

  // Teams - public reads, auth writes
  getTeams: () => request("/teams", {}, true),
  getTeam: (teamId: string) => request(`/teams/${teamId}`),
  getTeamMembers: (teamId: string) => request(`/teams/${teamId}/members`),
  createTeam: (name: string, description?: string) =>
    request("/teams", { method: "POST", body: JSON.stringify({ name, description }) }, true),
  joinTeam: (invite_code: string) =>
    request("/teams/join", { method: "POST", body: JSON.stringify({ invite_code }) }, true),

  // Failures - public reads, auth writes
  getFailures: (teamId: string) => request(`/teams/${teamId}/failures`),
  getFailure: (teamId: string, failureId: string) => request(`/teams/${teamId}/failures/${failureId}`),
  createFailure: (teamId: string, data: Record<string, any>) =>
    request(`/teams/${teamId}/failures`, { method: "POST", body: JSON.stringify(data) }, true),
  updateFailure: (teamId: string, failureId: string, data: Record<string, any>) =>
    request(`/teams/${teamId}/failures/${failureId}`, { method: "PATCH", body: JSON.stringify(data) }, true),
  analyzeFailure: (teamId: string, failureId: string, data: Record<string, any>) =>
    request(`/teams/${teamId}/failures/${failureId}/analyze`, { method: "POST", body: JSON.stringify(data) }, true),

  // Comments - public read & write
  getComments: (teamId: string, failureId: string) => request(`/teams/${teamId}/failures/${failureId}/comments`),
  addComment: (teamId: string, failureId: string, content: string, guest_name?: string) =>
    request(`/teams/${teamId}/failures/${failureId}/comments`, { method: "POST", body: JSON.stringify({ content, guest_name }) }),

  // Chat
  chat: (message: string, teamId?: string) =>
    request("/chat", { method: "POST", body: JSON.stringify({ message, teamId }) }, true),

  // Public feed
  getPublicFailures: (params?: Record<string, string>) => {
    const q = params ? "?" + new URLSearchParams(params).toString() : "";
    return request(`/public/failures${q}`);
  },
  getPublicTeams: () => request("/public/teams"),
};
