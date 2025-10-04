import React, { useState, useEffect } from "react";
import "./Reportform.css"; // We'll create this CSS file

const ReportForm = ({ user, onBack, onReportSubmitted }) => {
  const [formData, setFormData] = useState({
    faculty_name: "Faculty of Information Communication Technology", // Pre-filled as per assignment
    class_name: "",
    week_of_reporting: "",
    date_of_lecture: "",
    course_id: "", // Changed to course_id for backend
    actual_students_present: "",
    venue: "",
    scheduled_time: "",
    topic_taught: "",
    learning_outcomes: "",
    recommendations: ""
  });

  const [courses, setCourses] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const API_BASE = "http://localhost:5000/api";

  useEffect(() => {
    loadCourses();
    loadClasses();
  }, []);

  const loadCourses = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_BASE}/courses`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      if (res.ok) {
        const data = await res.json();
        setCourses(data);
      }
    } catch (err) {
      console.error("Error loading courses:", err);
    }
  };

  const loadClasses = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_BASE}/classes`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      if (res.ok) {
        const data = await res.json();
        setClasses(data);
      } else {
        // If classes endpoint doesn't exist, create default classes
        setClasses([
          { id: 1, class_name: "DIT Year 1" },
          { id: 2, class_name: "DIT Year 2" },
          { id: 3, class_name: "DBIT Year 1" },
          { id: 4, class_name: "DBIT Year 2" },
          { id: 5, class_name: "BSc BIT Year 1" },
          { id: 6, class_name: "BSc BIT Year 2" },
          { id: 7, class_name: "BSc BIT Year 3" }
        ]);
      }
    } catch (err) {
      console.error("Error loading classes:", err);
      // Fallback classes
      setClasses([
        { id: 1, class_name: "DIT Year 1" },
        { id: 2, class_name: "DIT Year 2" },
        { id: 3, class_name: "DBIT Year 1" },
        { id: 4, class_name: "DBIT Year 2" },
        { id: 5, class_name: "BSc BIT Year 1" },
        { id: 6, class_name: "BSc BIT Year 2" },
        { id: 7, class_name: "BSc BIT Year 3" }
      ]);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    // Auto-fill total students when course is selected
    if (name === "course_id") {
      const selectedCourse = courses.find(course => course.id == value);
      if (selectedCourse) {
        // The backend will handle total_registered_students automatically
        console.log("Selected course:", selectedCourse);
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    // Validation
    if (formData.actual_students_present < 1) {
      setError("Actual students present must be at least 1");
      setLoading(false);
      return;
    }

    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_BASE}/reports`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...formData,
          lecturer_name: user.name // Automatically include lecturer's name
        }),
      });

      const data = await res.json();

      if (res.ok) {
        alert("✅ Report submitted successfully!");
        if (onReportSubmitted) {
          onReportSubmitted(data.report);
        }
        // Reset form
        setFormData({
          faculty_name: "Faculty of Information Communication Technology",
          class_name: "",
          week_of_reporting: "",
          date_of_lecture: "",
          course_id: "",
          actual_students_present: "",
          venue: "",
          scheduled_time: "",
          topic_taught: "",
          learning_outcomes: "",
          recommendations: ""
        });
      } else {
        setError(data.error || data.message || "Failed to submit report");
      }
    } catch (err) {
      setError("Network error. Please try again.");
      console.error("Submit error:", err);
    }
    setLoading(false);
  };

  // Assignment-specific programs
  const assignmentPrograms = [
    "Diploma in Information Technology",
    "Diploma in Business Information Technology", 
    "Bsc Degree in Business Information Technology"
  ];

  return (
    <div className="report-form-container">
      <div className="form-header">
        <div className="header-content">
          <h1>
            <span className="header-icon">📝</span>
            Lecturer Reporting Form
          </h1>
          <p className="subtitle">Submit your academic teaching report as required by LUCT</p>
        </div>
        <button className="back-btn" onClick={onBack}>
          <span className="btn-icon">←</span> Back to Dashboard
        </button>
      </div>

      {error && (
        <div className="error-message">
          <span className="error-icon">⚠️</span>
          {error}
        </div>
      )}

      <div className="form-card">
        <form onSubmit={handleSubmit}>
          {/* Basic Information Section */}
          <div className="form-section">
            <h3 className="section-title">
              <span className="section-icon">📋</span>
              Basic Information
            </h3>
            
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Faculty Name *</label>
                <input
                  type="text"
                  className="form-input"
                  name="faculty_name"
                  value={formData.faculty_name}
                  onChange={handleChange}
                  required
                  readOnly
                />
                <div className="form-note">Pre-filled as per assignment requirements</div>
              </div>

              <div className="form-group">
                <label className="form-label">Class Name *</label>
                <select
                  className="form-select"
                  name="class_name"
                  value={formData.class_name}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select Class</option>
                  {classes.map((classItem) => (
                    <option key={classItem.id} value={classItem.class_name}>
                      {classItem.class_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Week of Reporting *</label>
                <select
                  className="form-select"
                  name="week_of_reporting"
                  value={formData.week_of_reporting}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select Week</option>
                  <option value="Week 1">Week 1</option>
                  <option value="Week 2">Week 2</option>
                  <option value="Week 3">Week 3</option>
                  <option value="Week 4">Week 4</option>
                  <option value="Week 5">Week 5</option>
                  <option value="Week 6">Week 6</option>
                  <option value="Week 7">Week 7</option>
                  <option value="Week 8">Week 8</option>
                  <option value="Week 9">Week 9</option>
                  <option value="Week 10">Week 10</option>
                  <option value="Week 11">Week 11</option>
                  <option value="Week 12">Week 12</option>
                  <option value="Week 13">Week 13</option>
                  <option value="Week 14">Week 14</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Date of Lecture *</label>
                <input
                  type="date"
                  className="form-input"
                  name="date_of_lecture"
                  value={formData.date_of_lecture}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
          </div>

          {/* Course Information Section */}
          <div className="form-section">
            <h3 className="section-title">
              <span className="section-icon">🎓</span>
              Course Information
            </h3>
            
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Course *</label>
                <select
                  className="form-select"
                  name="course_id"
                  value={formData.course_id}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select Course</option>
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.course_code} - {course.course_name}
                    </option>
                  ))}
                </select>
                <div className="form-note">Course Name and Code auto-selected</div>
              </div>

              <div className="form-group">
                <label className="form-label">Lecturer's Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={user?.name || ""}
                  readOnly
                />
                <div className="form-note">Auto-filled from your account</div>
              </div>

              <div className="form-group">
                <label className="form-label">Venue of the Class *</label>
                <input
                  type="text"
                  className="form-input"
                  name="venue"
                  value={formData.venue}
                  onChange={handleChange}
                  placeholder="e.g., ICT Lab 1, Room 201, Main Hall"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Scheduled Lecture Time *</label>
                <input
                  type="text"
                  className="form-input"
                  name="scheduled_time"
                  value={formData.scheduled_time}
                  onChange={handleChange}
                  placeholder="e.g., 08:00-10:00, 14:00-16:00"
                  required
                />
              </div>
            </div>
          </div>

          {/* Attendance Information */}
          <div className="form-section">
            <h3 className="section-title">
              <span className="section-icon">👥</span>
              Attendance Information
            </h3>
            
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Actual Number of Students Present *</label>
                <input
                  type="number"
                  className="form-input"
                  name="actual_students_present"
                  value={formData.actual_students_present}
                  onChange={handleChange}
                  min="1"
                  max="200"
                  placeholder="Enter number of students present"
                  required
                />
                <div className="form-note">Total registered students will be auto-filled from course data</div>
              </div>
            </div>
          </div>

          {/* Academic Content */}
          <div className="form-section">
            <h3 className="section-title">
              <span className="section-icon">📚</span>
              Academic Content
            </h3>
            
            <div className="form-grid-full">
              <div className="form-group">
                <label className="form-label">Topic Taught *</label>
                <textarea
                  className="form-textarea"
                  name="topic_taught"
                  value={formData.topic_taught}
                  onChange={handleChange}
                  rows="3"
                  placeholder="Describe the main topic covered in this lecture..."
                  required
                ></textarea>
              </div>

              <div className="form-group">
                <label className="form-label">Learning Outcomes of the Topic *</label>
                <textarea
                  className="form-textarea"
                  name="learning_outcomes"
                  value={formData.learning_outcomes}
                  onChange={handleChange}
                  rows="3"
                  placeholder="What should students be able to do/understand after this lecture?"
                  required
                ></textarea>
              </div>

              <div className="form-group">
                <label className="form-label">Lecturer's Recommendations</label>
                <textarea
                  className="form-textarea"
                  name="recommendations"
                  value={formData.recommendations}
                  onChange={handleChange}
                  rows="3"
                  placeholder="Any recommendations for improvement, student support, or follow-up activities..."
                ></textarea>
              </div>
            </div>
          </div>

          {/* Submit Section */}
          <div className="form-actions">
            <button 
              type="button" 
              className="cancel-btn" 
              onClick={onBack}
              disabled={loading}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="submit-btn" 
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="spinner"></span>
                  Submitting Report...
                </>
              ) : (
                <>
                  <span className="btn-icon">✓</span>
                  Submit Report to PRL
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ReportForm;