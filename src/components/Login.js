import React, { useState } from "react";
import "./Login.css";

const Login = ({ onLogin }) => {
  const [credentials, setCredentials] = useState({
    email: "",
    password: "",
    userType: "faculty"
  });
  const [isRegistering, setIsRegistering] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [accessCode, setAccessCode] = useState("");
  const [showAccessModal, setShowAccessModal] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState(null);

  // Student registration state
  const [studentRegistration, setStudentRegistration] = useState({
    fullName: "",
    studentId: "",
    program: "DIT",
    email: "",
    password: "",
    confirmPassword: ""
  });

  const handleChange = (field, value) => {
    setCredentials(prev => ({
      ...prev,
      [field]: value
    }));
    setError("");
  };

  const handleStudentRegisterChange = (field, value) => {
    setStudentRegistration(prev => ({
      ...prev,
      [field]: value
    }));
    setError("");
  };

  const validateRegistration = () => {
    if (!studentRegistration.fullName || !studentRegistration.studentId || 
        !studentRegistration.email || !studentRegistration.password) {
      setError("Please fill in all required fields");
      return false;
    }
    if (studentRegistration.password !== studentRegistration.confirmPassword) {
      setError("Passwords do not match");
      return false;
    }
    if (studentRegistration.password.length < 6) {
      setError("Password must be at least 6 characters");
      return false;
    }
    return true;
  };

  // Secure quick access handler
  const handleSecureQuickAccess = (account) => {
    setSelectedAccount(account);
    setShowAccessModal(true);
    setError("");
    setAccessCode(""); // Clear previous code
  };

  // Verify access code with enhanced security
  const verifyAccessCode = async () => {
    if (!accessCode || accessCode.length !== 6) {
      setError("Please enter a valid 6-character access code");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("http://localhost:5000/api/auth/secure-quick-access", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          accessCode: accessCode.toUpperCase(),
          userType: credentials.userType
        }),
      });

      const data = await res.json();
      
      if (res.ok && data.success) {
        // Security successful - store tokens and login
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
        localStorage.setItem("lastSecureAccess", new Date().toISOString());
        
        setShowAccessModal(false);
        setAccessCode("");
        onLogin(data.user);
        
        console.log("🔐 Secure access granted via code:", accessCode);
      } else {
        setError(data.message || "Access denied: Invalid security code");
      }
    } catch (err) {
      console.error("Security access error:", err);
      setError("Security service unavailable. Please try manual login.");
    }
    setLoading(false);
  };

  // Enhanced student registration with security
  const handleStudentRegister = async (e) => {
    e.preventDefault();
    if (!validateRegistration()) return;

    setLoading(true);
    setError("");
    try {
      const res = await fetch("http://localhost:5000/api/auth/student-register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(studentRegistration),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
        onLogin(data.user);
      } else {
        setError(data.message || "Registration failed - security check");
      }
    } catch (err) {
      setError("Security verification failed. Please check connection.");
    }
    setLoading(false);
  };

  // Enhanced login with security headers
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    
    if (!credentials.email || !credentials.password) {
      setError("Please fill in all security fields");
      return;
    }

    setLoading(true);
    try {
      const endpoint = credentials.userType === "student" 
        ? "/api/auth/student-login" 
        : "/api/auth/login";
      
      const body = credentials.userType === "student"
        ? { studentId: credentials.email, password: credentials.password }
        : { email: credentials.email, password: credentials.password };

      const res = await fetch(`http://localhost:5000${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Security-Level": "standard-auth"
        },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
        onLogin(data.user);
      } else {
        setError(data.message || "Authentication failed - security check");
      }
    } catch (err) {
      setError("Security service unavailable. Please try again.");
    }
    setLoading(false);
  };

  return (
    <div className="login-container">
      {/* Animated Background */}
      <div className="animated-bg">
        <div className="floating-shapes">
          <div className="shape shape-1"></div>
          <div className="shape shape-2"></div>
          <div className="shape shape-3"></div>
          <div className="shape shape-4"></div>
        </div>
      </div>

      <div className="login-glass">
        {/* Header */}
        <div className="login-header">
          <div className="logo-container">
            <div className="logo-graphic">
              <div className="logo-icon">🎓</div>
              <div className="logo-rings">
                <div className="ring ring-1"></div>
                <div className="ring ring-2"></div>
                <div className="ring ring-3"></div>
              </div>
            </div>
            <div className="logo-text">
              <h1>LUCT</h1>
              <p>Academic Intelligence Platform</p>
            </div>
          </div>
        </div>

        {/* Security Status Banner */}
        <div className="security-status">
          <span className="security-badge">🔒 SECURE</span>
          <span>All access requires verification</span>
        </div>

        {/* User Type Toggle */}
        <div className="user-type-toggle">
          <button
            className={`toggle-btn ${credentials.userType === "faculty" ? "active" : ""}`}
            onClick={() => {
              handleChange("userType", "faculty");
              setIsRegistering(false);
            }}
          >
            <span className="toggle-icon">👨‍🏫</span>
            Faculty Staff
          </button>
          <button
            className={`toggle-btn ${credentials.userType === "student" ? "active" : ""}`}
            onClick={() => handleChange("userType", "student")}
          >
            <span className="toggle-icon">🎓</span>
            Student
          </button>
        </div>

        {/* Student Registration Toggle */}
        {credentials.userType === "student" && (
          <div className="registration-toggle">
            <button
              className={`reg-toggle-btn ${!isRegistering ? "active" : ""}`}
              onClick={() => setIsRegistering(false)}
            >
              Sign In
            </button>
            <button
              className={`reg-toggle-btn ${isRegistering ? "active" : ""}`}
              onClick={() => setIsRegistering(true)}
            >
              Create Account
            </button>
          </div>
        )}

        {/* Login Form */}
        {!isRegistering ? (
          <form onSubmit={handleSubmit} className="login-form">
            {error && (
              <div className="error-message">
                <span className="error-icon">⚠️</span>
                {error}
              </div>
            )}

            <div className="input-group">
              <label htmlFor="email">
                {credentials.userType === "student" ? "Student ID" : "Email Address"}
              </label>
              <div className="input-container">
                <span className="input-icon">
                  {credentials.userType === "student" ? "🎓" : "📧"}
                </span>
                <input
                  id="email"
                  type="text"
                  value={credentials.email}
                  onChange={(e) => handleChange("email", e.target.value)}
                  placeholder={
                    credentials.userType === "student" 
                      ? "Enter your student ID" 
                      : "Enter your email address"
                  }
                  className="modern-input"
                />
              </div>
            </div>

            <div className="input-group">
              <label htmlFor="password">Password</label>
              <div className="input-container">
                <span className="input-icon">🔒</span>
                <input
                  id="password"
                  type="password"
                  value={credentials.password}
                  onChange={(e) => handleChange("password", e.target.value)}
                  placeholder="Enter your password"
                  className="modern-input"
                />
              </div>
            </div>

            <button 
              type="submit" 
              className={`login-btn ${loading ? "loading" : ""}`}
              disabled={loading}
            >
              {loading ? (
                <>
                  <div className="btn-spinner"></div>
                  Verifying Credentials...
                </>
              ) : (
                "Secure Access"
              )}
            </button>
          </form>
        ) : (
          /* Student Registration Form */
          <form onSubmit={handleStudentRegister} className="login-form">
            {error && (
              <div className="error-message">
                <span className="error-icon">⚠️</span>
                {error}
              </div>
            )}

            <div className="input-row">
              <div className="input-group">
                <label>Full Name</label>
                <div className="input-container">
                  <span className="input-icon">👤</span>
                  <input
                    type="text"
                    value={studentRegistration.fullName}
                    onChange={(e) => handleStudentRegisterChange("fullName", e.target.value)}
                    placeholder="Enter your full name"
                    className="modern-input"
                  />
                </div>
              </div>

              <div className="input-group">
                <label>Student ID</label>
                <div className="input-container">
                  <span className="input-icon">🎓</span>
                  <input
                    type="text"
                    value={studentRegistration.studentId}
                    onChange={(e) => handleStudentRegisterChange("studentId", e.target.value)}
                    placeholder="901017118"
                    className="modern-input"
                  />
                </div>
              </div>
            </div>

            <div className="input-group">
              <label>Program</label>
              <div className="input-container">
                <span className="input-icon">📚</span>
                <select
                  value={studentRegistration.program}
                  onChange={(e) => handleStudentRegisterChange("program", e.target.value)}
                  className="modern-input"
                >
                  <option value="DIT">Diploma in Information Technology</option>
                  <option value="DBIT">Diploma in Business Information Technology</option>
                  <option value="BSc BIT">BSc in Business Information Technology</option>
                </select>
              </div>
            </div>

            <div className="input-group">
              <label>Email</label>
              <div className="input-container">
                <span className="input-icon">📧</span>
                <input
                  type="email"
                  value={studentRegistration.email}
                  onChange={(e) => handleStudentRegisterChange("email", e.target.value)}
                  placeholder="student@luct.ac.za"
                  className="modern-input"
                />
              </div>
            </div>

            <div className="input-row">
              <div className="input-group">
                <label>Password</label>
                <div className="input-container">
                  <span className="input-icon">🔒</span>
                  <input
                    type="password"
                    value={studentRegistration.password}
                    onChange={(e) => handleStudentRegisterChange("password", e.target.value)}
                    placeholder="Create secure password"
                    className="modern-input"
                  />
                </div>
              </div>

              <div className="input-group">
                <label>Confirm Password</label>
                <div className="input-container">
                  <span className="input-icon">✅</span>
                  <input
                    type="password"
                    value={studentRegistration.confirmPassword}
                    onChange={(e) => handleStudentRegisterChange("confirmPassword", e.target.value)}
                    placeholder="Confirm secure password"
                    className="modern-input"
                  />
                </div>
              </div>
            </div>

            <button 
              type="submit" 
              className={`login-btn ${loading ? "loading" : ""}`}
              disabled={loading}
            >
              {loading ? (
                <>
                  <div className="btn-spinner"></div>
                  Security Verification...
                </>
              ) : (
                "Create Secure Account"
              )}
            </button>
          </form>
        )}

        {/* Secure Quick Access Section */}
        <div className="quick-access">
          <div className="section-label">
            <span>Secure Demo Access</span>
            <div className="divider"></div>
          </div>
          
          <div className="security-notice">
            <span className="security-icon">🛡️</span>
            <small>Enhanced security verification required for demo access</small>
          </div>
          
          <div className="quick-buttons">
            {credentials.userType === "faculty" ? (
              <>
                <button 
                  onClick={() => handleSecureQuickAccess({
                    name: "Lecturer Account",
                    type: "lecturer",
                    description: "Full reporting access",
                    accessHint: "Use code: LECT01"
                  })}
                  className="quick-btn lecturer secure"
                >
                  <span className="quick-icon">👨‍🏫</span>
                  <div className="quick-info">
                    <strong>Lecturer Account</strong>
                    <small>Full reporting access</small>
                  </div>
                  <span className="security-badge">🛡️</span>
                </button>
                
                <button 
                  onClick={() => handleSecureQuickAccess({
                    name: "PRL Account", 
                    type: "prl",
                    description: "Review & feedback",
                    accessHint: "Use code: PRL001"
                  })}
                  className="quick-btn prl secure"
                >
                  <span className="quick-icon">📚</span>
                  <div className="quick-info">
                    <strong>PRL Account</strong>
                    <small>Review & feedback</small>
                  </div>
                  <span className="security-badge">🛡️</span>
                </button>
                
                <button 
                  onClick={() => handleSecureQuickAccess({
                    name: "Program Leader",
                    type: "pl", 
                    description: "Management access",
                    accessHint: "Use code: PL0012"
                  })}
                  className="quick-btn pl secure"
                >
                  <span className="quick-icon">🏛️</span>
                  <div className="quick-info">
                    <strong>Program Leader</strong>
                    <small>Management access</small>
                  </div>
                  <span className="security-badge">🛡️</span>
                </button>
              </>
            ) : !isRegistering && (
              <>
                <button 
                  onClick={() => handleSecureQuickAccess({
                    name: "Tiotiiso Moloi",
                    type: "student",
                    description: "ID: 901017118 • DIT",
                    accessHint: "Use code: STU001"
                  })}
                  className="quick-btn student secure"
                >
                  <span className="quick-icon">👨‍🎓</span>
                  <div className="quick-info">
                    <strong>Tiotiiso Moloi</strong>
                    <small>ID: 901017118 • DIT</small>
                  </div>
                  <span className="security-badge">🛡️</span>
                </button>
                
                <button 
                  onClick={() => handleSecureQuickAccess({
                    name: "Matseliso Mokoena",
                    type: "student",
                    description: "ID: 901017119 • DIT",
                    accessHint: "Use code: STU002"
                  })}
                  className="quick-btn student secure"
                >
                  <span className="quick-icon">👩‍🎓</span>
                  <div className="quick-info">
                    <strong>Matseliso Mokoena</strong>
                    <small>ID: 901017119 • DIT</small>
                  </div>
                  <span className="security-badge">🛡️</span>
                </button>

                <button 
                  onClick={() => handleSecureQuickAccess({
                    name: "Lebohang Mohlomi",
                    type: "student",
                    description: "ID: 901017120 • DBIT",
                    accessHint: "Use code: STU003"
                  })}
                  className="quick-btn student secure"
                >
                  <span className="quick-icon">👨‍🎓</span>
                  <div className="quick-info">
                    <strong>Lebohang Mohlomi</strong>
                    <small>ID: 901017120 • DBIT</small>
                  </div>
                  <span className="security-badge">🛡️</span>
                </button>

                <button 
                  onClick={() => handleSecureQuickAccess({
                    name: "Thabang Shoai",
                    type: "student",
                    description: "ID: 901017121 • BSc BIT",
                    accessHint: "Use code: STU004"
                  })}
                  className="quick-btn student secure"
                >
                  <span className="quick-icon">👩‍🎓</span>
                  <div className="quick-info">
                    <strong>Thabang Shoai</strong>
                    <small>ID: 901017121 • BSc BIT</small>
                  </div>
                  <span className="security-badge">🛡️</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="login-footer">
          <p>LUCT University • Faculty of Information Communication Technology</p>
          <small>Secure Academic Intelligence Platform v2.0 • Enhanced Security</small>
        </div>
      </div>

      {/* Enhanced Security Verification Modal */}
      {showAccessModal && (
        <div className="security-modal-overlay">
          <div className="security-modal enhanced">
            <div className="modal-header">
              <div className="security-title">
                <span className="shield-icon">🛡️</span>
                <h3>Enhanced Security Verification</h3>
              </div>
              <button 
                onClick={() => {
                  setShowAccessModal(false);
                  setAccessCode("");
                }} 
                className="close-btn secure"
              >
                ×
              </button>
            </div>
            
            <div className="modal-body">
              <div className="access-warning enhanced">
                <span className="warning-icon">🔐</span>
                <div>
                  <p><strong>Enhanced Security Required</strong></p>
                  <p>Demo access requires 6-character security code verification</p>
                </div>
              </div>
              
              <div className="account-info secure">
                <strong>{selectedAccount?.name}</strong>
                <small>{selectedAccount?.description}</small>
                <div className="access-hint">
                  <small>{selectedAccount?.accessHint}</small>
                </div>
              </div>
              
              <div className="access-code-input enhanced">
                <label>
                  <span className="lock-icon">🔒</span>
                  Enter 6-Character Security Code
                </label>
                <input
                  type="text"
                  value={accessCode}
                  onChange={(e) => {
                    // Auto-uppercase and limit to 6 characters
                    const value = e.target.value.toUpperCase().slice(0, 6);
                    setAccessCode(value);
                    setError("");
                  }}
                  placeholder="XXXXXX"
                  maxLength={6}
                  className="code-input secure"
                  autoFocus
                />
                <div className="security-instructions">
                  <small>• Codes are case-insensitive</small>
                  <small>• 6 characters required</small>
                  <small>• Attempts are logged for security</small>
                </div>
              </div>
              
              {error && (
                <div className="error-message enhanced">
                  <span className="error-icon">🚫</span>
                  <span>{error}</span>
                </div>
              )}
            </div>
            
            <div className="modal-footer enhanced">
              <button
                onClick={() => {
                  setShowAccessModal(false);
                  setAccessCode("");
                }}
                className="cancel-btn secure"
              >
                Cancel Access
              </button>
              <button
                onClick={verifyAccessCode}
                disabled={loading || accessCode.length !== 6}
                className={`verify-btn enhanced ${loading ? "loading" : ""}`}
              >
                {loading ? (
                  <>
                    <div className="btn-spinner secure"></div>
                    Security Verification...
                  </>
                ) : (
                  <>
                    <span className="verify-icon">✅</span>
                    Verify & Grant Access
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Login;