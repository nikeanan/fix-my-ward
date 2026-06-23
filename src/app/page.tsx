'use client';

import { useState, useEffect } from 'react';
import DynamicMap from '@/components/DynamicMap';
import { 
  AlertTriangle, 
  MapPin, 
  Plus, 
  ListFilter, 
  CheckCircle2, 
  Hourglass, 
  FileCheck,
  ChevronDown
} from 'lucide-react';
import confetti from 'canvas-confetti';
import Analytics from '@/components/Analytics';
import RtiTracker from '@/components/RtiTracker';

interface Report {
  id: number;
  title: string;
  description: string;
  category: string;
  status: 'reported' | 'in-progress' | 'resolved';
  latitude: number;
  longitude: number;
  photo?: string;
  applicant_name: string;
  applicant_phone: string;
  created_at: string;
}

export default function Home() {
  const [reports, setReports] = useState<Report[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [loading, setLoading] = useState(true);

  // Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('roads');
  const [selectedLocation, setSelectedLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [photoBase64, setPhotoBase64] = useState<string>('');
  const [applicantName, setApplicantName] = useState('');
  const [applicantPhone, setApplicantPhone] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const fetchReports = async () => {
    try {
      const res = await fetch('/api/reports');
      const data = await res.json();
      if (Array.isArray(data)) {
        setReports(data);
      }
    } catch (err) {
      console.error('Error fetching reports:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoBase64(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleLocationSelect = (lat: number, lng: number) => {
    setSelectedLocation({ lat, lng });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!title || !description || !category || !selectedLocation || !applicantName || !applicantPhone) {
      setFormError('Please fill out all fields and pick a location on the map.');
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          category,
          latitude: selectedLocation.lat,
          longitude: selectedLocation.lng,
          photo: photoBase64,
          applicant_name: applicantName,
          applicant_phone: applicantPhone,
        }),
      });

      if (res.ok) {
        // Clear form
        setTitle('');
        setDescription('');
        setSelectedLocation(null);
        setPhotoBase64('');
        setApplicantName('');
        setApplicantPhone('');

        // Trigger confetti for visual excellence
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 }
        });

        fetchReports();
      } else {
        const errorData = await res.json();
        setFormError(errorData.error || 'Failed to submit report');
      }
    } catch (err: any) {
      setFormError(err.message || 'An error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStatusChange = async (id: number, newStatus: string) => {
    try {
      const res = await fetch(`/api/reports/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });

      if (res.ok) {
        fetchReports();
      }
    } catch (err) {
      console.error('Error updating status:', err);
    }
  };

  const filteredReports = reports.filter((r) => {
    if (filterStatus === 'all') return true;
    return r.status === filterStatus;
  });

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'resolved': return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30';
      case 'in-progress': return 'bg-amber-500/10 text-amber-400 border border-amber-500/30';
      default: return 'bg-rose-500/10 text-rose-400 border border-rose-500/30';
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Hero Welcome */}
      <div className="text-center sm:text-left space-y-2">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white flex items-center justify-center sm:justify-start gap-2">
          <span>Active Citizen Dashboard</span>
          <AlertTriangle className="h-7 w-7 text-violet-400 animate-pulse" />
        </h1>
        <p className="text-gray-400 text-sm sm:text-base max-w-2xl">
          Report civic issues instantly, track resolutions, and ensure direct accountability in your neighbourhood.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Side - Report Civic Issue Form */}
        <section className="lg:col-span-5 glass p-6 rounded-2xl flex flex-col justify-between space-y-6">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2 mb-4">
              <Plus className="h-5 w-5 text-violet-400" />
              File a Civic Report
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                  Issue Title
                </label>
                <input
                  type="text"
                  placeholder="e.g. Open pothole near Central Park"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-violet-500 transition-colors text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                  Category
                </label>
                <div className="relative">
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-violet-500 transition-colors text-sm appearance-none cursor-pointer"
                  >
                    <option value="roads" className="bg-gray-900 text-white">Roads / Potholes</option>
                    <option value="garbage" className="bg-gray-900 text-white">Ghost Waste Management</option>
                    <option value="water" className="bg-gray-900 text-white">Water Supply Contamination</option>
                    <option value="electricity" className="bg-gray-900 text-white">Electricity / Streetlights</option>
                    <option value="construction" className="bg-gray-900 text-white">Illegal Construction / Encroachment</option>
                    <option value="other" className="bg-gray-900 text-white">Other</option>
                  </select>
                  <ChevronDown className="absolute right-4 top-3 h-4 w-4 text-gray-400 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                  Description
                </label>
                <textarea
                  placeholder="Provide precise details to help local authorities resolve it faster..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-violet-500 transition-colors text-sm h-24 resize-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                  Pin Location on Map
                </label>
                <div className="h-[200px] w-full relative rounded-xl overflow-hidden border border-white/10">
                  <DynamicMap
                    reports={reports}
                    onLocationSelect={handleLocationSelect}
                    selectedLocation={selectedLocation}
                  />
                </div>
                {selectedLocation ? (
                  <p className="text-[11px] text-violet-400 mt-1.5 flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    Pinned: {selectedLocation.lat.toFixed(5)}, {selectedLocation.lng.toFixed(5)}
                  </p>
                ) : (
                  <p className="text-[11px] text-amber-400 mt-1.5">
                    Click/tap on the mini-map above to pin the exact issue location.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                  Upload Photo Evidence
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-violet-600/20 file:text-violet-400 hover:file:bg-violet-600/30 cursor-pointer"
                />
                {photoBase64 && (
                  <div className="mt-2 relative w-16 h-16 rounded-lg overflow-hidden border border-white/20">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photoBase64} alt="Preview" className="object-cover w-full h-full" />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                    Your Name
                  </label>
                  <input
                    type="text"
                    placeholder="Name"
                    value={applicantName}
                    onChange={(e) => setApplicantName(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-violet-500 transition-colors text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    placeholder="Phone"
                    value={applicantPhone}
                    onChange={(e) => setApplicantPhone(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-violet-500 transition-colors text-sm"
                    required
                  />
                </div>
              </div>

              {formError && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-400 text-xs font-semibold">
                  {formError}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-white font-bold rounded-xl transition-all shadow-lg shadow-violet-500/20 active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer text-sm"
              >
                {isSubmitting ? 'Filing Report...' : 'Submit Civic Report'}
              </button>
            </form>
          </div>
        </section>

        {/* Right Side - Interactive Map & Reports List */}
        <section className="lg:col-span-7 space-y-6">
          {/* Main Map View */}
          <div className="glass p-4 rounded-2xl">
            <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
              <MapPin className="h-4 w-4 text-violet-400" />
              Interactive Ward Activity Map
            </h3>
            <div className="h-[300px] rounded-xl overflow-hidden relative">
              <DynamicMap reports={filteredReports} interactive={false} />
            </div>
          </div>

          {/* List Section with Sort / Filters */}
          <div className="glass p-6 rounded-2xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <ListFilter className="h-5 w-5 text-violet-400" />
                Active Civic Reports
              </h3>

              <div className="flex items-center gap-2 bg-white/5 p-1 rounded-xl border border-white/10">
                {['all', 'reported', 'in-progress', 'resolved'].map((status) => (
                  <button
                    key={status}
                    onClick={() => setFilterStatus(status)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all uppercase cursor-pointer ${
                      filterStatus === status
                        ? 'bg-violet-600 text-white shadow'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1, 2].map((i) => (
                  <div key={i} className="h-20 bg-white/5 animate-pulse rounded-xl" />
                ))}
              </div>
            ) : filteredReports.length === 0 ? (
              <div className="text-center py-12 text-gray-500 text-sm">
                No reports found matching this status.
              </div>
            ) : (
              <div className="space-y-4 max-h-[450px] overflow-y-auto pr-1">
                {filteredReports.map((report) => (
                  <div
                    key={report.id}
                    className="glass-interactive glass p-4 rounded-xl flex flex-col sm:flex-row gap-4 justify-between"
                  >
                    <div className="flex gap-4">
                      {report.photo && (
                        <div className="w-16 h-16 rounded-xl overflow-hidden border border-white/10 flex-shrink-0">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={report.photo}
                            alt={report.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                      <div className="space-y-1">
                        <h4 className="font-bold text-white text-sm sm:text-base">{report.title}</h4>
                        <p className="text-xs text-gray-400 line-clamp-2">{report.description}</p>
                        <div className="flex flex-wrap items-center gap-2 mt-2">
                          <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-white/5 border border-white/10 text-gray-300">
                            {report.category}
                          </span>
                          <span className={`text-[10px] uppercase font-extrabold px-2 py-0.5 rounded ${getStatusBadgeClass(report.status)}`}>
                            {report.status}
                          </span>
                          <span className="text-[10px] text-gray-500">
                            {new Date(report.created_at).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex sm:flex-col justify-end gap-2 items-center sm:items-end mt-2 sm:mt-0 pt-2 sm:pt-0 border-t border-white/5 sm:border-t-0">
                      <span className="text-[10px] text-gray-400 uppercase tracking-widest font-semibold hidden sm:inline">
                        Admin Action
                      </span>
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => handleStatusChange(report.id, 'reported')}
                          title="Set status: Reported"
                          className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
                            report.status === 'reported'
                              ? 'bg-rose-500/20 border-rose-500 text-rose-400 shadow'
                              : 'bg-white/5 border-white/10 text-gray-400 hover:text-white'
                          }`}
                        >
                          <AlertTriangle className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleStatusChange(report.id, 'in-progress')}
                          title="Set status: In Progress"
                          className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
                            report.status === 'in-progress'
                              ? 'bg-amber-500/20 border-amber-500 text-amber-400 shadow'
                              : 'bg-white/5 border-white/10 text-gray-400 hover:text-white'
                          }`}
                        >
                          <Hourglass className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleStatusChange(report.id, 'resolved')}
                          title="Set status: Resolved"
                          className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
                            report.status === 'resolved'
                              ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400 shadow'
                              : 'bg-white/5 border-white/10 text-gray-400 hover:text-white'
                          }`}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Active RTI Filings & Timeline Tracker */}
      <section className="pt-4">
        <RtiTracker />
      </section>
      
      {/* Audit & Analytics Section */}
      <section className="pt-4">
        <Analytics />
      </section>
    </div>
  );
}
