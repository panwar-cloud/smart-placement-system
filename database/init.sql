-- Smart Placement Management System Database Schema
CREATE DATABASE IF NOT EXISTS placement_db;
USE placement_db;

-- 1. Drop existing tables if they exist to start fresh
DROP TABLE IF EXISTS audit_logs;
DROP TABLE IF EXISTS interviews;
DROP TABLE IF EXISTS applications;
DROP TABLE IF EXISTS jobs;
DROP TABLE IF EXISTS student_profiles;
DROP TABLE IF EXISTS company_profiles;
DROP TABLE IF EXISTS users;

-- 2. Drop existing views and procedures/triggers
DROP VIEW IF EXISTS placement_analytics_view;
DROP VIEW IF EXISTS student_eligible_jobs_view;
DROP PROCEDURE IF EXISTS GetStudentRankings;
DROP PROCEDURE IF EXISTS ApplyForJob;

-- 3. Create Users Table
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL, -- bcrypt hashed
  role ENUM('student', 'company', 'admin') NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 4. Create Student Profiles Table
CREATE TABLE student_profiles (
  user_id INT PRIMARY KEY,
  cgpa DECIMAL(3,2) NOT NULL,
  skills TEXT, -- comma-separated
  branch VARCHAR(100) NOT NULL,
  graduation_year INT NOT NULL,
  resume_url VARCHAR(255),
  status ENUM('unplaced', 'placed') DEFAULT 'unplaced',
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 5. Create Company Profiles Table
CREATE TABLE company_profiles (
  user_id INT PRIMARY KEY,
  website VARCHAR(255),
  industry VARCHAR(100),
  description TEXT,
  location VARCHAR(100),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 6. Create Jobs Table
CREATE TABLE jobs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  company_id INT NOT NULL,
  title VARCHAR(100) NOT NULL,
  description TEXT,
  min_cgpa DECIMAL(3,2) DEFAULT 0.00,
  required_skills TEXT, -- comma-separated
  package_lpa DECIMAL(5,2) NOT NULL,
  location VARCHAR(100),
  deadline DATE NOT NULL,
  status ENUM('open', 'closed') DEFAULT 'open',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (company_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 7. Create Applications Table
CREATE TABLE applications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  job_id INT NOT NULL,
  status ENUM('applied', 'shortlisted', 'interview_scheduled', 'offered', 'rejected') DEFAULT 'applied',
  applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
  UNIQUE KEY unique_application (student_id, job_id)
) ENGINE=InnoDB;

-- 8. Create Interviews Table
CREATE TABLE interviews (
  id INT AUTO_INCREMENT PRIMARY KEY,
  application_id INT NOT NULL,
  interview_date DATETIME NOT NULL,
  location_or_link VARCHAR(255) NOT NULL,
  status ENUM('scheduled', 'completed', 'cancelled') DEFAULT 'scheduled',
  feedback TEXT,
  FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 9. Create Audit Logs Table
CREATE TABLE audit_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  event_type VARCHAR(100) NOT NULL,
  details TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- ADBMS Concept 1: Indexing
-- ---------------------------------------------------------
CREATE INDEX idx_student_cgpa ON student_profiles(cgpa);
CREATE INDEX idx_jobs_deadline ON jobs(deadline);
CREATE INDEX idx_applications_student_job ON applications(student_id, job_id);

-- ---------------------------------------------------------
-- ADBMS Concept 2: Views
-- ---------------------------------------------------------

-- View for overall placement statistics
CREATE VIEW placement_analytics_view AS
SELECT 
  (SELECT COUNT(*) FROM student_profiles) AS total_students,
  (SELECT COUNT(*) FROM student_profiles WHERE status = 'placed') AS placed_students,
  COALESCE(ROUND(((SELECT COUNT(*) FROM student_profiles WHERE status = 'placed') / NULLIF((SELECT COUNT(*) FROM student_profiles), 0)) * 100, 2), 0.00) AS placement_percentage,
  (SELECT COUNT(*) FROM users WHERE role = 'company') AS registered_companies,
  (SELECT COUNT(*) FROM jobs) AS total_jobs_posted,
  COALESCE(ROUND(AVG(j.package_lpa), 2), 0.00) AS average_package_lpa,
  COALESCE(MAX(j.package_lpa), 0.00) AS max_package_lpa
FROM (SELECT 1) dummy
LEFT JOIN jobs j ON 1=1
GROUP BY dummy.1;

-- View for dynamically showing open jobs eligible for a student based on CGPA and deadline
CREATE VIEW student_eligible_jobs_view AS
SELECT 
  s.user_id AS student_id,
  u.name AS student_name,
  s.cgpa AS student_cgpa,
  j.id AS job_id,
  j.title AS job_title,
  j.package_lpa,
  j.min_cgpa AS job_min_cgpa,
  c.name AS company_name,
  j.deadline
FROM student_profiles s
JOIN users u ON s.user_id = u.id
CROSS JOIN jobs j
JOIN users c ON j.company_id = c.id
WHERE j.status = 'open' 
  AND s.cgpa >= j.min_cgpa 
  AND j.deadline >= CURDATE();

-- ---------------------------------------------------------
-- ADBMS Concept 3: Stored Procedures (including Window Functions & Transactions)
-- ---------------------------------------------------------

-- Procedure with Window Functions: Rank students by CGPA
DELIMITER //
CREATE PROCEDURE GetStudentRankings(IN p_branch VARCHAR(100))
BEGIN
  IF p_branch = 'ALL' THEN
    SELECT 
      u.name,
      s.branch,
      s.cgpa,
      s.status,
      DENSE_RANK() OVER (ORDER BY s.cgpa DESC) as overall_rank
    FROM student_profiles s
    JOIN users u ON s.user_id = u.id;
  ELSE
    SELECT 
      u.name,
      s.branch,
      s.cgpa,
      s.status,
      DENSE_RANK() OVER (ORDER BY s.cgpa DESC) as branch_rank
    FROM student_profiles s
    JOIN users u ON s.user_id = u.id
    WHERE s.branch = p_branch;
  END IF;
END //
DELIMITER ;

-- Procedure using Transactions: Apply to a job and check eligibility safely
DELIMITER //
CREATE PROCEDURE ApplyForJob(
  IN p_student_id INT, 
  IN p_job_id INT, 
  OUT p_success INT, 
  OUT p_message VARCHAR(255)
)
BEGIN
  DECLARE v_cgpa DECIMAL(3,2);
  DECLARE v_min_cgpa DECIMAL(3,2);
  DECLARE v_deadline DATE;
  DECLARE v_status VARCHAR(20);
  DECLARE v_already_applied INT;
  
  -- Handlers for database errors
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SET p_success = 0;
    SET p_message = 'Database error: Transaction rolled back.';
  END;

  START TRANSACTION;

  -- Check if already applied
  SELECT COUNT(*) INTO v_already_applied 
  FROM applications 
  WHERE student_id = p_student_id AND job_id = p_job_id;

  IF v_already_applied > 0 THEN
    SET p_success = 0;
    SET p_message = 'Error: You have already applied for this job.';
    ROLLBACK;
  ELSE
    -- Get student cgpa
    SELECT cgpa INTO v_cgpa FROM student_profiles WHERE user_id = p_student_id;
    
    -- Get job min cgpa and deadline
    SELECT min_cgpa, deadline, status INTO v_min_cgpa, v_deadline, v_status 
    FROM jobs WHERE id = p_job_id;

    IF v_cgpa IS NULL THEN
      SET p_success = 0;
      SET p_message = 'Error: Student profile not found.';
      ROLLBACK;
    ELSEIF v_min_cgpa IS NULL THEN
      SET p_success = 0;
      SET p_message = 'Error: Job not found.';
      ROLLBACK;
    ELSEIF v_status != 'open' THEN
      SET p_success = 0;
      SET p_message = 'Error: Job posting is closed.';
      ROLLBACK;
    ELSEIF v_cgpa < v_min_cgpa THEN
      SET p_success = 0;
      SET p_message = CONCAT('Error: CGPA criteria not met. Required: ', v_min_cgpa, ', Yours: ', v_cgpa);
      ROLLBACK;
    ELSEIF v_deadline < CURDATE() THEN
      SET p_success = 0;
      SET p_message = 'Error: Application deadline has passed.';
      ROLLBACK;
    ELSE
      -- Insert application
      INSERT INTO applications (student_id, job_id, status) 
      VALUES (p_student_id, p_job_id, 'applied');
      
      -- Insert audit log
      INSERT INTO audit_logs (event_type, details)
      VALUES ('NEW_APPLICATION', CONCAT('Student ID ', p_student_id, ' applied for Job ID ', p_job_id));

      COMMIT;
      SET p_success = 1;
      SET p_message = 'Application submitted successfully.';
    END IF;
  END IF;
END //
DELIMITER ;

-- ---------------------------------------------------------
-- ADBMS Concept 4: Triggers
-- ---------------------------------------------------------

DELIMITER //
CREATE TRIGGER after_application_status_update
AFTER UPDATE ON applications
FOR EACH ROW
BEGIN
  -- Log the status change in audit logs
  IF OLD.status != NEW.status THEN
    INSERT INTO audit_logs (event_type, details)
    VALUES (
      'APPLICATION_STATUS_UPDATE', 
      CONCAT('Application ID ', NEW.id, ' status changed from ', OLD.status, ' to ', NEW.status)
    );
  END IF;

  -- If application status becomes 'offered', update student status to 'placed'
  IF NEW.status = 'offered' AND OLD.status != 'offered' THEN
    UPDATE student_profiles 
    SET status = 'placed' 
    WHERE user_id = NEW.student_id;
    
    INSERT INTO audit_logs (event_type, details)
    VALUES (
      'STUDENT_PLACED', 
      CONCAT('Student ID ', NEW.student_id, ' status updated to placed due to offer on Job ID ', NEW.job_id)
    );
  -- If application status was 'offered' but gets changed back, revert to 'unplaced' (unless they have another offer)
  ELSEIF OLD.status = 'offered' AND NEW.status != 'offered' THEN
    IF (SELECT COUNT(*) FROM applications WHERE student_id = NEW.student_id AND status = 'offered') = 0 THEN
      UPDATE student_profiles 
      SET status = 'unplaced' 
      WHERE user_id = NEW.student_id;

      INSERT INTO audit_logs (event_type, details)
      VALUES (
        'STUDENT_UNPLACED', 
        CONCAT('Student ID ', NEW.student_id, ' status reverted to unplaced.')
      );
    END IF;
  END IF;
END //
DELIMITER ;

-- ---------------------------------------------------------
-- Seed Initial Data
-- ---------------------------------------------------------

-- Passwords are hashed version of 'password123'
-- Hash: $2a$10$A8.er8BdMeB2.lHcnhfO9utj5FXpGxZSyU.eUykPyfiERd2JLzv92

-- Users
INSERT INTO users (id, name, email, password, role) VALUES
(1, 'Admin Officer', 'admin@placement.com', '$2a$10$A8.er8BdMeB2.lHcnhfO9utj5FXpGxZSyU.eUykPyfiERd2JLzv92', 'admin'),
(2, 'Google Inc', 'google@placement.com', '$2a$10$A8.er8BdMeB2.lHcnhfO9utj5FXpGxZSyU.eUykPyfiERd2JLzv92', 'company'),
(3, 'Microsoft Corp', 'microsoft@placement.com', '$2a$10$A8.er8BdMeB2.lHcnhfO9utj5FXpGxZSyU.eUykPyfiERd2JLzv92', 'company'),
(4, 'Rahul Sharma', 'rahul@gmail.com', '$2a$10$A8.er8BdMeB2.lHcnhfO9utj5FXpGxZSyU.eUykPyfiERd2JLzv92', 'student'),
(5, 'Priya Patel', 'priya@gmail.com', '$2a$10$A8.er8BdMeB2.lHcnhfO9utj5FXpGxZSyU.eUykPyfiERd2JLzv92', 'student'),
(6, 'Amit Verma', 'amit@gmail.com', '$2a$10$A8.er8BdMeB2.lHcnhfO9utj5FXpGxZSyU.eUykPyfiERd2JLzv92', 'student'),
(7, 'Sneha Reddy', 'sneha@gmail.com', '$2a$10$A8.er8BdMeB2.lHcnhfO9utj5FXpGxZSyU.eUykPyfiERd2JLzv92', 'student');

-- Company Profiles
INSERT INTO company_profiles (user_id, website, industry, description, location) VALUES
(2, 'https://google.com', 'Technology', 'Google search and cloud computing technologies.', 'Mountain View, CA'),
(3, 'https://microsoft.com', 'Technology', 'Software development and enterprise cloud systems.', 'Redmond, WA');

-- Student Profiles
INSERT INTO student_profiles (user_id, cgpa, skills, branch, graduation_year, resume_url, status) VALUES
(4, 9.20, 'React, Node.js, Python, SQL', 'Computer Science', 2026, 'https://resume.com/rahul', 'unplaced'),
(5, 8.90, 'Java, Spring Boot, MySQL, AWS', 'Computer Science', 2026, 'https://resume.com/priya', 'unplaced'),
(6, 7.80, 'JavaScript, HTML/CSS, MongoDB', 'Information Technology', 2026, 'https://resume.com/amit', 'unplaced'),
(7, 9.50, 'Machine Learning, Python, C++, R', 'Computer Science', 2026, 'https://resume.com/sneha', 'unplaced');

-- Jobs
INSERT INTO jobs (id, company_id, title, description, min_cgpa, required_skills, package_lpa, location, deadline, status) VALUES
(1, 2, 'Software Engineer Intern', 'Develop scaleable web applications and backend systems.', 8.50, 'React, Python, SQL', 24.00, 'Bangalore', '2026-12-31', 'open'),
(2, 2, 'Data Analyst', 'Analyze user behavior data and prepare reports.', 8.00, 'Python, SQL, R', 18.00, 'Bangalore', '2026-12-31', 'open'),
(3, 3, 'Backend developer', 'Work on enterprise software systems using Java/C#.', 8.50, 'Java, SQL', 20.00, 'Hyderabad', '2026-11-30', 'open'),
(4, 3, 'Support Engineer', 'Provide technical troubleshooting support.', 7.00, 'Linux, Networking', 10.00, 'Hyderabad', '2026-11-30', 'open');

-- Some sample applications
INSERT INTO applications (id, student_id, job_id, status) VALUES
(1, 4, 1, 'applied'),
(2, 5, 3, 'shortlisted'),
(3, 7, 1, 'interview_scheduled');

-- Sample interviews
INSERT INTO interviews (id, application_id, interview_date, location_or_link, status, feedback) VALUES
(1, 3, '2026-07-10 10:00:00', 'https://meet.google.com/abc-defg-hij', 'scheduled', NULL);

-- Initial Logs
INSERT INTO audit_logs (event_type, details) VALUES
('SYSTEM_INITIALIZATION', 'Placement Database schema initialized with test seeds.');
