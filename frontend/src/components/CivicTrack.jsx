// services/api.js
const BASE_URL = "http://localhost:8000";

export const api = {
  async get(endpoint, token, params) {
    let url = new URL(BASE_URL + endpoint);
    if (params) Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== "") url.searchParams.append(k, v);
    });
    const headers = token ? { Authorization: "Bearer " + token } : {};
    const res = await fetch(url, { headers });
    if (!res.ok) throw new Error(await res.text());
    return await res.json();
  },
  async post(endpoint, data, token, contentType = "application/json") {
    let body;
    let headers = token ? { Authorization: "Bearer " + token } : {};
    if (contentType.startsWith("multipart")) {
      body = data;
    } else if (contentType === "application/x-www-form-urlencoded") {
      body = new URLSearchParams(data).toString();
      headers["Content-Type"] = contentType;
    } else {
      body = JSON.stringify(data);
      headers["Content-Type"] = contentType;
    }
    const res = await fetch(BASE_URL + endpoint, { method: "POST", headers, body });
    if (!res.ok) throw new Error(await res.text());
    return await res.json();
  },
  async put(endpoint, data, token) {
    const res = await fetch(BASE_URL + endpoint, {
      method: "PUT",
      headers: { "Content-Type": "application/json", ...(token && { Authorization: "Bearer " + token }) },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error(await res.text());
    return await res.json();
  }
};

// CivicTrack.jsx
import React, { useState, useEffect } from "react";
import {
  MapPin, Plus, Filter, AlertTriangle, CheckCircle, Clock,
  Camera, Send, Flag, User, Shield, BarChart3, EyeOff, Eye, Search, X, Upload
} from "lucide-react";
import { api } from "./services/api";

const CATEGORIES = {
  roads: { label: "Roads", icon: "🛣️", color: "bg-red-100 text-red-800" },
  lighting: { label: "Lighting", icon: "💡", color: "bg-yellow-100 text-yellow-800" },
  water_supply: { label: "Water Supply", icon: "💧", color: "bg-blue-100 text-blue-800" },
  cleanliness: { label: "Cleanliness", icon: "🗑️", color: "bg-green-100 text-green-800" },
  public_safety: { label: "Public Safety", icon: "⚠️", color: "bg-orange-100 text-orange-800" },
  obstructions: { label: "Obstructions", icon: "🚧", color: "bg-purple-100 text-purple-800" }
};

const STATUS_CONFIG = {
  reported: { label: "Reported", icon: AlertTriangle, color: "text-red-600" },
  in_progress: { label: "In Progress", icon: Clock, color: "text-yellow-600" },
  resolved: { label: "Resolved", icon: CheckCircle, color: "text-green-600" }
};

export default function CivicTrack() {
  const [token, setToken] = useState(localStorage.getItem("authToken") || "");
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const [currentView, setCurrentView] = useState(token ? "map" : "login");
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [userLocation, setUserLocation] = useState({ lat: 40.7128, lng: -74.006 });
  const [filters, setFilters] = useState({ status: "", category: "", radius: 3 });

  const [uploadedPhotoURLs, setUploadedPhotoURLs] = useState([]);

  useEffect(() => {
    async function fetchMe() {
      if (!token) {
        setUser(null);
        setCurrentView("login");
        return;
      }
      try {
        // Placeholder for fetching user info if /api/auth/me supported
        setUser({ id: 1 });
        setIsAdmin(false);
      } catch {
        setUser(null);
        setToken("");
        setIsAdmin(false);
      }
    }
    fetchMe();
  }, [token]);

  useEffect(() => {
    const fetchIssues = async () => {
      if (!token) return setIssues([]);
      setLoading(true);
      setError(null);
      try {
        let coords = userLocation;
        if (navigator.geolocation) {
          await new Promise((resolve) => {
            navigator.geolocation.getCurrentPosition(
              p => { coords = { lat: p.coords.latitude, lng: p.coords.longitude }; resolve(); },
              resolve
            );
          });
          setUserLocation(coords);
        }
        const params = {
          latitude: coords.lat,
          longitude: coords.lng,
          radius_km: filters.radius,
          status_filter: filters.status || undefined,
          category_filter: filters.category || undefined
        };
        const data = await api.get("/api/issues/nearby", token, params);
        setIssues(Array.isArray(data) ? data : []);
      } catch (e) {
        setError("Could not load issues.");
      }
      setLoading(false);
    };
    fetchIssues();
  }, [token, filters.status, filters.category, filters.radius, userLocation.lat, userLocation.lng]);

  async function handleLogin(ev) {
    ev.preventDefault();
    setLoading(true);
    let { username, password } = ev.target;
    try {
      const res = await api.post(
        "/api/auth/token",
        { username: username.value, password: password.value, grant_type: "password" },
        undefined,
        "application/x-www-form-urlencoded"
      );
      setToken(res.access_token);
      localStorage.setItem("authToken", res.access_token);
      setCurrentView("map");
      setError(null);
    } catch {
      setError("Login failed.");
    }
    setLoading(false);
  }

  async function handleRegister(ev) {
    ev.preventDefault();
    setLoading(true);
    let { email, username, password } = ev.target;
    try {
      await api.post(
        "/api/auth/register",
        { email: email.value, username: username.value, password: password.value },
        undefined,
        "application/json"
      );
      await handleLogin({ preventDefault: () => {}, target: { username, password } });
    } catch {
      setError("Registration failed.");
    }
    setLoading(false);
  }

  async function handlePhotoUpload(files) {
    let formData = new FormData();
    Array.from(files).forEach(f => formData.append("files", f));
    try {
      const res = await api.post("/api/issues/upload-photos", formData, token, "multipart/form-data");
      setUploadedPhotoURLs([...(uploadedPhotoURLs ?? []), ...(res.urls || [])]);
    } catch {
      setError("Photo upload failed.");
    }
  }

  async function handleReportIssue(ev) {
    ev.preventDefault();
    setLoading(true);
    let { title, description, category, address, isAnonymous } = ev.target;
    try {
      await api.post("/api/issues/", {
        title: title.value,
        description: description.value,
        category: category.value,
        latitude: userLocation.lat,
        longitude: userLocation.lng,
        address: address.value || null,
        is_anonymous: isAnonymous.checked,
        photos: uploadedPhotoURLs
      }, token);
      setCurrentView("list");
      setUploadedPhotoURLs([]);
      setError(null);
      setFilters({ ...filters }); // refresh issues list
    } catch {
      setError("Failed to create issue.");
    }
    setLoading(false);
  }

  async function handleFlag(issueId, reason, details ="") {
    try {
      await api.post(`/api/issues/${issueId}/flag`, { reason, details }, token, "application/x-www-form-urlencoded");
      setError(null);
    } catch {
      setError("Failed to flag issue.");
    }
  }

  const visibleIssues = issues.filter(issue => !issue.is_hidden);

  if (currentView === "login")
    return (
      <div className="max-w-md mx-auto mt-16 p-6 bg-white rounded shadow">
        <form onSubmit={handleLogin}>
          <h2 className="text-2xl mb-4 font-bold">Login</h2>
          <input name="username" placeholder="Username" required className="w-full border mb-2 p-2 rounded" />
          <input name="password" placeholder="Password" type="password" required className="w-full border mb-2 p-2 rounded" />
          <button disabled={loading} className="w-full bg-blue-600 text-white p-2 rounded">Sign In</button>
          <div className="mt-3 text-sm">No account? <button className="text-blue-600 underline" type="button" onClick={() => setCurrentView("register")}>Register</button></div>
        </form>
        {error && <div className="text-red-600 mt-2">{error}</div>}
      </div>
    );

  if (currentView === "register")
    return (
      <div className="max-w-md mx-auto mt-16 p-6 bg-white rounded shadow">
        <form onSubmit={handleRegister}>
          <h2 className="text-2xl mb-4 font-bold">Register</h2>
          <input name="email" placeholder="Email" required type="email" className="w-full border mb-2 p-2 rounded" />
          <input name="username" placeholder="Username" required className="w-full border mb-2 p-2 rounded" />
          <input name="password" placeholder="Password" type="password" minLength={8} required className="w-full border mb-2 p-2 rounded" />
          <button disabled={loading} className="w-full bg-green-600 text-white p-2 rounded">Register</button>
          <div className="mt-3 text-sm">Already have an account? <button className="text-blue-600 underline" type="button" onClick={() => setCurrentView("login")}>Login</button></div>
        </form>
        {error && <div className="text-red-600 mt-2">{error}</div>}
      </div>
    );

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 flex h-16 items-center space-x-4">
          <MapPin className="h-8 w-8 text-blue-600" />
          <span className="text-xl font-bold text-gray-900">CivicTrack</span>
          <button onClick={() => setCurrentView("map")} className={`px-3 py-2 rounded text-sm font-medium ${currentView === "map" ? "bg-blue-100 text-blue-700" : "text-gray-600"}`}>Map View</button>
          <button onClick={() => setCurrentView("list")} className={`px-3 py-2 rounded text-sm font-medium ${currentView === "list" ? "bg-blue-100 text-blue-700" : "text-gray-600"}`}>List View</button>
          {token && <button
            onClick={() => setCurrentView("report")}
            className="bg-blue-600 text-white px-4 py-2 rounded text-sm font-medium hover:bg-blue-700 flex items-center space-x-2"
          ><Plus className="h-4 w-4" /><span>Report Issue</span></button>}
          <button onClick={() => { setToken(""); setUser(null); localStorage.removeItem("authToken"); setCurrentView("login"); }}
            className="ml-auto text-gray-500 hover:text-gray-700"><User className="h-5 w-5" /></button>
        </div>
      </nav>
      {currentView !== "admin" && (
        <div className="bg-white shadow-sm border-b p-4">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center space-x-4">
            <Filter className="h-5 w-5 text-gray-500" />
            <select value={filters.status} onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}
              className="border border-gray-300 rounded px-3 py-2 text-sm">
              <option value="">All Statuses</option>
              <option value="reported">Reported</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
            </select>
            <select value={filters.category} onChange={e => setFilters(f => ({ ...f, category: e.target.value }))}
              className="border border-gray-300 rounded px-3 py-2 text-sm">
              <option value="">All Categories</option>
              {Object.entries(CATEGORIES).map(([key, c]) => <option key={key} value={key}>{c.label}</option>)}
            </select>
            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-600">Radius:</span>
              <select value={filters.radius} onChange={e => setFilters(f => ({ ...f, radius: +e.target.value }))}
                className="border border-gray-300 rounded px-3 py-2 text-sm">
                <option value="1">1 km</option>
                <option value="3">3 km</option>
                <option value="5">5 km</option>
              </select>
            </div>
            <div className="ml-auto text-sm text-gray-600">{visibleIssues.length} issues found</div>
          </div>
        </div>
      )}
      {currentView === "list" && (
        <div className="flex-1 bg-gray-50 p-6">
          <div className="max-w-4xl mx-auto">
            <div className="grid gap-6">
              {loading ? <div>Loading...</div> : visibleIssues.length === 0 ? (
                <div className="text-center py-12"><Search className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No issues found</h3>
                  <p className="text-gray-600">Try adjusting your filters or report a new issue.</p>
                </div>
              ) : visibleIssues.map(issue => {
                const StatusIcon = STATUS_CONFIG[issue.status]?.icon ?? AlertTriangle;
                const category = CATEGORIES[issue.category] || { icon: "❓", label: issue.category, color: "bg-gray-100 text-gray-800" };
                return (
                  <div key={issue.id} className="bg-white rounded shadow border p-6">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center space-x-3">
                        <span className="text-2xl">{category.icon}</span>
                        <div>
                          <h3 className="font-semibold text-gray-900">{issue.title}</h3>
                          <div className="flex items-center space-x-2 mt-1">
                            <span className={`px-2 py-1 rounded-full text-xs ${category.color}`}>{category.label}</span>
                            <div className={`flex items-center space-x-1 ${STATUS_CONFIG[issue.status]?.color}`}>
                              <StatusIcon className="h-4 w-4" />
                              <span className="text-sm font-medium">{STATUS_CONFIG[issue.status]?.label ?? issue.status}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="text-xs text-gray-500">{issue.address || `${issue.latitude},${issue.longitude}`}</div>
                      <div className="text-xs text-gray-500">{new Date(issue.created_at).toLocaleDateString()}</div>
                    </div>
                    <p className="text-gray-600 mb-4">{issue.description}</p>
                    {Array.isArray(issue.photos) && issue.photos.length > 0 && (
                      <div className="flex space-x-2 mb-4">
                        {issue.photos.map((p, idx) => <img key={idx} src={p} className="w-20 h-16 object-cover rounded" alt={`Issue photo ${idx+1}`} />)}
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <button className="text-blue-600 text-xs" onClick={() => setCurrentView("detail")}>View Details</button>
                      <button className="text-gray-400 hover:text-red-600" onClick={() => handleFlag(issue.id, "Inappropriate Content")}>
                        <Flag className="h-4 w-4" />{issue.flag_count > 0 && <span className="text-xs text-red-600 ml-1">{issue.flag_count} flags</span>}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
      {currentView === "report" && (
        <div className="flex-1 bg-gray-50 p-6">
          <div className="max-w-2xl mx-auto">
            <form className="bg-white rounded p-8" onSubmit={handleReportIssue}>
              <h2 className="text-2xl font-bold mb-6">Report an Issue</h2>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Title *</label>
                <input name="title" required className="w-full border rounded px-3 py-2 mb-3" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Category *</label>
                <select name="category" required className="w-full border rounded px-3 py-2 mb-3">
                  <option value="">Select</option>
                  {Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Description *</label>
                <textarea name="description" rows={4} required className="w-full border rounded px-3 py-2 mb-3" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Address (optional)</label>
                <input name="address" className="w-full border rounded px-3 py-2 mb-3" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Photos (max 3)</label>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={e => handlePhotoUpload(e.target.files)}
                  className="border rounded px-3 py-2"
                />
                <div className="flex space-x-2 mt-2">
                  {uploadedPhotoURLs.map((url, i) => <img src={url} alt="" key={i} className="w-20 h-20 object-cover rounded" />)}
                </div>
              </div>
              <div className="flex items-center mt-2 mb-2">
                <input type="checkbox" name="isAnonymous" id="isAnonymous" className="mr-2" />
                <label htmlFor="isAnonymous" className="text-sm">Report anonymously</label>
              </div>
              <div className="flex justify-end mt-2">
                <button type="submit" disabled={loading} className="bg-blue-600 text-white px-6 py-2 rounded">Submit</button>
              </div>
              {error && <div className="text-red-600 mt-2">{error}</div>}
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
