'use client';

import { useState, useEffect, Suspense } from 'react';
import { jsPDF } from 'jspdf';
import { 
  FileText, 
  Download, 
  RefreshCw, 
  User, 
  Phone, 
  Mail, 
  MapPin, 
  Building,
  CheckCircle,
  ChevronDown
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useSearchParams } from 'next/navigation';

function RTIGeneratorContent() {
  const searchParams = useSearchParams();
  const issueId = searchParams.get('issueId');
  const [department, setDepartment] = useState('Municipal Corporation (Ward Officer)');
  const [queries, setQueries] = useState(
    '1. What is the total budget allocated for road repairs in Ward 150 for the financial year 2025-2026?\n2. Please provide a copy of the work order, tender details, and contractor name for the road repair done on 12th Cross Road in March 2026.\n3. What is the standard turnaround time (SLA) for resolving garbage accumulation complaints filed on the public grievance portal?'
  );
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [downloaded, setDownloaded] = useState(false);
  const [activeLogId, setActiveLogId] = useState<number | null>(null);
  const [officiallyFiled, setOfficiallyFiled] = useState(false);

  // Advanced Anti-Corruption Selectors
  const [city, setCity] = useState('bengaluru');
  const [category, setCategory] = useState('roads');
  const [forceEdit, setForceEdit] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [loadedReport, setLoadedReport] = useState<any>(null);
  const [customCity, setCustomCity] = useState('');

  const handleGenerateWithAI = async () => {
    setIsGenerating(true);
    try {
      const payload: any = { department, category };
      if (city === 'other' && customCity) {
        payload.customCity = customCity;
      }
      if (loadedReport) {
        payload.title = loadedReport.title;
        payload.description = loadedReport.description;
        payload.latitude = loadedReport.latitude;
        payload.longitude = loadedReport.longitude;
      }
      const res = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.result) {
        setQueries(data.result);
        if (data.department) {
          setDepartment(data.department);
        }
      } else {
        alert(data.error || 'Failed to generate queries');
      }
    } catch (e: any) {
      alert('Error: ' + e.message);
    } finally {
      setIsGenerating(false);
    }
  };

  // Prompt Templates map based on selected Category
  const queryTemplates: Record<string, string> = {
    roads: `1. What is the total budget allocated for road repairs in Ward 150 for the financial year 2025-2026?\n2. Please provide a copy of the work order, tender details, and contractor name for the road repair done on 12th Cross Road in March 2026.\n3. What is the standard turnaround time (SLA) for resolving road/pothole complaints?`,
    garbage: `1. Please provide the daily attendance log files of the sanitation workers assigned to our locality for the last 30 days.\n2. Provide the itemized billing invoices submitted by the private waste clearance contractor for this ward for the preceding quarter.\n3. Detail the total garbage weight collected and recorded from this sector during the last month.`,
    water: `1. Please provide a copy of the latest biochemical water testing report from the municipal reservoir serving our specific PIN code.\n2. Detail the schedule, frequency, and test logs of chemical purification agents added to this reservoir over the last 90 days.\n3. How many water contamination complaints were received by this office in the last 6 months, and what actions were taken?`,
    electricity: `1. What is the total budget allocated for streetlights maintenance and bulb replacements in our ward for this fiscal year?\n2. Provide the copy of the contract signed with the maintenance agency and the SLA details for fixing broken streetlights.\n3. How many streetlights in this ward are currently registered as non-functional?`,
    construction: `1. Please provide a copy of the approved floor plan and building permit sanctioned for the ongoing construction at 12th Cross Road.\n2. What is the name and designation of the junior engineer or inspection officer who signed off on the construction permit?\n3. Please state whether this construction complies with standard local zoning regulations and setback rules.`,
    other: `1. Please state the standard timeline and guidelines for citizen grievance resolution in this department.\n2. Provide detail of the total public grievances resolved by this specific ward administrative office in the past 90 days.`
  };

  useEffect(() => {
    // Query local routing database dynamically
    if (city === 'other') {
      if (!forceEdit) {
        setDepartment('Office of the Local Municipal Corporation / Public Information Officer');
      }
      return;
    }

    fetch(`/api/pio?city=${city}&category=${category}`)
      .then(res => res.json())
      .then(data => {
        if (data.department) {
          setDepartment(data.department);
        }
      })
      .catch(err => console.error('Error fetching PIO department:', err));
  }, [city, category, forceEdit]);

  useEffect(() => {
    if (!issueId) return;

    setIsGenerating(true);
    fetch(`/api/reports/${issueId}`)
      .then((res) => {
        if (!res.ok) throw new Error('Report not found');
        return res.json();
      })
      .then(async (report) => {
        setLoadedReport(report);
        setCategory(report.category);
        setName(report.applicant_name);
        setPhone(report.applicant_phone);

        // 1. Reverse Geocode Coordinates
        let geocodedAddress = `Coordinates: Lat ${report.latitude.toFixed(5)}, Lng ${report.longitude.toFixed(5)}`;
        let resolvedCity = '';
        try {
          const geoRes = await fetch(`/api/geocode?lat=${report.latitude}&lng=${report.longitude}`);
          if (geoRes.ok) {
            const geoData = await geoRes.json();
            if (geoData.address) {
              geocodedAddress = geoData.address;
              // Extract city name if possible (usually 3rd or 4th part from end)
              const parts = geoData.address.split(',');
              if (parts.length >= 3) {
                resolvedCity = parts[parts.length - 3].trim();
                setCustomCity(resolvedCity);
                setCity('other'); // Escalate as a custom city geocoded outside Bengaluru/Delhi/Mumbai
              }
            }
          }
        } catch (geoErr) {
          console.error('Error in reverse geocoding:', geoErr);
        }
        setAddress(geocodedAddress);

        // 2. Fetch PIO department first so we have the correct target department for AI Agent
        let targetDept = department;
        const currentCityValue = resolvedCity ? 'other' : city;
        try {
          const pioRes = await fetch(`/api/pio?city=${currentCityValue}&category=${report.category}`);
          if (pioRes.ok) {
            const pioData = await pioRes.json();
            if (pioData.department) {
              targetDept = pioData.department;
              setDepartment(targetDept);
            }
          }
        } catch (pioErr) {
          console.error('Error fetching PIO department:', pioErr);
        }

        // 3. Trigger AI Agent to generate customized queries instantly!
        try {
          const agentRes = await fetch('/api/agent', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              department: targetDept,
              category: report.category,
              title: report.title,
              description: report.description,
              latitude: report.latitude,
              longitude: report.longitude,
              customCity: resolvedCity
            }),
          });

          const agentData = await agentRes.json();
          if (agentRes.ok && agentData.result) {
            setQueries(agentData.result);
            if (agentData.department) {
              setDepartment(agentData.department);
            }
          } else {
            console.warn('AI Agent generation failed or was rate-limited:', agentData.error || 'Unknown error');
            if (agentData.error) {
              alert(agentData.error);
            }
            // Fallback to static template
            const locationStr = `Lat: ${report.latitude.toFixed(5)}, Lng: ${report.longitude.toFixed(5)}`;
            const contextQueries = `1. Detail all municipal works, tenders, and budgets allocated to address the reported issue: "${report.title}" (Description: ${report.description}) located at coordinates (${locationStr}).\n2. Provide certified copies of inspection logs and daily attendance records of supervisors responsible for this location over the preceding 30 days.`;
            setQueries(contextQueries);
          }
        } catch (agentErr: any) {
          console.error('Error escalating report to RTI via AI:', agentErr);
          // Fallback to static template
          const locationStr = `Lat: ${report.latitude.toFixed(5)}, Lng: ${report.longitude.toFixed(5)}`;
          const contextQueries = `1. Detail all municipal works, tenders, and budgets allocated to address the reported issue: "${report.title}" (Description: ${report.description}) located at coordinates (${locationStr}).\n2. Provide certified copies of inspection logs and daily attendance records of supervisors responsible for this location over the preceding 30 days.`;
          setQueries(contextQueries);
        } finally {
          setIsGenerating(false);
        }
      })
      .catch((err) => {
        console.error('Error escalating report:', err);
        setIsGenerating(false);
      });
  }, [issueId, city]);

  const getTemplateContent = () => {
    const today = new Date().toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });

    // Extract the city dynamically from the applicant's address
    let placeOfApplication = 'Bengaluru';
    if (address && address.trim()) {
      const parts = address.split(/,|\n/);
      const lastPart = parts[parts.length - 1].trim();
      if (lastPart) {
        placeOfApplication = lastPart;
      }
    }

    return `Format of Application for obtaining information under the Right to Information Act, 2005

To,
The Public Information Officer (PIO),
${department || '[Department Name]'}
Office of the Ward Administration

Date: ${today}

1. Full Name of the Applicant: ${name || '[Applicant Name]'}
2. Contact Details:
   - Phone: ${phone || '[Phone Number]'}
   - Email: ${email || '[Email Address]'}
3. Permanent Address:
   ${address || '[Applicant Full Address]'}

4. Particulars of Information Required:
   Subject: Request for Information under Section 6(1) of the RTI Act, 2005.

   Description of Information:
${queries || '[Enter queries here...]'}

5. Whether the applicant is a citizen of India: Yes (Proof enclosed if required)
6. Payment Details: Application fee of Rs. 10/- is enclosed herewith via Postal Order / Online Payment Receipt.

Place: ${placeOfApplication}
Signature of the Applicant: _____________________`;
  };

  const handleDownloadPDF = () => {
    if (!name || !address || !phone) {
      alert('Please fill out Applicant Details (Name, Phone, and Address) to generate the official letter.');
      return;
    }

    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    // Formatting options
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(10);

    const margin = 20;
    const pageWidth = doc.internal.pageSize.getWidth();
    const maxLineWidth = pageWidth - margin * 2;

    const content = getTemplateContent();
    const textLines = doc.splitTextToSize(content, maxLineWidth);

    // Header styling
    doc.setFillColor(139, 92, 246); // violet primary
    doc.rect(0, 0, pageWidth, 25, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('RIGHT TO INFORMATION (RTI) ACT 2005 APPLICATION', margin, 15);

    doc.setTextColor(0, 0, 0);
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(10);

    let yPosition = 35;
    textLines.forEach((line: string) => {
      if (yPosition > 280) {
        doc.addPage();
        yPosition = 20;
      }
      // Bold section headers in PDF
      if (
        line.startsWith('To,') ||
        line.startsWith('Format of') ||
        line.startsWith('1.') ||
        line.startsWith('2.') ||
        line.startsWith('3.') ||
        line.startsWith('4.') ||
        line.startsWith('5.') ||
        line.startsWith('6.')
      ) {
        doc.setFont('Helvetica', 'bold');
      } else {
        doc.setFont('Helvetica', 'normal');
      }
      doc.text(line, margin, yPosition);
      yPosition += 6.5;
    });

    doc.save(`RTI_Request_${name.replace(/\s+/g, '_') || 'Applicant'}.pdf`);

    setDownloaded(true);
    setOfficiallyFiled(false);

    // Track RTI Generation Event in SQLite
    fetch('/api/rti', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        department,
        applicant_name: name,
        queries,
      })
    })
      .then(res => res.json())
      .then(data => {
        if (data.id) {
          setActiveLogId(data.id);
        }
      })
      .catch(err => console.error('Error logging RTI generation:', err));

    confetti({
      particleCount: 50,
      angle: 60,
      spread: 55,
      origin: { x: 0 }
    });
    confetti({
      particleCount: 50,
      angle: 120,
      spread: 55,
      origin: { x: 1 }
    });
  };

  const handleMarkAsFiled = async () => {
    if (!activeLogId) return;

    try {
      const res = await fetch(`/api/rti/${activeLogId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filed: true }),
      });

      if (res.ok) {
        setOfficiallyFiled(true);
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 }
        });
      }
    } catch (e) {
      console.error('Error marking RTI as filed:', e);
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Page Header */}
      <div className="text-center sm:text-left space-y-2">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white flex items-center justify-center sm:justify-start gap-2">
          <span>RTI Letter Generator</span>
          <FileText className="h-7 w-7 text-violet-400" />
        </h1>
        <p className="text-gray-400 text-sm sm:text-base max-w-2xl">
          Instantly generate and download legally-compliant Right to Information applications.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Form Input */}
        <section className="lg:col-span-5 glass p-6 rounded-2xl space-y-6">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Building className="h-5 w-5 text-violet-400" />
            Letter Details
          </h2>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                  Select City
                </label>
                <div className="relative">
                  <select
                    value={city}
                    onChange={(e) => {
                      const newCity = e.target.value;
                      setCity(newCity);
                      if (newCity !== 'other') setForceEdit(false);
                      setLoadedReport(null);
                    }}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-violet-500 transition-colors text-sm appearance-none cursor-pointer"
                  >
                    <option value="bengaluru" className="bg-gray-900 text-white">Bengaluru</option>
                    <option value="delhi" className="bg-gray-900 text-white">Delhi</option>
                    <option value="mumbai" className="bg-gray-900 text-white">Mumbai</option>
                    <option value="other" className="bg-gray-900 text-white">Other</option>
                  </select>
                  <ChevronDown className="absolute right-4 top-3.5 h-4 w-4 text-gray-400 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                  Anti-Corruption Category
                </label>
                <div className="relative">
                  <select
                    value={category}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCategory(val);
                      if (queryTemplates[val]) {
                        setQueries(queryTemplates[val]);
                      }
                      setLoadedReport(null);
                    }}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-violet-500 transition-colors text-sm appearance-none cursor-pointer"
                  >
                    <option value="roads" className="bg-gray-900 text-white">Roads / Potholes</option>
                    <option value="garbage" className="bg-gray-900 text-white">Ghost Waste Management</option>
                    <option value="water" className="bg-gray-900 text-white">Water Supply / Contamination</option>
                    <option value="electricity" className="bg-gray-900 text-white">Electricity / Streetlights</option>
                    <option value="construction" className="bg-gray-900 text-white">Illegal Construction / Encroachment</option>
                    <option value="other" className="bg-gray-900 text-white">Other</option>
                  </select>
                  <ChevronDown className="absolute right-4 top-3.5 h-4 w-4 text-gray-400 pointer-events-none" />
                </div>
              </div>
            </div>

            {city === 'other' && (
              <div className="animate-fadeIn">
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                  Custom City Name
                </label>
                <input
                  type="text"
                  value={customCity}
                  onChange={(e) => setCustomCity(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-violet-500 transition-colors text-sm"
                  placeholder="e.g. Pune, Hyderabad, Kolkata"
                  required
                />
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Target Public Authority / Department Name
                </label>
                {city !== 'other' && (
                  <button
                    type="button"
                    onClick={() => setForceEdit(!forceEdit)}
                    className="text-[10px] uppercase font-bold text-violet-400 hover:text-violet-300 transition-colors cursor-pointer"
                  >
                    {forceEdit ? 'Lock Target' : 'Override Target'}
                  </button>
                )}
              </div>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                disabled={city !== 'other' && !forceEdit}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-violet-500 transition-colors text-sm disabled:opacity-60 disabled:cursor-not-allowed"
                placeholder="e.g. Bruhat Bengaluru Mahanagara Palike"
                required
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Specific Queries (Information Required)
                </label>
                <button
                  type="button"
                  onClick={handleGenerateWithAI}
                  disabled={isGenerating}
                  className="text-[10px] uppercase font-bold text-violet-400 hover:text-violet-300 disabled:opacity-50 transition-colors cursor-pointer flex items-center gap-1"
                >
                  {isGenerating ? 'Generating...' : '✨ Generate with AI'}
                </button>
              </div>
              <textarea
                value={queries}
                onChange={(e) => setQueries(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-violet-500 transition-colors text-sm h-36 resize-none"
                placeholder="List questions clearly, starting with numbers..."
                required
              />
            </div>

            <div className="border-t border-white/10 pt-4 space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <User className="h-4 w-4 text-violet-400" />
                Applicant Information
              </h3>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-violet-500 transition-colors text-sm"
                  placeholder="e.g. Rajesh Kumar"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                    Phone
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-violet-500 transition-colors text-sm"
                    placeholder="e.g. 9876543210"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                    Email (Optional)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-violet-500 transition-colors text-sm"
                    placeholder="e.g. rajesh@example.com"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                  Full Postal Address
                </label>
                <textarea
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-violet-500 transition-colors text-sm h-20 resize-none"
                  placeholder="Street, City, PIN Code"
                  required
                />
              </div>
            </div>

            <button
              onClick={handleDownloadPDF}
              className="w-full py-3 bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-white font-bold rounded-xl transition-all shadow-lg shadow-violet-500/20 active:scale-95 flex items-center justify-center gap-2 cursor-pointer text-sm"
            >
              <Download className="h-4 w-4" />
              Download Official RTI PDF
            </button>

            {downloaded && (
              <div className="space-y-3">
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-400 text-xs font-semibold flex items-center gap-2">
                  <CheckCircle className="h-4 w-4" />
                  RTI application successfully generated and downloaded!
                </div>
                
                {!officiallyFiled ? (
                  <div className="p-4 bg-violet-600/10 border border-violet-500/30 rounded-xl space-y-2.5">
                    <p className="text-xs text-violet-300">
                      <strong>Take action:</strong> Have you mailed, emailed, or uploaded this letter to the government department portal?
                    </p>
                    <button
                      onClick={handleMarkAsFiled}
                      className="w-full py-2 bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold rounded-lg transition-all active:scale-95 cursor-pointer"
                    >
                      I have officially filed this RTI
                    </button>
                  </div>
                ) : (
                  <div className="p-4 bg-emerald-600/10 border border-emerald-500/30 rounded-xl text-emerald-400 text-xs font-bold text-center">
                    ✓ Logged as officially filed with the department.
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Live Preview Pane */}
        <section className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-gray-400 uppercase tracking-widest">
              Live Document Preview
            </h2>
            <div className="flex items-center gap-1.5 text-xs text-violet-400">
              <RefreshCw className="h-3.5 w-3.5 animate-spin-slow" />
              Updates in real-time
            </div>
          </div>

          <div className="glass p-6 rounded-2xl font-mono text-xs text-gray-300 overflow-x-auto whitespace-pre-wrap border border-white/10 max-h-[600px] shadow-2xl leading-relaxed">
            {getTemplateContent()}
          </div>
        </section>
      </div>
    </div>
  );
}

export default function RTIGenerator() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center space-y-4">
          <RefreshCw className="h-10 w-10 text-violet-500 animate-spin mx-auto" />
          <p className="text-gray-400 text-sm">Loading RTI Generator...</p>
        </div>
      </div>
    }>
      <RTIGeneratorContent />
    </Suspense>
  );
}
