import React, { useState, useEffect, useRef } from 'react';
import { 
  MapPin, Plus, Filter, AlertTriangle, CheckCircle, Clock, 
  Camera, Send, Flag, User, Shield, BarChart3, Eye, EyeOff,
  Navigation, Search, X, Upload, Star
} from 'lucide-react';
import { issuesApi, authApi, adminApi } from '../services/api';

// Mock data for demonstration
const MOCK_ISSUES = [
  {
    id: 1,
    title: "Large pothole on Main Street",
    description: "Deep pothole causing damage to vehicles near the intersection",
    category: "roads",
    status: "reported",
    latitude: 40.7128,
    longitude: -74.0060,
    distance_km: 0.5,
    created_at: "2024-01-15T10:30:00Z",
    flag_count: 0,
    photos: ["/api/uploads/pothole1.jpg"]
  },
  {
    id: 2,
    title: "Broken street light",
    description: "Street light has been flickering for weeks, now completely dark",
    category: "lighting",
    status: "in_progress",
    latitude: 40.7589,
    longitude: -73.9851,
    distance_km: 1.2,
    created_at: "2024-01-14T15:45:00Z",
    flag_count: 0,
    photos: []
  },
  {
    id: 3,
    title: "Water leak near park",
    description: "Continuous water leak creating muddy conditions",
    category: "water_supply",
    status: "resolved",
    latitude: 40.7505,
    longitude: -73.9934,
    distance_km: 2.1,
    created_at: "2024-01-13T09:15:00Z",
    resolved_at: "2024-01-16T14:30:00Z",
    flag_count: 0,
    photos: ["/api/uploads/leak1.jpg", "/api/uploads/leak2.jpg"]
  }
];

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

// Main CivicTrack Application Component
const CivicTrack = () => {
  const [currentView, setCurrentView] = useState('map');
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [userLocation, setUserLocation] = useState({ lat: 40.7128, lng: -74.0060 });
  const [filters, setFilters] = useState({
    status: '',
    category: '',
    radius: 3
  });
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);

  // Get user location and fetch issues on component mount
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Get user location
        if (navigator.geolocation) {
          const position = await new Promise((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject);
          });
          
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        }
        
        // Fetch issues
        const response = await issuesApi.getAll(filters);
        setIssues(response.data);
      } catch (err) {
        console.error('Error fetching data:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [filters]);

  // Filter issues based on current filters
  const filteredIssues = issues.filter(issue => {
    if (filters.status && issue.status !== filters.status) return false;
    if (filters.category && issue.category !== filters.category) return false;
    if (issue.distance_km > filters.radius) return false;
    return true;
  });

  const renderNavigation = () => (
    <nav className="bg-white shadow-sm border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-2">
            <MapPin className="h-8 w-8 text-blue-600" />
            <span className="text-xl font-bold text-gray-900">CivicTrack</span>
          </div>
          
          <div className="flex items-center space-x-4">
            <button
              onClick={() => setCurrentView('map')}
              className={`px-3 py-2 rounded-md text-sm font-medium ${
                currentView === 'map' 
                  ? 'bg-blue-100 text-blue-700' 
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Map View
            </button>
            <button
              onClick={() => setCurrentView('list')}
              className={`px-3 py-2 rounded-md text-sm font-medium ${
                currentView === 'list' 
                  ? 'bg-blue-100 text-blue-700' 
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              List View
            </button>
            <button
              onClick={() => setCurrentView('report')}
              className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700 flex items-center space-x-2"
            >
              <Plus className="h-4 w-4" />
              <span>Report Issue</span>
            </button>
            
            {isAdmin && (
              <button
                onClick={() => setCurrentView('admin')}
                className={`px-3 py-2 rounded-md text-sm font-medium flex items-center space-x-1 ${
                  currentView === 'admin' 
                    ? 'bg-purple-100 text-purple-700' 
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <Shield className="h-4 w-4" />
                <span>Admin</span>
              </button>
            )}
            
            <button
              onClick={() => setUser(user ? null : { id: 1, name: 'John Doe' })}
              className="text-gray-500 hover:text-gray-700"
            >
              <User className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </nav>
  );

  const renderFilters = () => (
    <div className="bg-white shadow-sm border-b p-4">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-wrap items-center space-x-4 space-y-2">
          <Filter className="h-5 w-5 text-gray-500" />
          
          <select
            value={filters.status}
            onChange={(e) => setFilters({...filters, status: e.target.value})}
            className="border border-gray-300 rounded-md px-3 py-2 text-sm"
          >
            <option value="">All Statuses</option>
            <option value="reported">Reported</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
          </select>
          
          <select
            value={filters.category}
            onChange={(e) => setFilters({...filters, category: e.target.value})}
            className="border border-gray-300 rounded-md px-3 py-2 text-sm"
          >
            <option value="">All Categories</option>
            {Object.entries(CATEGORIES).map(([key, category]) => (
              <option key={key} value={key}>{category.label}</option>
            ))}
          </select>
          
          <div className="flex items-center space-x-2">
            <span className="text-sm text-gray-600">Radius:</span>
            <select
              value={filters.radius}
              onChange={(e) => setFilters({...filters, radius: parseFloat(e.target.value)})}
              className="border border-gray-300 rounded-md px-3 py-2 text-sm"
            >
              <option value="1">1 km</option>
              <option value="3">3 km</option>
              <option value="5">5 km</option>
            </select>
          </div>
          
          <div className="ml-auto text-sm text-gray-600">
            {filteredIssues.length} issues found
          </div>
        </div>
      </div>
    </div>
  );

  const renderMapView = () => (
    <div className="flex-1 bg-gray-100 relative">
      <div className="absolute inset-0 bg-gradient-to-br from-blue-50 to-green-50 flex items-center justify-center">
        <div className="text-center p-8 bg-white rounded-lg shadow-lg max-w-md">
          <MapPin className="h-16 w-16 text-blue-600 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Interactive Map</h3>
          <p className="text-gray-600 mb-4">
            Issues would be displayed as pins on an interactive map here. 
            In a full implementation, this would integrate with Google Maps, 
            Mapbox, or similar mapping service.
          </p>
          <div className="grid grid-cols-2 gap-4 text-sm">
            {filteredIssues.slice(0, 4).map(issue => (
              <div key={issue.id} className="bg-gray-50 p-3 rounded-lg text-left">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-medium">{CATEGORIES[issue.category].icon}</span>
                  <span className={`px-2 py-1 rounded-full text-xs ${CATEGORIES[issue.category].color}`}>
                    {CATEGORIES[issue.category].label}
                  </span>
                </div>
                <h4 className="font-medium text-gray-900 text-sm mb-1">{issue.title}</h4>
                <p className="text-xs text-gray-600">{issue.distance_km} km away</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  const renderIssueCard = (issue) => {
    const StatusIcon = STATUS_CONFIG[issue.status].icon;
    const category = CATEGORIES[issue.category];
    
    return (
      <div key={issue.id} className="bg-white rounded-lg shadow-sm border p-6 hover:shadow-md transition-shadow">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center space-x-3">
            <span className="text-2xl">{category.icon}</span>
            <div>
              <h3 className="font-semibold text-gray-900">{issue.title}</h3>
              <div className="flex items-center space-x-2 mt-1">
                <span className={`px-2 py-1 rounded-full text-xs ${category.color}`}>
                  {category.label}
                </span>
                <div className={`flex items-center space-x-1 ${STATUS_CONFIG[issue.status].color}`}>
                  <StatusIcon className="h-4 w-4" />
                  <span className="text-sm font-medium">{STATUS_CONFIG[issue.status].label}</span>
                </div>
              </div>
            </div>
          </div>
          <div className="text-right text-sm text-gray-500">
            <div>{issue.distance_km} km away</div>
            <div>{new Date(issue.created_at).toLocaleDateString()}</div>
          </div>
        </div>
        
        <p className="text-gray-600 mb-4">{issue.description}</p>
        
        {issue.photos && issue.photos.length > 0 && (
          <div className="flex space-x-2 mb-4">
            {issue.photos.map((photo, index) => (
              <div key={index} className="w-16 h-16 bg-gray-200 rounded-lg flex items-center justify-center">
                <Camera className="h-6 w-6 text-gray-400" />
              </div>
            ))}
          </div>
        )}
        
        <div className="flex items-center justify-between">
          <button
            onClick={() => setCurrentView('detail')}
            className="text-blue-600 hover:text-blue-700 text-sm font-medium"
          >
            View Details
          </button>
          <div className="flex items-center space-x-2">
            <button className="text-gray-400 hover:text-red-600 transition-colors">
              <Flag className="h-4 w-4" />
            </button>
            {issue.flag_count > 0 && (
              <span className="text-xs text-red-600">{issue.flag_count} flags</span>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderListView = () => (
    <div className="flex-1 bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        <div className="grid gap-6">
          {filteredIssues.length === 0 ? (
            <div className="text-center py-12">
              <Search className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No issues found</h3>
              <p className="text-gray-600">Try adjusting your filters or report a new issue.</p>
            </div>
          ) : (
            filteredIssues.map(renderIssueCard)
          )}
        </div>
      </div>
    </div>
  );

  const ReportIssueForm = () => {
    const [formData, setFormData] = useState({
      title: '',
      description: '',
      category: '',
      isAnonymous: false,
      photos: []
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const fileInputRef = useRef(null);

    const handleSubmit = async (e) => {
      e.preventDefault();
      setIsSubmitting(true);
      
      try {
        const formDataObj = new FormData();
        formDataObj.append('title', formData.title);
        formDataObj.append('description', formData.description);
        formDataObj.append('category', formData.category);
        formDataObj.append('latitude', userLocation.lat.toString());
        formDataObj.append('longitude', userLocation.lng.toString());
        formDataObj.append('is_anonymous', formData.isAnonymous.toString());
        
        formData.photos.forEach((photo, index) => {
          formDataObj.append(`photos`, photo);
        });

        const response = await issuesApi.create(formDataObj);
        const newIssue = response.data;
        
        setIssues([newIssue, ...issues]);
        setCurrentView('list');
      } catch (error) {
        console.error('Error creating issue:', error);
        alert('Failed to create issue. Please try again.');
      } finally {
        setIsSubmitting(false);
      }
        
        // Reset form
        setFormData({
          title: '',
          description: '',
          category: '',
          isAnonymous: false,
          photos: []
        });
      }, 1500);
    };

    const handlePhotoUpload = (e) => {
      const files = Array.from(e.target.files);
      if (files.length + formData.photos.length > 3) {
        alert('Maximum 3 photos allowed');
        return;
      }
      
      // In a real app, you'd upload to server here
      const newPhotos = files.map(file => URL.createObjectURL(file));
      setFormData({
        ...formData,
        photos: [...formData.photos, ...newPhotos]
      });
    };

    return (
      <div className="flex-1 bg-gray-50 p-6">
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-lg shadow-sm p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Report an Issue</h2>
            
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Issue Title *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Brief description of the issue"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Category *
                </label>
                <select
                  required
                  value={formData.category}
                  onChange={(e) => setFormData({...formData, category: e.target.value})}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select a category</option>
                  {Object.entries(CATEGORIES).map(([key, category]) => (
                    <option key={key} value={key}>{category.icon} {category.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description *
                </label>
                <textarea
                  required
                  rows={4}
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Provide more details about the issue..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Photos (up to 3)
                </label>
                <div className="flex items-center space-x-4">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center space-x-2 px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
                  >
                    <Upload className="h-4 w-4" />
                    <span>Add Photos</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                  <span className="text-sm text-gray-500">
                    {formData.photos.length}/3 photos
                  </span>
                </div>
                
                {formData.photos.length > 0 && (
                  <div className="flex space-x-2 mt-3">
                    {formData.photos.map((photo, index) => (
                      <div key={index} className="relative">
                        <div className="w-16 h-16 bg-gray-200 rounded-lg flex items-center justify-center">
                          <Camera className="h-6 w-6 text-gray-400" />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const newPhotos = formData.photos.filter((_, i) => i !== index);
                            setFormData({...formData, photos: newPhotos});
                          }}
                          className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs hover:bg-red-600"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="anonymous"
                  checked={formData.isAnonymous}
                  onChange={(e) => setFormData({...formData, isAnonymous: e.target.checked})}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label htmlFor="anonymous" className="ml-2 text-sm text-gray-700">
                  Report anonymously
                </label>
              </div>

              <div className="flex justify-end space-x-4">
                <button
                  type="button"
                  onClick={() => setCurrentView('list')}
                  className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
                >
                  {isSubmitting ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      <span>Submit Report</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    );
  };

  const AdminDashboard = () => {
    const [adminView, setAdminView] = useState('dashboard');
    const [flaggedIssues, setFlaggedIssues] = useState(
      issues.filter(issue => issue.flag_count > 0)
    );

    const stats = {
      totalIssues: issues.length,
      reportedIssues: issues.filter(i => i.status === 'reported').length,
      inProgressIssues: issues.filter(i => i.status === 'in_progress').length,
      resolvedIssues: issues.filter(i => i.status === 'resolved').length,
      flaggedIssues: flaggedIssues.length
    };

    const categoryStats = Object.keys(CATEGORIES).map(category => ({
      category,
      count: issues.filter(i => i.category === category).length,
      label: CATEGORIES[category].label
    }));

    if (adminView === 'flagged') {
      return (
        <div className="flex-1 bg-gray-50 p-6">
          <div className="max-w-6xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Flagged Issues</h2>
              <button
                onClick={() => setAdminView('dashboard')}
                className="text-blue-600 hover:text-blue-700"
              >
                Back to Dashboard
              </button>
            </div>
            
            <div className="grid gap-6">
              {flaggedIssues.map(issue => (
                <div key={issue.id} className="bg-white rounded-lg shadow-sm border p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <span className="text-2xl">{CATEGORIES[issue.category].icon}</span>
                      <div>
                        <h3 className="font-semibold text-gray-900">{issue.title}</h3>
                        <div className="flex items-center space-x-2 mt-1">
                          <span className={`px-2 py-1 rounded-full text-xs ${CATEGORIES[issue.category].color}`}>
                            {CATEGORIES[issue.category].label}
                          </span>
                          <span className="px-2 py-1 rounded-full text-xs bg-red-100 text-red-800">
                            {issue.flag_count} flags
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      <button className="px-3 py-1 bg-red-600 text-white rounded text-sm hover:bg-red-700">
                        <EyeOff className="h-4 w-4 inline mr-1" />
                        Hide
                      </button>
                      <button className="px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700">
                        <Eye className="h-4 w-4 inline mr-1" />
                        Approve
                      </button>
                    </div>
                  </div>
                  <p className="text-gray-600">{issue.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="flex-1 bg-gray-50 p-6">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Admin Dashboard</h2>
            <div className="flex space-x-4">
              <button
                onClick={() => setAdminView('flagged')}
                className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 flex items-center space-x-2"
              >
                <Flag className="h-4 w-4" />
                <span>Flagged Issues ({flaggedIssues.length})</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className="flex items-center">
                <BarChart3 className="h-8 w-8 text-blue-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total Issues</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.totalIssues}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className="flex items-center">
                <AlertTriangle className="h-8 w-8 text-red-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Reported</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.reportedIssues}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className="flex items-center">
                <Clock className="h-8 w-8 text-yellow-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">In Progress</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.inProgressIssues}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className="flex items-center">
                <CheckCircle className="h-8 w-8 text-green-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Resolved</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.resolvedIssues}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Issues by Category</h3>
              <div className="space-y-3">
                {categoryStats.map(stat => (
                  <div key={stat.category} className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span>{CATEGORIES[stat.category].icon}</span>
                      <span className="text-sm text-gray-700">{stat.label}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-20 bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-blue-600 h-2 rounded-full" 
                          style={{ width: `${(stat.count / stats.totalIssues) * 100}%` }}
                        ></div>
                      </div>
                      <span className="text-sm font-medium text-gray-900 w-8">{stat.count}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h3>
              <div className="space-y-4">
                {issues.slice(0, 5).map(issue => (
                  <div key={issue.id} className="flex items-center space-x-3 pb-3 border-b border-gray-100 last:border-b-0">
                    <span className="text-lg">{CATEGORIES[issue.category].icon}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{issue.title}</p>
                      <p className="text-xs text-gray-500">
                        {new Date(issue.created_at).toLocaleDateString()} • {issue.distance_km} km away
                      </p>
                    </div>
                    <div className={`px-2 py-1 rounded-full text-xs ${STATUS_CONFIG[issue.status].color.replace('text-', 'bg-').replace('-600', '-100')} ${STATUS_CONFIG[issue.status].color}`}>
                      {STATUS_CONFIG[issue.status].label}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {renderNavigation()}
      {currentView !== 'admin' && renderFilters()}
      
      {currentView === 'map' && renderMapView()}
      {currentView === 'list' && renderListView()}
      {currentView === 'report' && <ReportIssueForm />}
      {currentView === 'admin' && isAdmin && <AdminDashboard />}
      
      {/* Demo Toggle - Remove in production */}
      <button
        onClick={() => setIsAdmin(!isAdmin)}
        className="fixed bottom-4 right-4 bg-purple-600 text-white p-3 rounded-full shadow-lg hover:bg-purple-700"
        title="Toggle Admin Mode (Demo)"
      >
        <Shield className="h-5 w-5" />
      </button>
    </div>
  );
};

export default CivicTrack;