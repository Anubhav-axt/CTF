const CyberAPI = (() => {
  const tokenKey = "cyberctf_token";
  const userKey = "cyberctf_user";

  const getToken = () => localStorage.getItem(tokenKey);
  const getUser = () => {
    try {
      return JSON.parse(localStorage.getItem(userKey) || "null");
    } catch (error) {
      return null;
    }
  };

  const setSession = ({ token, user }) => {
    if (token) localStorage.setItem(tokenKey, token);
    if (user) localStorage.setItem(userKey, JSON.stringify(user));
  };

  const clearSession = () => {
    localStorage.removeItem(tokenKey);
    localStorage.removeItem(userKey);
  };

  const request = async (path, options = {}) => {
    const headers = {
      "Content-Type": "application/json",
      ...(options.headers || {})
    };
    const token = getToken();

    if (token) headers.Authorization = `Bearer ${token}`;
    if (options.body instanceof FormData) delete headers["Content-Type"];

    const response = await fetch(`/api${path}`, {
      ...options,
      headers
    });

    const data = await response.json().catch(() => ({ success: false, message: "Invalid server response" }));

    if (!response.ok) {
      const error = new Error(data.message || "Request failed");
      error.data = data;
      throw error;
    }

    return data;
  };

  return {
    getToken,
    getUser,
    setSession,
    clearSession,
    request,
    register: (payload) => request("/register", { method: "POST", body: JSON.stringify(payload) }),
    login: (payload) => request("/login", { method: "POST", body: JSON.stringify(payload) }),
    profile: () => request("/profile"),
    updateProfile: (payload) => request("/profile", { method: "PUT", body: JSON.stringify(payload) }),
    questions: () => request("/questions"),
    question: (id) => request(`/questions/${id}`),
    submit: (id, flag) => request(`/questions/${id}/submit`, { method: "POST", body: JSON.stringify({ flag }) }),
    hint: (id) => request(`/questions/${id}/hint`, { method: "POST" }),
    leaderboard: () => request("/leaderboard"),
    verifyEmail: (otp) => request("/verify/email", { method: "POST", body: JSON.stringify({ otp }) }),
    resendVerification: () => request("/verify/resend", { method: "POST" }),
    forgotPassword: (email) => request("/forgot-password", { method: "POST", body: JSON.stringify({ email }) }),
    resetPassword: (payload) => request("/reset-password", { method: "POST", body: JSON.stringify(payload) }),
    adminDashboard: () => request("/admin/dashboard"),
    adminUsers: () => request("/admin/users"),
    adminSubmissions: () => request("/admin/submissions"),
    adminQuestions: () => request("/admin/questions"),
    adminCreateQuestion: (payload) => request("/admin/questions", { method: "POST", body: JSON.stringify(payload) }),
    adminUpdateQuestion: (id, payload) => request(`/admin/questions/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
    adminDeleteQuestion: (id) => request(`/admin/questions/${id}`, { method: "DELETE" }),
    adminUploadAttachment: (id, formData) => request(`/admin/questions/${id}/upload`, { method: "POST", body: formData }),
    adminResetScores: () => request("/admin/reset-scores", { method: "POST" })
  };
})();
