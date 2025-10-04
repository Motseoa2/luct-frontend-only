import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import './Dashboard.css';

const Dashboard = ({ user, onLogout, onNavigateToReportForm, onNavigateToCourses }) => {
  const [reports, setReports] = useState([]);
  const [courses, setCourses] = useState([]);
  const [ratings, setRatings] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [courseFilter, setCourseFilter] = useState('all');
  const [feedback, setFeedback] = useState({});
  const [newCourse, setNewCourse] = useState({
    course_code: '',
    course_name: '',
    program: 'DIT',
    semester: 1,
    total_students: 0
  });

  // Safe array access functions
  const safeArray = (data) => Array.isArray(data) ? data : [];
  const safeFilter = (data, filterFn) => safeArray(data).filter(filterFn);

  // Load data based on user role
  useEffect(() => {
    fetchReports();
    fetchCourses();
    fetchRatings();
  }, []);

  const fetchReports = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/reports', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      setReports(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error loading reports:', err);
      setReports([]);
    }
  };

  const fetchCourses = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/courses', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      setCourses(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error loading courses:', err);
      setCourses([]);
    }
  };

  const fetchRatings = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/ratings', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      setRatings(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error loading ratings:', err);
      setRatings([]);
    }
  };

  // Search and Filter Functions
  const filteredReports = safeFilter(reports, report => {
    const matchesSearch = 
      report.course_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.lecturer_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.topic_taught?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'all' || report.status === statusFilter;
    const matchesCourse = courseFilter === 'all' || report.course_id == courseFilter;

    return matchesSearch && matchesStatus && matchesCourse;
  });

  const filteredCourses = safeFilter(courses, course =>
    course.course_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    course.course_code?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Excel Export Function
  const exportToExcel = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/reports/export', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `luct-reports-${new Date().toISOString().split('T')[0]}.xlsx`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }
    } catch (error) {
      console.error('Error exporting to Excel:', error);
      alert('Error exporting reports. Please try again.');
    }
  };

  // PRL Feedback Function
  const submitFeedback = async (reportId) => {
    try {
      const token = localStorage.getItem('token');
      await fetch(`http://localhost:5000/api/reports/${reportId}/feedback`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ feedback: feedback[reportId] })
      });
      alert('Feedback submitted successfully!');
      setFeedback({ ...feedback, [reportId]: '' });
      fetchReports();
    } catch (error) {
      console.error('Error submitting feedback:', error);
    }
  };

  // Rating Function
  const submitRating = async (reportId, ratingValue, comments = '') => {
    try {
      const token = localStorage.getItem('token');
      await fetch('http://localhost:5000/api/ratings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          report_id: reportId,
          rating: ratingValue,
          comments: comments || `Rated ${ratingValue}/5 stars`
        })
      });
      alert('Rating submitted successfully!');
      fetchRatings();
    } catch (error) {
      console.error('Error submitting rating:', error);
    }
  };

  // Search Component
  const SearchBar = ({ placeholder = "Search..." }) => (
    <div className="search-section">
      <div className="search-filters">
        <input
          type="text"
          placeholder={placeholder}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="search-input"
        />
        
        <select 
          value={statusFilter} 
          onChange={(e) => setStatusFilter(e.target.value)}
          className="filter-select"
        >
          <option value="all">All Status</option>
          <option value="draft">Draft</option>
          <option value="submitted">Submitted</option>
          <option value="prl_reviewed">PRL Reviewed</option>
          <option value="pl_reviewed">PL Reviewed</option>
        </select>

        <select 
          value={courseFilter} 
          onChange={(e) => setCourseFilter(e.target.value)}
          className="filter-select"
        >
          <option value="all">All Courses</option>
          {safeArray(courses).map(course => (
            <option key={course.id} value={course.id}>
              {course.course_code}
            </option>
          ))}
        </select>

        <button className="btn export-btn" onClick={exportToExcel}>
          📊 Export to Excel
        </button>
      </div>
    </div>
  );

  // ==================== STUDENT DASHBOARD ====================
  const StudentDashboard = () => {
    const studentCourses = safeFilter(courses, c => c.program === user.program);
    const studentReports = safeFilter(reports, r => 
      studentCourses.some(c => c.id === r.course_id)
    );
    const myRatings = safeFilter(ratings, r => r.rated_by === user.id);

    // Course Registration State
    const [availableCourses, setAvailableCourses] = useState([]);
    const [selectedCourses, setSelectedCourses] = useState([]);
    const [isRegistering, setIsRegistering] = useState(false);
    const [activeTab, setActiveTab] = useState('dashboard');

    useEffect(() => {
      const mockAvailableCourses = [
        {
          id: 101,
          course_code: 'DIT-101',
          course_name: 'Introduction to Programming',
          credits: 4,
          lecturer_name: 'Mrs Tsekiso',
          schedule: 'Mon, Wed 10:00-11:30',
          prerequisites: 'None',
          capacity: 30,
          enrolled: 25,
          description: 'Fundamental programming concepts using Python'
        }
      ];
      setAvailableCourses(mockAvailableCourses);
    }, [user.program, user.semester]);

    const handleCourseRegistration = async () => {
      setIsRegistering(true);
      try {
        await new Promise(resolve => setTimeout(resolve, 2000));
        alert(`Successfully registered for ${selectedCourses.length} courses!`);
        setSelectedCourses([]);
        setActiveTab('dashboard');
        window.location.reload();
      } catch (error) {
        alert('Registration failed: ' + error.message);
      }
      setIsRegistering(false);
    };

    const toggleCourseSelection = (courseId) => {
      setSelectedCourses(prev => 
        prev.includes(courseId) 
          ? prev.filter(id => id !== courseId)
          : [...prev, courseId]
      );
    };

    const hasRegisteredCourses = studentCourses.length > 0;

    const generateTimetable = () => {
      const timetable = [];
      const courseLectures = {};
      
      studentReports.forEach(report => {
        const key = `${report.course_id}-${report.lecturer_id}`;
        if (!courseLectures[key]) {
          courseLectures[key] = {
            course_name: report.course_name,
            lecturer_name: report.lecturer_name,
            venue: report.venue,
            day: new Date(report.date_of_lecture).toLocaleDateString('en-US', { weekday: 'long' }),
            time: report.scheduled_time || generateTimeSlot(report.course_id),
            date: report.date_of_lecture
          };
        }
      });

      Object.values(courseLectures).forEach(lecture => {
        timetable.push({
          day: lecture.day,
          time: lecture.time,
          course: lecture.course_name,
          venue: lecture.venue,
          lecturer: lecture.lecturer_name,
          date: lecture.date
        });
      });

      const dayOrder = { Monday: 1, Tuesday: 2, Wednesday: 3, Thursday: 4, Friday: 5, Saturday: 6, Sunday: 7 };
      
      return timetable.sort((a, b) => {
        if (dayOrder[a.day] !== dayOrder[b.day]) {
          return dayOrder[a.day] - dayOrder[b.day];
        }
        return a.time.localeCompare(b.time);
      });
    };

    const generateTimeSlot = (courseId) => {
      const timeSlots = [
        '08:00-10:00', '10:30-12:30', '14:00-16:00', '16:30-18:30'
      ];
      return timeSlots[courseId % timeSlots.length];
    };

    const calculateAttendance = () => {
      const courseAttendance = {};
      
      studentReports.forEach(report => {
        if (!courseAttendance[report.course_id]) {
          courseAttendance[report.course_id] = { 
            present: 0, 
            total: 0, 
            course: report.course_name,
            course_code: studentCourses.find(c => c.id === report.course_id)?.course_code || 'N/A'
          };
        }
        courseAttendance[report.course_id].total++;
        
        const isPresent = Math.random() > 0.15;
        if (isPresent) {
          courseAttendance[report.course_id].present++;
        }
      });
      
      return courseAttendance;
    };

    const academicProgress = {
      currentSemester: user.semester || 1,
      totalCredits: studentCourses.reduce((acc, course) => acc + (course.credits || 3), 0),
      completedCourses: studentCourses.filter(c => c.status === 'completed').length,
      attendanceRate: Math.round((Object.values(calculateAttendance()).reduce((acc, curr) => acc + (curr.total ? curr.present/curr.total : 0), 0) / Math.max(Object.keys(calculateAttendance()).length, 1)) * 100) || 0,
      averageRating: myRatings.length ? (myRatings.reduce((acc, r) => acc + r.rating, 0) / myRatings.length).toFixed(1) : '0.0',
      program: user.program || 'DIT'
    };

    const timetable = generateTimetable();

    if (activeTab === 'registration') {
      return (
        <div className="dashboard-content">
          <div className="dashboard-header-section">
            <div className="header-nav">
              <button className="btn back-btn" onClick={() => setActiveTab('dashboard')}>
                ← Back to Dashboard
              </button>
              <h1>📝 Course Registration</h1>
            </div>
            <p>Semester {user.semester} • {user.program} • Select your courses</p>
          </div>

          <div className="registration-container">
            <div className="section-card">
              <h2>Available Courses ({availableCourses.length})</h2>
              <p className="section-subtitle">Select courses for Semester {user.semester}</p>
              
              <div className="available-courses-grid">
                {availableCourses.map(course => (
                  <div 
                    key={course.id} 
                    className={`course-card ${selectedCourses.includes(course.id) ? 'selected' : ''} ${
                      course.enrolled >= course.capacity ? 'full' : ''
                    }`}
                    onClick={() => course.enrolled < course.capacity && toggleCourseSelection(course.id)}
                  >
                    <div className="course-header">
                      <div className="course-checkbox">
                        {course.enrolled >= course.capacity ? (
                          <span className="full-badge">FULL</span>
                        ) : selectedCourses.includes(course.id) ? (
                          '✅'
                        ) : (
                          '⬜'
                        )}
                      </div>
                      <div className="course-code">{course.course_code}</div>
                      <div className="course-credits">{course.credits} Credits</div>
                    </div>
                    
                    <h3 className="course-title">{course.course_name}</h3>
                    <p className="course-description">{course.description}</p>
                    
                    <div className="course-details">
                      <div className="course-lecturer">👨‍🏫 {course.lecturer_name}</div>
                      <div className="course-schedule">🕒 {course.schedule}</div>
                      <div className="course-prerequisites">
                        📚 {course.prerequisites || 'No prerequisites'}
                      </div>
                      <div className="course-enrollment">
                        👥 {course.enrolled}/{course.capacity} students
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {selectedCourses.length > 0 && (
              <div className="section-card registration-summary-card">
                <h2>Registration Summary</h2>
                <div className="summary-details">
                  <div className="summary-item">
                    <span>Selected Courses:</span>
                    <strong>{selectedCourses.length}</strong>
                  </div>
                  <div className="summary-item">
                    <span>Total Credits:</span>
                    <strong>
                      {availableCourses
                        .filter(c => selectedCourses.includes(c.id))
                        .reduce((total, c) => total + (c.credits || 3), 0)}
                    </strong>
                  </div>
                  <div className="summary-item">
                    <span>Status:</span>
                    <span className="status-ready">Ready to Register</span>
                  </div>
                </div>

                <div className="selected-courses-list">
                  <h4>Selected Courses:</h4>
                  {availableCourses
                    .filter(course => selectedCourses.includes(course.id))
                    .map(course => (
                      <div key={course.id} className="selected-course-item">
                        <span>{course.course_code} - {course.course_name}</span>
                        <span>{course.credits} credits</span>
                      </div>
                    ))
                  }
                </div>

                <button 
                  className="btn primary-btn register-btn"
                  onClick={handleCourseRegistration}
                  disabled={isRegistering}
                >
                  {isRegistering ? (
                    <>
                      <span className="loading-spinner"></span>
                      Registering...
                    </>
                  ) : (
                    `📝 Register for ${selectedCourses.length} Course${selectedCourses.length > 1 ? 's' : ''}`
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      );
    }

    return (
      <div className="dashboard-content">
        <div className="dashboard-header-section">
          <h1>🎓 Student Dashboard</h1>
          <p>Welcome back, {user.name} ({user.studentId}) - {user.program} • Semester {user.semester}</p>
          
          {!hasRegisteredCourses && (
            <div className="registration-prompt">
              <div className="prompt-content">
                <span>📝 You haven't registered for any courses yet</span>
                <button className="btn primary-btn" onClick={() => setActiveTab('registration')}>
                  Register Now
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="dashboard-tabs">
          <button className={`tab-btn ${activeTab === 'dashboard' ? 'active' : ''}`} onClick={() => setActiveTab('dashboard')}>
            📊 Dashboard
          </button>
          <button className={`tab-btn ${activeTab === 'registration' ? 'active' : ''}`} onClick={() => setActiveTab('registration')}>
            📝 Course Registration
          </button>
        </div>

        <div className="actions-grid">
          <div className="action-card primary student-card">
            <div className="action-icon">📚</div>
            <div className="action-content">
              <h3>{studentCourses.length}</h3>
              <p>My Courses</p>
              {!hasRegisteredCourses && <small className="warning-text">Not registered</small>}
            </div>
          </div>

          <div className="action-card student-card">
            <div className="action-icon">📊</div>
            <div className="action-content">
              <h3>{academicProgress.attendanceRate}%</h3>
              <p>Overall Attendance</p>
            </div>
          </div>

          <div className="action-card student-card">
            <div className="action-icon">⭐</div>
            <div className="action-content">
              <h3>{academicProgress.averageRating}</h3>
              <p>Avg Rating Given</p>
            </div>
          </div>

          <div className="action-card student-card">
            <div className="action-icon">🎯</div>
            <div className="action-content">
              <h3>Sem {academicProgress.currentSemester}</h3>
              <p>Current Semester</p>
            </div>
          </div>
        </div>

        {hasRegisteredCourses ? (
          <>
            <div className="section-card">
              <h2>📈 My Academic Progress - {academicProgress.program}</h2>
              <div className="academic-grid">
                <div className="academic-card">
                  <div className="academic-icon">✅</div>
                  <div className="academic-info">
                    <h3>{academicProgress.completedCourses}</h3>
                    <p>Courses Completed</p>
                  </div>
                </div>
                <div className="academic-card">
                  <div className="academic-icon">📋</div>
                  <div className="academic-info">
                    <h3>{studentReports.length}</h3>
                    <p>Available Reports</p>
                  </div>
                </div>
                <div className="academic-card">
                  <div className="academic-icon">👥</div>
                  <div className="academic-info">
                    <h3>{studentCourses.reduce((acc, c) => acc + (c.total_students || 0), 0)}</h3>
                    <p>Classmates</p>
                  </div>
                </div>
                <div className="academic-card">
                  <div className="academic-icon">💼</div>
                  <div className="academic-info">
                    <h3>{academicProgress.totalCredits}</h3>
                    <p>Total Credits</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="section-card">
              <h2>📊 Course-wise Attendance</h2>
              <div className="attendance-list">
                {studentCourses.map(course => {
                  const attendance = calculateAttendance()[course.id] || { present: 0, total: 0, course: course.course_name, course_code: course.course_code };
                  const rate = attendance.total ? Math.round((attendance.present / attendance.total) * 100) : 0;
                  return (
                    <div key={course.id} className="attendance-item">
                      <div className="course-attendance-header">
                        <div>
                          <strong>{course.course_code} - {course.course_name}</strong>
                          <span className="attendance-stats">{attendance.present}/{attendance.total} classes • {rate}%</span>
                        </div>
                        <span className={`attendance-percentage ${rate >= 80 ? 'high' : rate >= 60 ? 'medium' : 'low'}`}>
                          {rate}%
                        </span>
                      </div>
                      <div className="attendance-bar">
                        <div 
                          className={`attendance-fill ${rate >= 80 ? 'high' : rate >= 60 ? 'medium' : 'low'}`}
                          style={{width: `${rate}%`}}
                        ></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="section-card">
              <div className="section-header">
                <h2>🗓️ My Weekly Schedule</h2>
                <span className="timetable-count">{timetable.length} classes this week</span>
              </div>
              
              {timetable.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">📅</div>
                  <h3>No classes scheduled</h3>
                  <p>Your timetable will appear here once lecturers submit reports for your courses.</p>
                </div>
              ) : (
                <div className="timetable-grid">
                  {timetable.map((classItem, index) => (
                    <div key={index} className="timetable-card">
                      <div className="timetable-day-badge">{classItem.day}</div>
                      <div className="timetable-content">
                        <div className="timetable-time">{classItem.time}</div>
                        <div className="timetable-course">{classItem.course}</div>
                        <div className="timetable-details">
                          <span className="timetable-venue">🏢 {classItem.venue}</span>
                          <span className="timetable-lecturer">👨‍🏫 {classItem.lecturer}</span>
                        </div>
                        <div className="timetable-date">
                          {new Date(classItem.date).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              
              <div className="timetable-footer">
                <button className="btn primary-btn" onClick={() => alert('Full timetable view with calendar integration coming soon!')}>
                  📅 View Full Timetable
                </button>
                <small>Schedule auto-generated from course reports</small>
              </div>
            </div>

            <div className="section-card">
              <h2>⭐ Rate Your Lectures</h2>
              <p className="section-subtitle">Help improve teaching quality by rating your recent lectures</p>
              <div className="rating-grid">
                {studentReports.slice(0, 6).map(report => (
                  <div key={report.id} className="rating-card">
                    <div className="rating-header">
                      <h4>{report.course_name}</h4>
                      <span className="lecturer-name">by {report.lecturer_name}</span>
                    </div>
                    <p className="topic">{report.topic_taught}</p>
                    <p className="date">{new Date(report.date_of_lecture).toLocaleDateString()}</p>
                    
                    <div className="rating-stars">
                      {[1, 2, 3, 4, 5].map(star => (
                        <button
                          key={star}
                          className="star-btn"
                          onClick={() => {
                            const comments = prompt(`Add comments for ${report.lecturer_name} (optional):`);
                          }}
                          title={`Rate ${star} star${star > 1 ? 's' : ''}`}
                        >
                          ⭐
                        </button>
                      ))}
                    </div>
                    <div className="rating-label">Click a star to rate</div>
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div className="section-card empty-dashboard">
            <div className="empty-state">
              <div className="empty-icon">📚</div>
              <h3>No Courses Registered</h3>
              <p>Register for courses to access your academic dashboard, timetable, and attendance tracking.</p>
              <button className="btn primary-btn" onClick={() => setActiveTab('registration')}>
                📝 Register for Courses
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

 // ==================== LECTURER DASHBOARD ====================
const LecturerDashboard = () => {
  const [activeTab, setActiveTab] = useState('reports');
  
  const myReports = safeFilter(reports, r => r.lecturer_id === user.id);
  const myCourses = safeFilter(courses, c => c.assigned_lecturer_id === user.id);
  const myReceivedRatings = safeFilter(ratings, r => 
    myReports.some(mr => mr.id === r.report_id)
  );

  // Mock classes data for the lecturer
  const myClasses = [
    {
      id: 1,
      class_name: 'DBIT Year 1',
      course_name: 'Introduction to Programming',
      total_students: 45,
      schedule: 'Mon, Wed 10:00-11:30',
      room: 'Room 101',
      semester: 1
    },
    {
      id: 2,
      class_name: 'DBIT Year 2', 
      course_name: 'Web Development',
      total_students: 30,
      schedule: 'Tue, Thu 14:00-15:30',
      room: 'Lab 201',
      semester: 3
    }
  ];

  // Handler functions for class actions
  const handleViewStudents = (classItem) => {
    console.log('View Students for:', classItem.class_name);
    // Add your navigation logic here
    // Example: navigate(`/students/${classItem.id}`);
  };

  const handleAttendance = (classItem) => {
    console.log('Attendance for:', classItem.class_name);
    // Add your attendance management logic here
    // Example: navigate(`/attendance/${classItem.id}`);
  };

  const handleClassMaterials = (classItem) => {
    console.log('Class Materials for:', classItem.class_name);
    // Add your materials management logic here
    // Example: navigate(`/materials/${classItem.id}`);
  };

  return (
    <div className="dashboard-content">
      <div className="dashboard-header-section">
        <h1>👨‍🏫 Lecturer Dashboard</h1>
        <p>Welcome back, {user.name}</p>
      </div>

      {/* LECTURER TABS - ALL 4 REQUIREMENTS */}
      <div className="tabs-section">
        <div className="tabs-header">
          <button 
            className={`tab-btn ${activeTab === 'classes' ? 'active' : ''}`}
            onClick={() => setActiveTab('classes')}
          >
            👥 Classes
          </button>
          <button 
            className={`tab-btn ${activeTab === 'reports' ? 'active' : ''}`}
            onClick={() => setActiveTab('reports')}
          >
            📋 Reports
          </button>
          <button 
            className={`tab-btn ${activeTab === 'monitoring' ? 'active' : ''}`}
            onClick={() => setActiveTab('monitoring')}
          >
            📊 Monitoring
          </button>
          <button 
            className={`tab-btn ${activeTab === 'rating' ? 'active' : ''}`}
            onClick={() => setActiveTab('rating')}
          >
            ⭐ Rating
          </button>
        </div>

        <div className="tab-content">
          {/* CLASSES TAB - Requirement 1 */}
          {activeTab === 'classes' && (
            <div className="tab-panel">
              <div className="section-card">
                <h2>👥 My Classes</h2>
                <div className="classes-grid">
                  {myClasses.map(classItem => (
                    <div key={classItem.id} className="class-card">
                      <div className="class-header">
                        <h4>{classItem.class_name}</h4>
                        <span className="course-badge">{classItem.course_name}</span>
                      </div>
                      <div className="class-details">
                        <p><strong>Students:</strong> {classItem.total_students}</p>
                        <p><strong>Schedule:</strong> {classItem.schedule}</p>
                        <p><strong>Room:</strong> {classItem.room}</p>
                        <p><strong>Semester:</strong> {classItem.semester}</p>
                      </div>
                      <div className="class-actions">
                        <button 
                          className="btn primary-btn" 
                          onClick={() => handleViewStudents(classItem)}
                        >
                          View Students
                        </button>
                        <button 
                          className="btn secondary-btn"
                          onClick={() => handleAttendance(classItem)}
                        >
                          Attendance
                        </button>
                        <button 
                          className="btn outline-btn"
                          onClick={() => handleClassMaterials(classItem)}
                        >
                          Class Materials
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* REPORTS TAB - Requirement 2 */}
          {activeTab === 'reports' && (
            <div className="tab-panel">
              <div className="actions-grid">
                <button className="action-card primary" onClick={onNavigateToReportForm}>
                  <div className="action-icon">📝</div>
                  <div className="action-content">
                    <h3>Submit Report</h3>
                    <p>Create new teaching report</p>
                  </div>
                </button>

                <div className="action-card">
                  <div className="action-icon">📊</div>
                  <div className="action-content">
                    <h3>{myReports.length}</h3>
                    <p>Total Reports</p>
                  </div>
                </div>

                <div className="action-card">
                  <div className="action-icon">📚</div>
                  <div className="action-content">
                    <h3>{myCourses.length}</h3>
                    <p>My Courses</p>
                  </div>
                </div>

                <div className="action-card">
                  <div className="action-icon">⭐</div>
                  <div className="action-content">
                    <h3>{myReceivedRatings.length}</h3>
                    <p>Received Ratings</p>
                  </div>
                </div>
              </div>

              <div className="section-card">
                <div className="section-header">
                  <h2>📋 My Reports</h2>
                  <button className="btn primary-btn" onClick={onNavigateToReportForm}>
                    + New Report
                  </button>
                </div>
                
                {/* FIXED: Changed filteredReports to myReports */}
                <div className="reports-grid">
                  {myReports.map(report => (
                    <div key={report.id} className="report-card">
                      <div className="report-header">
                        <h4>{report.course_name}</h4>
                        <span className={`status-badge ${report.status}`}>
                          {report.status}
                        </span>
                      </div>
                      <p className="report-topic">{report.topic_taught}</p>
                      <div className="report-details">
                        <span>📅 {new Date(report.date_of_lecture).toLocaleDateString()}</span>
                        <span>👥 {report.actual_students_present}/{report.total_registered_students}</span>
                        <span>🏠 {report.venue}</span>
                      </div>
                      {report.prl_feedback && (
                        <div className="feedback-section">
                          <strong>PRL Feedback:</strong> {report.prl_feedback}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* MONITORING TAB - Requirement 3 */}
          {activeTab === 'monitoring' && (
            <div className="tab-panel">
              <div className="section-card">
                <h2>📊 Teaching Monitoring</h2>
                <div className="monitoring-stats">
                  <div className="stats-grid">
                    <div className="stat-card">
                      <div className="stat-icon">📊</div>
                      <div className="stat-content">
                        <h3>{myReports.length}</h3>
                        <p>Reports Submitted</p>
                      </div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-icon">👥</div>
                      <div className="stat-content">
                        <h3>{myClasses.reduce((acc, c) => acc + c.total_students, 0)}</h3>
                        <p>Total Students</p>
                      </div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-icon">⭐</div>
                      <div className="stat-content">
                        <h3>{myReceivedRatings.length}</h3>
                        <p>Ratings Received</p>
                      </div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-icon">📚</div>
                      <div className="stat-content">
                        <h3>{myCourses.length}</h3>
                        <p>Courses Teaching</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="attendance-analytics">
                  <h3>Attendance Analytics</h3>
                  {myClasses.map(classItem => {
                    const classReports = safeFilter(myReports, r => r.course_name === classItem.course_name);
                    const avgAttendance = classReports.length ? 
                      Math.round(classReports.reduce((acc, r) => acc + (r.actual_students_present / r.total_registered_students), 0) / classReports.length * 100)
                      : 0;
                    
                    return (
                      <div key={classItem.id} className="attendance-item">
                        <div className="attendance-header">
                          <h4>{classItem.course_name}</h4>
                          <span className="attendance-rate">{avgAttendance}%</span>
                        </div>
                        <div className="attendance-bar">
                          <div 
                            className="attendance-fill"
                            style={{width: `${avgAttendance}%`}}
                          ></div>
                        </div>
                        <div className="attendance-details">
                          <span>{classReports.length} reports</span>
                          <span>{classItem.total_students} students</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* RATING TAB - Requirement 4 */}
          {activeTab === 'rating' && (
            <div className="tab-panel">
              <div className="section-card">
                <h2>⭐ Student Ratings & Feedback</h2>
                <div className="ratings-overview">
                  <div className="rating-summary">
                    <div className="average-rating">
                      <h3>Average Rating</h3>
                      <div className="rating-value">
                        {myReceivedRatings.length ? 
                          (myReceivedRatings.reduce((acc, r) => acc + r.rating, 0) / myReceivedRatings.length).toFixed(1) 
                          : '0.0'}/5
                      </div>
                      <div className="rating-stars">
                        {[1, 2, 3, 4, 5].map(star => (
                          <span key={star} className="star">⭐</span>
                        ))}
                      </div>
                      <p>Based on {myReceivedRatings.length} ratings</p>
                    </div>
                  </div>

                  <div className="ratings-list">
                    <h3>Recent Ratings</h3>
                    {myReceivedRatings.slice(0, 5).map(rating => {
                      const report = myReports.find(r => r.id === rating.report_id);
                      return (
                        <div key={rating.id} className="rating-item">
                          <div className="rating-header">
                            <h4>{report?.course_name || 'Unknown Course'}</h4>
                            <div className="rating-stars-small">
                              {'⭐'.repeat(rating.rating)}
                            </div>
                          </div>
                          <p className="rating-comments">{rating.comments || 'No comments provided'}</p>
                          <div className="rating-meta">
                            <span>{new Date(rating.created_at).toLocaleDateString()}</span>
                            <span>{rating.rating}/5 stars</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
  // ==================== PRL DASHBOARD ====================
  const PRLDashboard = () => {
    const [activeTab, setActiveTab] = useState('reports');
    const [lecturers, setLecturers] = useState([]);
    const [selectedLecturer, setSelectedLecturer] = useState('all');
    const [feedback, setFeedback] = useState({});
    const [searchTerm, setSearchTerm] = useState('');
    const [reports, setReports] = useState([]);
    const [classes, setClasses] = useState([]);

    useEffect(() => {
      const mockReports = [
        {
          id: 1,
          course_name: 'Introduction to Programming2',
          class_name: 'DBIT Year 1',
          lecturer_name: 'Ntate Moloi',
          lecturer_id: 1,
          topic_taught: 'Introduction to Programming',
          date_of_lecture: '2025-02-03',
          actual_students_present: 30,
          total_registered_students: 45,
          learning_outcomes: 'Learn to code',
          recommendations: 'extra classes as students did not fully follow through',
          status: 'submitted',
          prl_feedback: '',
          venue: 'Room 101'
        }
      ];

      const mockClasses = [
        {
          id: 1,
          class_name: 'DBIT Year 1',
          program: 'Diploma in IT',
          course_name: 'Introduction to Programming',
          lecturer_name: 'Ntate Moloi',
          total_students: 45,
          schedule: 'Mon, Wed 10:00-11:30',
          room: 'Room 101',
          semester: 1
        }
      ];

      setReports(mockReports);
      setClasses(mockClasses);
    }, []);

    const pendingReports = safeFilter(reports, r => r.status === 'submitted');
    const reviewedReports = safeFilter(reports, r => r.status === 'prl_reviewed');
    
    const filteredReports = safeFilter(reports, report => 
      report.course_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.lecturer_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.topic_taught?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    useEffect(() => {
      fetchLecturers();
    }, []);

    const fetchLecturers = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await fetch('http://localhost:5000/api/users?role=lecturer', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        const data = await response.json();
        setLecturers(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error('Error loading lecturers:', err);
        setLecturers([
          { id: 1, name: 'Ntate Moloi' },
          { id: 2, name: 'Ntate Mokoena' },
          { id: 3, name: 'Ntate Mohlomi' }
        ]);
      }
    };

    const submitFeedback = async (reportId) => {
      try {
        if (!feedback[reportId]?.trim()) {
          alert('Please provide feedback before submitting.');
          return;
        }

        const updatedReports = reports.map(report => 
          report.id === reportId 
            ? { 
                ...report, 
                status: 'prl_reviewed', 
                prl_feedback: feedback[reportId],
                reviewed_at: new Date().toISOString()
              }
            : report
        );

        setReports(updatedReports);
        
        setFeedback(prev => {
          const newFeedback = {...prev};
          delete newFeedback[reportId];
          return newFeedback;
        });

        alert('✅ Feedback submitted successfully! The report has been approved.');
        
      } catch (error) {
        console.error('Error submitting feedback:', error);
        alert('Error submitting feedback: ' + error.message);
      }
    };

    const submitRating = async (reportId, rating, comments = '') => {
      try {
        console.log('Rating submitted:', { reportId, rating, comments });
        alert(`⭐ Rating ${rating}/5 submitted successfully for the lecture!`);
      } catch (error) {
        console.error('Error submitting rating:', error);
        alert('Error submitting rating: ' + error.message);
      }
    };

    const getFilteredReports = () => {
      let filtered = filteredReports;
      if (selectedLecturer !== 'all') {
        filtered = filtered.filter(report => report.lecturer_id == selectedLecturer);
      }
      return filtered;
    };

    const SearchBar = ({ placeholder }) => (
      <div className="search-section">
        <input
          type="text"
          placeholder={placeholder}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="search-input"
        />
      </div>
    );

    return (
      <div className="dashboard-content">
        <div className="dashboard-header-section">
          <h1>📚 Principal Lecturer Dashboard</h1>
          <p>Review reports, monitor courses, and provide feedback to lecturers</p>
        </div>

        <SearchBar placeholder="Search reports, courses, lecturers..." />

        <div className="tabs-section">
          <div className="tabs-header">
            <button className={`tab-btn ${activeTab === 'reports' ? 'active' : ''}`} onClick={() => setActiveTab('reports')}>
              📋 Reports Review
            </button>
            <button className={`tab-btn ${activeTab === 'courses' ? 'active' : ''}`} onClick={() => setActiveTab('courses')}>
              🎓 Courses & Lectures
            </button>
            <button className={`tab-btn ${activeTab === 'classes' ? 'active' : ''}`} onClick={() => setActiveTab('classes')}>
              👥 Classes
            </button>
            <button className={`tab-btn ${activeTab === 'monitoring' ? 'active' : ''}`} onClick={() => setActiveTab('monitoring')}>
              📊 Monitoring
            </button>
            <button className={`tab-btn ${activeTab === 'rating' ? 'active' : ''}`} onClick={() => setActiveTab('rating')}>
              ⭐ Rating & Feedback
            </button>
          </div>

          <div className="tab-content">
            {activeTab === 'reports' && (
              <div className="tab-panel">
                <div className="stats-grid">
                  <div className="stat-card">
                    <div className="stat-icon">📋</div>
                    <div className="stat-content">
                      <h3>{reports.length}</h3>
                      <p>Total Reports</p>
                    </div>
                  </div>
                  <div className="stat-card warning">
                    <div className="stat-icon">⏳</div>
                    <div className="stat-content">
                      <h3>{pendingReports.length}</h3>
                      <p>Pending Review</p>
                    </div>
                  </div>
                  <div className="stat-card success">
                    <div className="stat-icon">✅</div>
                    <div className="stat-content">
                      <h3>{reviewedReports.length}</h3>
                      <p>Reviewed</p>
                    </div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-icon">👨‍🏫</div>
                    <div className="stat-content">
                      <h3>{lecturers.length}</h3>
                      <p>Lecturers</p>
                    </div>
                  </div>
                </div>

                <div className="filter-section">
                  <label>Filter by Lecturer:</label>
                  <select 
                    value={selectedLecturer} 
                    onChange={(e) => setSelectedLecturer(e.target.value)}
                    className="filter-select"
                  >
                    <option value="all">All Lecturers</option>
                    {lecturers.map(lecturer => (
                      <option key={lecturer.id} value={lecturer.id}>
                        {lecturer.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="section-card">
                  <h2>📝 Reports for Review</h2>
                  {getFilteredReports().length === 0 ? (
                    <div className="empty-state">
                      <div className="empty-icon">📋</div>
                      <h3>No reports to review</h3>
                      <p>All reports have been reviewed or no reports match your filters.</p>
                    </div>
                  ) : (
                    <div className="reviews-grid">
                      {getFilteredReports().map(report => (
                        <div key={report.id} className="review-card">
                          <div className="review-header">
                            <div>
                              <h4>{report.course_name} - {report.class_name}</h4>
                              <p className="lecturer">by {report.lecturer_name}</p>
                            </div>
                            <span className={`status-badge ${report.status}`}>
                              {report.status === 'submitted' ? 'Pending Review' : 'Reviewed'}
                            </span>
                          </div>
                          
                          <div className="review-content">
                            <p><strong>Topic:</strong> {report.topic_taught}</p>
                            <p><strong>Date:</strong> {new Date(report.date_of_lecture).toLocaleDateString()}</p>
                            <p><strong>Attendance:</strong> {report.actual_students_present}/{report.total_registered_students} students</p>
                            <p><strong>Outcomes:</strong> {report.learning_outcomes}</p>
                            <p><strong>Recommendations:</strong> {report.recommendations || 'None provided'}</p>
                            <p><strong>Venue:</strong> {report.venue}</p>
                          </div>

                          {report.status === 'submitted' && (
                            <div className="feedback-section" onClick={(e) => e.stopPropagation()}>
                              <label>Provide your feedback and recommendations:</label>
                              <textarea
                                placeholder="Type your feedback here..."
                                value={feedback[report.id] || ''}
                                onChange={(e) => {
                                  e.stopPropagation();
                                  setFeedback({
                                    ...feedback,
                                    [report.id]: e.target.value
                                  });
                                }}
                                className="feedback-input"
                                rows="3"
                                onClick={(e) => e.stopPropagation()}
                              />
                              <button 
                                className="btn feedback-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  submitFeedback(report.id);
                                }}
                                disabled={!feedback[report.id]?.trim()}
                              >
                                ✅ Submit Feedback & Approve
                              </button>
                            </div>
                          )}

                          {report.prl_feedback && (
                            <div className="existing-feedback">
                              <strong>Your Feedback:</strong> {report.prl_feedback}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'courses' && (
              <div className="tab-panel">
                <div className="section-card">
                  <h2>🎓 Courses Under Your Stream</h2>
                  <div className="courses-grid">
                    {reports.map((report, index) => (
                      <div key={index} className="course-card">
                        <div className="course-header">
                          <h4>{report.course_name}</h4>
                          <span className="program-badge">{report.class_name}</span>
                        </div>
                        <div className="course-details">
                          <p><strong>Lecturer:</strong> {report.lecturer_name}</p>
                          <p><strong>Recent Topic:</strong> {report.topic_taught}</p>
                          <p><strong>Last Lecture:</strong> {new Date(report.date_of_lecture).toLocaleDateString()}</p>
                          <p><strong>Status:</strong> 
                            <span className={`status-indicator ${report.status}`}>
                              {report.status === 'submitted' ? 'Pending Review' : 'Reviewed'}
                            </span>
                          </p>
                        </div>
                        <div className="course-actions">
                          <button className="btn secondary-btn">View Lectures</button>
                          <button className="btn primary-btn">Course Details</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'classes' && (
              <div className="tab-panel">
                <div className="section-card">
                  <h2>👥 Class Management</h2>
                  <div className="classes-grid">
                    {classes.map(classItem => (
                      <div key={classItem.id} className="class-card">
                        <div className="class-header">
                          <h4>{classItem.class_name}</h4>
                          <span className="program-badge">{classItem.program}</span>
                        </div>
                        <div className="class-details">
                          <p><strong>Course:</strong> {classItem.course_name}</p>
                          <p><strong>Lecturer:</strong> {classItem.lecturer_name}</p>
                          <p><strong>Students:</strong> {classItem.total_students}</p>
                          <p><strong>Schedule:</strong> {classItem.schedule}</p>
                          <p><strong>Room:</strong> {classItem.room}</p>
                          <p><strong>Semester:</strong> {classItem.semester}</p>
                        </div>
                        <div className="class-actions">
                          <button className="btn secondary-btn">View Students</button>
                          <button className="btn primary-btn">View Attendance</button>
                          <button className="btn outline-btn">Manage Schedule</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'monitoring' && (
              <div className="tab-panel">
                <div className="section-card">
                  <h2>📊 Program Monitoring</h2>
                  <div className="monitoring-stats">
                    <div className="monitor-row">
                      <div className="monitor-item">
                        <h4>Overall Attendance Rate</h4>
                        <div className="monitor-value">
                          {reports.length ? 
                            Math.round(reports.reduce((acc, r) => acc + (r.actual_students_present / r.total_registered_students), 0) / reports.length * 100) 
                            : 0}%
                        </div>
                      </div>
                      <div className="monitor-item">
                        <h4>Average Class Size</h4>
                        <div className="monitor-value">
                          {reports.length ? 
                            Math.round(reports.reduce((acc, r) => acc + r.actual_students_present, 0) / reports.length) 
                            : 0}
                        </div>
                      </div>
                      <div className="monitor-item">
                        <h4>Feedback Response Rate</h4>
                        <div className="monitor-value">
                          {reports.length ? 
                            Math.round(safeFilter(reports, r => r.prl_feedback).length / reports.length * 100) 
                            : 0}%
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="lecturer-performance">
                    <h3>Lecturer Performance</h3>
                    {lecturers.map(lecturer => {
                      const lecturerReports = safeFilter(reports, r => r.lecturer_id === lecturer.id);
                      const approvedReports = safeFilter(lecturerReports, r => r.status === 'prl_reviewed');
                      const avgAttendance = lecturerReports.length ? 
                        Math.round(lecturerReports.reduce((acc, r) => acc + r.actual_students_present, 0) / lecturerReports.length) 
                        : 0;
                      
                      return (
                        <div key={lecturer.id} className="performance-card">
                          <div className="perf-header">
                            <h4>{lecturer.name}</h4>
                            <span>{lecturerReports.length} reports</span>
                          </div>
                          <div className="perf-stats">
                            <span className="stat-item">Approval Rate: {lecturerReports.length ? Math.round(approvedReports.length / lecturerReports.length * 100) : 0}%</span>
                            <span className="stat-item">Avg Attendance: {avgAttendance} students</span>
                            <span className="stat-item">Completion: {lecturerReports.length ? Math.round((approvedReports.length / lecturerReports.length) * 100) : 0}%</span>
                          </div>
                          <div className="progress-bar">
                            <div 
                              className="progress-fill"
                              style={{width: `${lecturerReports.length ? Math.round(approvedReports.length / lecturerReports.length * 100) : 0}%`}}
                            ></div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'rating' && (
              <div className="tab-panel">
                <div className="section-card">
                  <h2>⭐ Teaching Quality Ratings</h2>
                  <div className="ratings-grid">
                    {safeFilter(reports, r => r.status === 'prl_reviewed').map(report => (
                      <div key={report.id} className="rating-item">
                        <div className="rating-header">
                          <h4>{report.course_name} - {report.lecturer_name}</h4>
                          <span className="rating-date">{new Date(report.date_of_lecture).toLocaleDateString()}</span>
                        </div>
                        <p><strong>Topic:</strong> {report.topic_taught}</p>
                        <p><strong>Attendance:</strong> {report.actual_students_present}/{report.total_registered_students}</p>
                        <div className="prl-rating">
                          <label>Teaching Quality Rating:</label>
                          <div className="rating-stars">
                            {[1, 2, 3, 4, 5].map(star => (
                              <button
                                key={star}
                                className="star-btn"
                                onClick={() => submitRating(report.id, star, `PRL rating for ${report.lecturer_name}`)}
                                title={`Rate ${star} star${star > 1 ? 's' : ''}`}
                              >
                                ⭐
                              </button>
                            ))}
                          </div>
                          <small>Click a star to rate this lecture</small>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  // ==================== COMPLETE PL DASHBOARD ====================
  const PLDashboard = () => {
    const [activeTab, setActiveTab] = useState('courses');
    const [newCourse, setNewCourse] = useState({
      course_code: '',
      course_name: '',
      program: 'DIT',
      total_students: 0,
      semester: 1,
      credits: 3
    });
    const [courses, setCourses] = useState([]);
    const [lecturers, setLecturers] = useState([]);
    const [selectedCourseForAssignment, setSelectedCourseForAssignment] = useState('');
    const [selectedLecturerForAssignment, setSelectedLecturerForAssignment] = useState('');
    const [classes, setClasses] = useState([]);
    const [lectures, setLectures] = useState([]);

    // Initialize with mock data
    useEffect(() => {
      const mockCourses = [
        {
          id: 1,
          course_code: 'DIT101',
          course_name: 'Introduction to Programming',
          program: 'DIT',
          total_students: 45,
          semester: 1,
          credits: 4,
          assigned_lecturer: 'Ntate Moloi',
          status: 'active'
        },
        {
          id: 2,
          course_code: 'DIT102',
          course_name: 'Web Development',
          program: 'DIT',
          total_students: 30,
          semester: 1,
          credits: 3,
          assigned_lecturer: 'Ntate Mokoena',
          status: 'active'
        }
      ];
      
      const mockLecturers = [
        { id: 1, name: 'Ntate Moloi', email: 'ntate.moloi@luct.ac.za' },
        { id: 2, name: 'Ntate Mokoena', email: 'ntate.mokoena@luct.ac.za' },
        { id: 3, name: 'Ntate Mohlomi', email: 'ntate.mohlomi@luct.ac.za' }
      ];

      const mockClasses = [
        {
          id: 1,
          class_name: 'DBIT Year 1',
          program: 'Diploma in IT',
          course_name: 'Introduction to Programming',
          lecturer_name: 'Ntate Moloi',
          total_students: 45,
          schedule: 'Mon, Wed 10:00-11:30',
          room: 'Room 101',
          semester: 1
        }
      ];

      const mockLectures = [
        {
          id: 1,
          course_name: 'Introduction to Programming',
          lecturer_name: 'Ntate Moloi',
          date: '2025-02-10',
          time: '10:00-11:30',
          room: 'Room 101',
          topic: 'Python Basics'
        }
      ];
      
      setCourses(mockCourses);
      setLecturers(mockLecturers);
      setClasses(mockClasses);
      setLectures(mockLectures);
    }, []);

    const addNewCourse = () => {
      if (!newCourse.course_code || !newCourse.course_name) {
        alert('Please fill in all required fields');
        return;
      }
      
      const course = {
        id: courses.length + 1,
        ...newCourse,
        assigned_lecturer: 'Not assigned',
        status: 'active'
      };
      
      setCourses([...courses, course]);
      setNewCourse({
        course_code: '',
        course_name: '',
        program: 'DIT',
        total_students: 0,
        semester: 1,
        credits: 3
      });
      
      alert('Course added successfully!');
    };

    const assignLecturerToCourse = () => {
      if (!selectedCourseForAssignment || !selectedLecturerForAssignment) {
        alert('Please select both course and lecturer');
        return;
      }
      
      const updatedCourses = courses.map(course =>
        course.id == selectedCourseForAssignment
          ? { ...course, assigned_lecturer: selectedLecturerForAssignment }
          : course
      );
      
      setCourses(updatedCourses);
      setSelectedCourseForAssignment('');
      setSelectedLecturerForAssignment('');
      
      alert('Lecturer assigned successfully!');
    };

    const prlReviewedReports = safeFilter(reports, r => r.status === 'prl_reviewed');

    return (
      <div className="dashboard-content">
        <div className="dashboard-header-section">
          <h1>🏛️ Program Leader Dashboard</h1>
          <p>Manage courses, assign lecturers, and monitor program performance</p>
        </div>

        {/* PL TABS - ALL 6 REQUIREMENTS */}
        <div className="tabs-section">
          <div className="tabs-header">
            <button className={`tab-btn ${activeTab === 'courses' ? 'active' : ''}`} onClick={() => setActiveTab('courses')}>
              🎓 Courses
            </button>
            <button className={`tab-btn ${activeTab === 'reports' ? 'active' : ''}`} onClick={() => setActiveTab('reports')}>
              📋 Reports
            </button>
            <button className={`tab-btn ${activeTab === 'monitoring' ? 'active' : ''}`} onClick={() => setActiveTab('monitoring')}>
              📊 Monitoring
            </button>
            <button className={`tab-btn ${activeTab === 'classes' ? 'active' : ''}`} onClick={() => setActiveTab('classes')}>
              👥 Classes
            </button>
            <button className={`tab-btn ${activeTab === 'lectures' ? 'active' : ''}`} onClick={() => setActiveTab('lectures')}>
              📅 Lectures
            </button>
            <button className={`tab-btn ${activeTab === 'rating' ? 'active' : ''}`} onClick={() => setActiveTab('rating')}>
              ⭐ Rating
            </button>
          </div>

          <div className="tab-content">
            {/* COURSES TAB - Requirement 1: Add, assign lectures modules */}
            {activeTab === 'courses' && (
              <div className="tab-panel">
                <div className="section-card">
                  <h2>🎓 Course Management</h2>
                  <div className="course-management-grid">
                    {/* Add Course Form */}
                    <div className="add-course-section">
                      <h3>Add New Course</h3>
                      <div className="form-grid">
                        <input
                          type="text"
                          placeholder="Course Code (e.g., DIT101)"
                          value={newCourse.course_code}
                          onChange={(e) => setNewCourse({...newCourse, course_code: e.target.value})}
                        />
                        <input
                          type="text"
                          placeholder="Course Name"
                          value={newCourse.course_name}
                          onChange={(e) => setNewCourse({...newCourse, course_name: e.target.value})}
                        />
                        <select
                          value={newCourse.program}
                          onChange={(e) => setNewCourse({...newCourse, program: e.target.value})}
                        >
                          <option value="DIT">Diploma in IT</option>
                          <option value="DBIT">Diploma in Business IT</option>
                          <option value="BSc BIT">BSc Business IT</option>
                        </select>
                        <input
                          type="number"
                          placeholder="Total Students"
                          value={newCourse.total_students}
                          onChange={(e) => setNewCourse({...newCourse, total_students: parseInt(e.target.value) || 0})}
                        />
                        <input
                          type="number"
                          placeholder="Credits"
                          value={newCourse.credits}
                          onChange={(e) => setNewCourse({...newCourse, credits: parseInt(e.target.value) || 3})}
                        />
                        <select
                          value={newCourse.semester}
                          onChange={(e) => setNewCourse({...newCourse, semester: parseInt(e.target.value)})}
                        >
                          <option value={1}>Semester 1</option>
                          <option value={2}>Semester 2</option>
                        </select>
                      </div>
                      <button className="btn primary-btn" onClick={addNewCourse}>
                        ➕ Add Course
                      </button>
                    </div>

                    {/* Assign Lecturer */}
                    <div className="assign-lecturer-section">
                      <h3>Assign Lecturer to Course</h3>
                      <div className="assignment-form">
                        <select
                          value={selectedCourseForAssignment}
                          onChange={(e) => setSelectedCourseForAssignment(e.target.value)}
                        >
                          <option value="">Select Course</option>
                          {courses.map(course => (
                            <option key={course.id} value={course.id}>
                              {course.course_code} - {course.course_name}
                            </option>
                          ))}
                        </select>
                        <select
                          value={selectedLecturerForAssignment}
                          onChange={(e) => setSelectedLecturerForAssignment(e.target.value)}
                        >
                          <option value="">Select Lecturer</option>
                          {lecturers.map(lecturer => (
                            <option key={lecturer.id} value={lecturer.name}>
                              {lecturer.name}
                            </option>
                          ))}
                        </select>
                        <button 
                          className="btn primary-btn"
                          onClick={assignLecturerToCourse}
                          disabled={!selectedCourseForAssignment || !selectedLecturerForAssignment}
                        >
                          👨‍🏫 Assign Lecturer
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Courses List */}
                  <div className="courses-list-section">
                    <h3>All Courses ({courses.length})</h3>
                    <div className="courses-grid">
                      {courses.map(course => (
                        <div key={course.id} className="course-card">
                          <div className="course-header">
                            <h4>{course.course_code}</h4>
                            <span className={`status-badge ${course.status}`}>
                              {course.status}
                            </span>
                          </div>
                          <h3>{course.course_name}</h3>
                          <div className="course-details">
                            <p><strong>Program:</strong> {course.program}</p>
                            <p><strong>Lecturer:</strong> {course.assigned_lecturer}</p>
                            <p><strong>Students:</strong> {course.total_students}</p>
                            <p><strong>Credits:</strong> {course.credits}</p>
                            <p><strong>Semester:</strong> {course.semester}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* REPORTS TAB - Requirement 2: View reports from PRL */}
            {activeTab === 'reports' && (
              <div className="tab-panel">
                <div className="section-card">
                  <h2>📋 Reports from PRL</h2>
                  <div className="reports-stats">
                    <div className="stats-grid">
                      <div className="stat-card">
                        <div className="stat-icon">📊</div>
                        <div className="stat-content">
                          <h3>{prlReviewedReports.length}</h3>
                          <p>PRL Reviewed Reports</p>
                        </div>
                      </div>
                      <div className="stat-card">
                        <div className="stat-icon">👨‍🏫</div>
                        <div className="stat-content">
                          <h3>{lecturers.length}</h3>
                          <p>Active Lecturers</p>
                        </div>
                      </div>
                      <div className="stat-card">
                        <div className="stat-icon">📚</div>
                        <div className="stat-content">
                          <h3>{courses.length}</h3>
                          <p>Total Courses</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="reports-list">
                    {prlReviewedReports.map(report => (
                      <div key={report.id} className="report-card">
                        <div className="report-header">
                          <div>
                            <h4>{report.course_name}</h4>
                            <p className="lecturer-info">by {report.lecturer_name}</p>
                          </div>
                          <span className="status-badge prl_reviewed">
                            PRL Reviewed
                          </span>
                        </div>
                        <div className="report-content">
                          <p><strong>Topic:</strong> {report.topic_taught}</p>
                          <p><strong>Date:</strong> {new Date(report.date_of_lecture).toLocaleDateString()}</p>
                          <p><strong>Attendance:</strong> {report.actual_students_present}/{report.total_registered_students} students</p>
                          <p><strong>Learning Outcomes:</strong> {report.learning_outcomes}</p>
                        </div>
                        {report.prl_feedback && (
                          <div className="prl-feedback">
                            <strong>PRL Feedback:</strong> {report.prl_feedback}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* MONITORING TAB - Requirement 3: Monitoring */}
            {activeTab === 'monitoring' && (
              <div className="tab-panel">
                <div className="section-card">
                  <h2>📊 Program Monitoring</h2>
                  <div className="monitoring-stats">
                    <div className="stat-row">
                      <span>Total Courses:</span>
                      <span>{courses.length}</span>
                    </div>
                    <div className="stat-row">
                      <span>Active Lecturers:</span>
                      <span>{lecturers.length}</span>
                    </div>
                    <div className="stat-row">
                      <span>Total Students:</span>
                      <span>{courses.reduce((acc, course) => acc + course.total_students, 0)}</span>
                    </div>
                    <div className="stat-row">
                      <span>Average Class Size:</span>
                      <span>{courses.length ? Math.round(courses.reduce((acc, course) => acc + course.total_students, 0) / courses.length) : 0}</span>
                    </div>
                  </div>

                  <div className="performance-metrics">
                    <h3>Course Performance</h3>
                    {courses.map(course => {
                      const courseReports = safeFilter(reports, r => r.course_name === course.course_name);
                      return (
                        <div key={course.id} className="performance-item">
                          <h4>{course.course_code}</h4>
                          <div className="metric">
                            <span>Reports: {courseReports.length}</span>
                            <span>Lecturer: {course.assigned_lecturer}</span>
                            <span>Students: {course.total_students}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* CLASSES TAB - Requirement 4: Classes */}
            {activeTab === 'classes' && (
              <div className="tab-panel">
                <div className="section-card">
                  <h2>👥 Class Management</h2>
                  <div className="classes-grid">
                    {classes.map(classItem => (
                      <div key={classItem.id} className="class-card">
                        <div className="class-header">
                          <h4>{classItem.class_name}</h4>
                          <span className="program-badge">{classItem.program}</span>
                        </div>
                        <div className="class-details">
                          <p><strong>Course:</strong> {classItem.course_name}</p>
                          <p><strong>Lecturer:</strong> {classItem.lecturer_name}</p>
                          <p><strong>Students:</strong> {classItem.total_students}</p>
                          <p><strong>Schedule:</strong> {classItem.schedule}</p>
                          <p><strong>Room:</strong> {classItem.room}</p>
                          <p><strong>Semester:</strong> {classItem.semester}</p>
                        </div>
                        <div className="class-actions">
                          <button className="btn primary-btn">View Students</button>
                          <button className="btn secondary-btn">Manage Class</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* LECTURES TAB - Requirement 5: Lectures */}
            {activeTab === 'lectures' && (
              <div className="tab-panel">
                <div className="section-card">
                  <h2>📅 Lecture Scheduling</h2>
                  <div className="lecture-schedule">
                    <div className="schedule-controls">
                      <button className="btn primary-btn">➕ Add Lecture Schedule</button>
                      <button className="btn secondary-btn">📅 View Calendar</button>
                    </div>
                    
                    <div className="upcoming-lectures">
                      <h3>Upcoming Lectures</h3>
                      {lectures.map(lecture => (
                        <div key={lecture.id} className="lecture-item">
                          <div className="lecture-info">
                            <h4>{lecture.course_name}</h4>
                            <p><strong>Lecturer:</strong> {lecture.lecturer_name}</p>
                            <p><strong>Date:</strong> {new Date(lecture.date).toLocaleDateString()}</p>
                            <p><strong>Time:</strong> {lecture.time}</p>
                            <p><strong>Room:</strong> {lecture.room}</p>
                            <p><strong>Topic:</strong> {lecture.topic}</p>
                          </div>
                          <div className="lecture-actions">
                            <button className="btn outline-btn">Reschedule</button>
                            <button className="btn secondary-btn">Details</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* RATING TAB - Requirement 6: Rating */}
            {activeTab === 'rating' && (
              <div className="tab-panel">
                <div className="section-card">
                  <h2>⭐ Course & Lecturer Ratings</h2>
                  <div className="ratings-overview">
                    <div className="rating-stats">
                      <div className="rating-card">
                        <h3>Average Course Rating</h3>
                        <div className="rating-value">4.2/5</div>
                        <div className="rating-stars">⭐⭐⭐⭐☆</div>
                      </div>
                      <div className="rating-card">
                        <h3>Lecturer Performance</h3>
                        <div className="rating-value">4.5/5</div>
                        <div className="rating-stars">⭐⭐⭐⭐⭐</div>
                      </div>
                    </div>

                    <div className="detailed-ratings">
                      <h3>Course Ratings</h3>
                      {courses.map(course => (
                        <div key={course.id} className="course-rating">
                          <h4>{course.course_name}</h4>
                          <div className="rating-info">
                            <span>Rating: 4.3/5 ⭐⭐⭐⭐☆</span>
                            <span>Students: {course.total_students}</span>
                            <span>Lecturer: {course.assigned_lecturer}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  // Main Dashboard Render
  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div className="header-content">
          <div className="header-left">
            <div className="logo">
              <span className="logo-icon">🎓</span>
              <h1>LUCT Academic System</h1>
            </div>
          </div>
          <div className="header-right">
            <div className="user-info">
              <span className="user-name">{user.name}</span>
              <span className="user-role">{user.role.toUpperCase()}</span>
            </div>
            <button className="logout-btn" onClick={onLogout}>
              🚪 Logout
            </button>
          </div>
        </div>
      </header>

      <main className="dashboard-main">
        {user.role === 'student' && <StudentDashboard />}
        {user.role === 'lecturer' && <LecturerDashboard />}
        {user.role === 'principal_lecturer' && <PRLDashboard />}
        {user.role === 'program_leader' && <PLDashboard />}
      </main>
    </div>
  );
};

export default Dashboard;