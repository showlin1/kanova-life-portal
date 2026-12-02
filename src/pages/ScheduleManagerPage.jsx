import React, { useState, useEffect, useMemo } from 'react';
import wixClient from '../wixClient';

function formatDisplayDate(dateKey) {
  if (!dateKey || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return dateKey;
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

export default function ScheduleManagerPage() {
  const [session, setSession] = useState(() => wixClient.getMemberSession());
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginInfo, setLoginInfo] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);

  const [activeTab, setActiveTab] = useState('schedules'); // 'schedules' | 'emails'
  const [courses, setCourses] = useState([]);
  const [locations, setLocations] = useState([]);
  const [scheduledDates, setScheduledDates] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);

  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [courseSchedules, setCourseSchedules] = useState([]);

  // Add schedule form
  const [city, setCity] = useState('');
  const [venue, setVenue] = useState('');
  const [dateKey, setDateKey] = useState('');
  const [sessionTime, setSessionTime] = useState('9:00 AM – 5:00 PM (Full Day)');
  const [maxParticipants, setMaxParticipants] = useState('18');
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [scheduleMsg, setScheduleMsg] = useState(null);

  // Email template editor state
  const [emailDrafts, setEmailDrafts] = useState({});
  const [savingLocId, setSavingLocId] = useState(null);
  const [emailMsg, setEmailMsg] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [cList, lList, sDates, bList] = await Promise.all([
        wixClient.getCourses(),
        wixClient.getLocations(),
        wixClient.getScheduledDates(),
        wixClient.getBookings()
      ]);
      const validCourses = (cList && cList.length) ? cList : wixClient.getDefaultCourses();
      const validLocs = (lList && lList.length) ? lList : wixClient.getDefaultLocations();
      setCourses(validCourses);
      setLocations(validLocs);
      setScheduledDates(sDates || []);
      setBookings(bList || []);

      if (!selectedCourseId && validCourses[0]) {
        setSelectedCourseId(validCourses[0]._id || validCourses[0].id);
      }

      const drafts = {};
      validLocs.forEach(loc => {
        drafts[loc.id] = {
          address: loc.address || '',
          emailSubject: loc.emailSubject || '',
          emailBody: loc.emailBody || ''
        };
      });
      setEmailDrafts(drafts);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (session) {
      loadData();
    }
  }, [session]);

  const selectedCourse = useMemo(
    () => courses.find(c => (c._id || c.id) === selectedCourseId) || courses[0] || null,
    [courses, selectedCourseId]
  );

  useEffect(() => {
    if (!session || !selectedCourse) return;
    let active = true;
    wixClient.getCourseSchedules(selectedCourse).then(items => {
      if (active) setCourseSchedules(items || []);
    });
    return () => { active = false; };
  }, [session, selectedCourse]);

  const citiesMap = useMemo(() => {
    const grouped = {};
    locations.forEach(loc => {
      const c = (loc.city || '').trim();
      const v = (loc.venue || '').replace(/\s+/g, ' ').trim();
      if (!c || !v) return;
      if (!grouped[c]) grouped[c] = [];
      if (!grouped[c].includes(v)) grouped[c].push(v);
    });
    return grouped;
  }, [locations]);

  useEffect(() => {
    const cityKeys = Object.keys(citiesMap);
    if (!cityKeys.length) return;
    if (!citiesMap[city]) {
      setCity(cityKeys[0]);
      setVenue(citiesMap[cityKeys[0]][0] || '');
    } else if (!citiesMap[city].includes(venue)) {
      setVenue(citiesMap[city][0] || '');
    }
  }, [citiesMap, city, venue]);

  const dateConflict = useMemo(() => {
    if (!dateKey) return null;
    return scheduledDates.find(d => (d.dateKey || '').trim() === dateKey.trim()) || null;
  }, [dateKey, scheduledDates]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginInfo('');
    setLoggingIn(true);
    try {
      const res = await wixClient.loginMember(loginEmail, loginPassword);
      setSession(res);
      setLoginPassword('');
    } catch (err) {
      setLoginError(err?.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleForgotPassword = async () => {
    setLoginError('');
    setLoginInfo('');
    if (!loginEmail.trim()) {
      setLoginError('Please enter your admin email above first, then click Forgot / Set Password.');
      return;
    }
    setSendingReset(true);
    try {
      await wixClient.sendPasswordResetEmail(loginEmail);
      setLoginInfo(`Password reset link sent to ${loginEmail.trim()}. Please check your inbox (and spam folder).`);
    } catch (err) {
      setLoginError(err?.message || 'Could not send password reset email.');
    } finally {
      setSendingReset(false);
    }
  };

  const handleLogout = () => {
    wixClient.logoutMember();
    setSession(null);
  };

  const handleAddSchedule = async (e) => {
    e.preventDefault();
    if (!selectedCourse || !city || !venue || !dateKey || savingSchedule) return;
    setScheduleMsg(null);
    setSavingSchedule(true);
    try {
      const displayDate = formatDisplayDate(dateKey);
      await wixClient.addCourseSchedule({
        course: selectedCourse,
        dateKey,
        displayDate,
        sessionTime: sessionTime.trim() || '9:00 AM – 5:00 PM (Full Day)',
        city,
        venue,
        maxParticipants: Number(maxParticipants) || 18
      });
      setScheduleMsg({ type: 'success', text: `Scheduled "${selectedCourse.title}" on ${displayDate} at ${venue} (${city}) with max ${maxParticipants} seats.` });
      setDateKey('');
      const [updatedCourseScheds, updatedAllLocks] = await Promise.all([
        wixClient.getCourseSchedules(selectedCourse),
        wixClient.getScheduledDates()
      ]);
      setCourseSchedules(updatedCourseScheds || []);
      setScheduledDates(updatedAllLocks || []);
    } catch (err) {
      setScheduleMsg({ type: 'error', text: err?.message || 'Could not save schedule.' });
    } finally {
      setSavingSchedule(false);
    }
  };

  const handleDeleteSchedule = async (item) => {
    if (!window.confirm(`Remove "${item.displayDate || item.dateKey}" at ${item.venue}?`)) return;
    setScheduleMsg(null);
    try {
      await wixClient.deleteCourseSchedule({
        collectionId: item.collectionId || wixClient.getCourseCollectionId(selectedCourse),
        courseItemId: item.id,
        dateKey: item.dateKey
      });
      const [updatedCourseScheds, updatedAllLocks] = await Promise.all([
        wixClient.getCourseSchedules(selectedCourse),
        wixClient.getScheduledDates()
      ]);
      setCourseSchedules(updatedCourseScheds || []);
      setScheduledDates(updatedAllLocks || []);
      setScheduleMsg({ type: 'success', text: `Removed ${item.displayDate || item.dateKey} and unlocked date.` });
    } catch (err) {
      setScheduleMsg({ type: 'error', text: err?.message || 'Delete failed.' });
    }
  };

  const handleSaveLocationEmail = async (locId) => {
    const draft = emailDrafts[locId];
    if (!draft) return;
    setSavingLocId(locId);
    setEmailMsg(null);
    try {
      await wixClient.updateLocationEmail(locId, draft);
      setEmailMsg({ type: 'success', text: 'Location email template and address saved to Wix CMS!' });
      const refreshed = await wixClient.getLocations();
      if (refreshed?.length) setLocations(refreshed);
    } catch (err) {
      setEmailMsg({ type: 'error', text: err?.message || 'Failed to save email template.' });
    } finally {
      setSavingLocId(null);
    }
  };

  if (!session) {
    return (
      <div style={{ minHeight: '100vh', background: '#0b1329', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
        <div style={{ background: '#fff', borderRadius: '16px', padding: '36px', maxWidth: '420px', width: '100%', boxShadow: '0 20px 40px rgba(0,0,0,0.3)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
            <span className="brand-plus">+</span>
            <h1 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
              Course Schedule Manager
            </h1>
          </div>
          <p style={{ color: '#64748b', fontSize: '0.92rem', marginBottom: '24px', lineHeight: 1.5 }}>
            Protected admin area. Sign in with your authorized Wix account to manage course dates, venues, capacities, and location emails.
          </p>
          <form onSubmit={handleLogin}>
            <div style={{ marginBottom: '14px' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, marginBottom: '6px' }}>Admin Email *</label>
              <input
                type="email"
                required
                className="form-input"
                placeholder="admin@example.com"
                value={loginEmail}
                onChange={e => setLoginEmail(e.target.value)}
              />
            </div>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, marginBottom: '6px' }}>Password *</label>
              <input
                type="password"
                required
                className="form-input"
                placeholder="Enter your password"
                value={loginPassword}
                onChange={e => setLoginPassword(e.target.value)}
              />
            </div>
            {loginError && (
              <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', color: '#dc2626', padding: '10px 12px', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 600, marginBottom: '16px' }}>
                {loginError}
              </div>
            )}
            {loginInfo && (
              <div style={{ background: '#f0fdf4', border: '1px solid #86efac', color: '#166534', padding: '10px 12px', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 600, marginBottom: '16px' }}>
                {loginInfo}
              </div>
            )}
            <button type="submit" className="btn btn-primary btn-block" disabled={loggingIn || sendingReset} style={{ padding: '12px', fontWeight: 700 }}>
              {loggingIn ? 'Verifying with Wix...' : 'Sign In Securely'}
            </button>
            <div style={{ marginTop: '12px', textAlign: 'center' }}>
              <button
                type="button"
                onClick={handleForgotPassword}
                disabled={sendingReset || loggingIn}
                style={{ background: 'none', border: 'none', color: '#dc2626', fontSize: '0.86rem', fontWeight: 700, cursor: 'pointer', textDecoration: 'underline', padding: '4px 8px' }}
              >
                {sendingReset ? 'Sending reset link...' : 'Forgot / Set Password?'}
              </button>
            </div>
          </form>
          <div style={{ marginTop: '18px', textAlign: 'center' }}>
            <a href="/" style={{ fontSize: '0.85rem', color: '#64748b', textDecoration: 'none', fontWeight: 600 }}>← Back to Website</a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ background: '#f1f5f9', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <div style={{ background: '#0b1329', color: '#fff', padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <span className="brand-plus">+</span>
          <span style={{ fontWeight: 800, fontSize: '1.2rem' }}>Kanova Life Schedule Manager</span>
          <span style={{ background: '#16a34a', color: '#fff', fontSize: '0.72rem', fontWeight: 700, padding: '3px 8px', borderRadius: '4px' }}>
            Protected ({session.email})
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <a href="/" style={{ color: '#94a3b8', fontSize: '0.9rem', textDecoration: 'none', fontWeight: 600 }}>← View Live Website</a>
          <button type="button" onClick={handleLogout} style={{ background: '#334155', color: '#fff', border: 'none', padding: '7px 14px', borderRadius: '6px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600 }}>
            Sign Out
          </button>
        </div>
      </div>

      <div className="container" style={{ padding: '28px 20px', flex: 1, maxWidth: '1120px' }}>
        <div style={{ display: 'flex', gap: '12px', marginBottom: '24px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn ${activeTab === 'schedules' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('schedules')}
          >
            📅 Course Dates, Cities &amp; Capacity
          </button>
          <button
            type="button"
            className={`btn ${activeTab === 'emails' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('emails')}
          >
            ✉️ Location Confirmation Emails ({locations.length})
          </button>
        </div>

        {loading ? (
          <div className="booking-card"><p>Loading Wix CMS collections...</p></div>
        ) : activeTab === 'schedules' ? (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '24px' }}>
            <div className="booking-card">
              <h2 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '6px' }}>Add Training Date to Course Collection</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '20px' }}>
                Rule enforced: Maximum <strong>1 Course</strong> and <strong>1 Venue</strong> per calendar date.
              </p>

              <form onSubmit={handleAddSchedule}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '16px' }}>
                  <div>
                    <label className="form-label">1. Select Course *</label>
                    <select
                      className="form-select"
                      value={selectedCourseId}
                      onChange={e => { setSelectedCourseId(e.target.value); setScheduleMsg(null); }}
                    >
                      {courses.map(c => (
                        <option key={c._id || c.id} value={c._id || c.id}>
                          {c.title || c.name}
                        </option>
                      ))}
                    </select>
                    {selectedCourse && (
                      <div style={{ fontSize: '0.76rem', color: '#64748b', marginTop: '4px' }}>
                        CMS Collection: <code>{wixClient.getCourseCollectionId(selectedCourse)}</code>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="form-label">2. Select City *</label>
                    <select
                      className="form-select"
                      value={city}
                      onChange={e => {
                        const newCity = e.target.value;
                        setCity(newCity);
                        setVenue((citiesMap[newCity] && citiesMap[newCity][0]) || '');
                      }}
                    >
                      {Object.keys(citiesMap).map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="form-label">3. Select Venue in {city || 'City'} *</label>
                    <select className="form-select" value={venue} onChange={e => setVenue(e.target.value)}>
                      {(citiesMap[city] || []).map(v => (
                        <option key={v} value={v}>{v}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="form-label">4. Training Date *</label>
                    <input
                      type="date"
                      required
                      className="form-input"
                      value={dateKey}
                      onChange={e => { setDateKey(e.target.value); setScheduleMsg(null); }}
                    />
                  </div>

                  <div>
                    <label className="form-label">5. Session Time *</label>
                    <input
                      type="text"
                      required
                      className="form-input"
                      value={sessionTime}
                      onChange={e => setSessionTime(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="form-label">6. Max Participants (Capacity) *</label>
                    <input
                      type="number"
                      required
                      min="1"
                      max="100"
                      className="form-input"
                      value={maxParticipants}
                      onChange={e => setMaxParticipants(e.target.value)}
                    />
                  </div>
                </div>

                {dateConflict && (
                  <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', color: '#b91c1c', padding: '12px 14px', borderRadius: '8px', fontSize: '0.9rem', fontWeight: 600, marginBottom: '16px' }}>
                    Date Unavailable: <strong>{dateConflict.displayDate || dateConflict.dateKey}</strong> is already scheduled for <strong>{dateConflict.courseTitle}</strong> at <strong>{dateConflict.venue} ({dateConflict.city})</strong>. Only 1 course and 1 venue can be scheduled per day.
                  </div>
                )}

                {scheduleMsg && (
                  <div style={{ background: scheduleMsg.type === 'success' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${scheduleMsg.type === 'success' ? '#86efac' : '#fca5a5'}`, color: scheduleMsg.type === 'success' ? '#166534' : '#b91c1c', padding: '12px 14px', borderRadius: '8px', fontSize: '0.9rem', fontWeight: 600, marginBottom: '16px' }}>
                    {scheduleMsg.text}
                  </div>
                )}

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={savingSchedule || Boolean(dateConflict) || !dateKey}
                >
                  {savingSchedule ? 'Saving to Wix CMS...' : '+ Add Schedule Date'}
                </button>
              </form>
            </div>

            <div className="booking-card">
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: '14px' }}>
                Scheduled Dates for: {selectedCourse?.title}
              </h3>
              {courseSchedules.length === 0 ? (
                <p style={{ color: 'var(--text-muted)' }}>No dates scheduled in <code>{wixClient.getCourseCollectionId(selectedCourse)}</code> yet.</p>
              ) : (
                <div className="table-responsive">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Time</th>
                        <th>City</th>
                        <th>Venue</th>
                        <th>Capacity</th>
                        <th>Booked</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {courseSchedules.map(item => {
                        const now = Date.now();
                        const bookedCount = bookings.filter(b => {
                          const st = (b.status || '').toLowerCase().trim();
                          const pst = (b.paymentStatus || '').toLowerCase().trim();
                          if (st === 'cancelled') return false;
                          const isConfirmed = st === 'confirmed' || pst === 'paid' || pst === 'completed';
                          if (!isConfirmed) {
                            const createdMs = Date.parse(b.createdAt || b._createdDate?.$date || b._createdDate || '');
                            if (!createdMs || (now - createdMs) > 20 * 60 * 1000) return false;
                          }
                          return (b.sessionDate || '').trim().toLowerCase() === (item.displayDate || '').trim().toLowerCase() &&
                            (String(b.courseId || '').toLowerCase() === String(selectedCourse?._id || selectedCourse?.id || '').toLowerCase() ||
                             (b.courseTitle || '').trim().toLowerCase() === (selectedCourse?.title || '').trim().toLowerCase());
                        }).length;
                        return (
                          <tr key={item.id}>
                            <td style={{ fontWeight: 700 }}>{item.displayDate || item.dateKey}</td>
                            <td>{item.sessionTime}</td>
                            <td>{item.city}</td>
                            <td>{item.venue}</td>
                            <td><strong>{item.maxParticipants || 18}</strong></td>
                            <td>{bookedCount} / {item.maxParticipants || 18}</td>
                            <td>
                              <button
                                type="button"
                                onClick={() => handleDeleteSchedule(item)}
                                style={{ background: '#fee2e2', color: '#dc2626', border: 'none', padding: '6px 12px', borderRadius: '6px', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}
                              >
                                Remove
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="booking-card">
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: '14px' }}>
                All Locked Dates Across All Courses ({scheduledDates.length})
              </h3>
              <div className="table-responsive">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Date Key</th>
                      <th>Course</th>
                      <th>City</th>
                      <th>Venue</th>
                      <th>Max Seats</th>
                    </tr>
                  </thead>
                  <tbody>
                    {scheduledDates.map(d => (
                      <tr key={d.id}>
                        <td style={{ fontWeight: 700 }}>{d.displayDate || d.dateKey}</td>
                        <td>{d.courseTitle}</td>
                        <td>{d.city}</td>
                        <td>{d.venue}</td>
                        <td>{d.maxParticipants || 18}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div className="booking-card">
              <h2 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '6px' }}>Editable Confirmation Emails per Location</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '10px' }}>
                When a student completes payment, their confirmation email automatically includes the tailored message and full street address of their chosen training location.
              </p>
              <div style={{ fontSize: '0.82rem', color: '#475569', background: '#f8fafc', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                Available placeholders: <code>{'{{studentName}}'}</code>, <code>{'{{courseTitle}}'}</code>, <code>{'{{sessionDate}}'}</code>, <code>{'{{sessionTime}}'}</code>, <code>{'{{venue}}'}</code>, <code>{'{{city}}'}</code>, <code>{'{{address}}'}</code>
              </div>
              {emailMsg && (
                <div style={{ marginTop: '14px', background: emailMsg.type === 'success' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${emailMsg.type === 'success' ? '#86efac' : '#fca5a5'}`, color: emailMsg.type === 'success' ? '#166534' : '#b91c1c', padding: '10px 14px', borderRadius: '8px', fontSize: '0.9rem', fontWeight: 600 }}>
                  {emailMsg.text}
                </div>
              )}
            </div>

            {locations.map(loc => {
              const draft = emailDrafts[loc.id] || { address: loc.address || '', emailSubject: loc.emailSubject || '', emailBody: loc.emailBody || '' };
              return (
                <div key={loc.id} className="booking-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
                    <div>
                      <h3 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>{(loc.venue || '').replace(/\s+/g, ' ').trim()}</h3>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{loc.city}</span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={savingLocId === loc.id}
                      onClick={() => handleSaveLocationEmail(loc.id)}
                    >
                      {savingLocId === loc.id ? 'Saving...' : 'Save Email Template'}
                    </button>
                  </div>
                  <div style={{ display: 'grid', gap: '12px' }}>
                    <div>
                      <label className="form-label">Location Full Address</label>
                      <input
                        type="text"
                        className="form-input"
                        value={draft.address}
                        onChange={e => setEmailDrafts(prev => ({ ...prev, [loc.id]: { ...draft, address: e.target.value } }))}
                      />
                    </div>
                    <div>
                      <label className="form-label">Email Subject (Reference / Booking CMS — Automation email uses fixed subject)</label>
                      <input
                        type="text"
                        className="form-input"
                        value={draft.emailSubject}
                        onChange={e => setEmailDrafts(prev => ({ ...prev, [loc.id]: { ...draft, emailSubject: e.target.value } }))}
                      />
                    </div>
                    <div>
                      <label className="form-label">Email Body</label>
                      <textarea
                        rows={7}
                        className="form-textarea"
                        value={draft.emailBody}
                        onChange={e => setEmailDrafts(prev => ({ ...prev, [loc.id]: { ...draft, emailBody: e.target.value } }))}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
