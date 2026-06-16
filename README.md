# TalentTrust: AI-Powered Trusted Talent Marketplace

TalentTrust is a secure, high-fidelity talent marketplace connecting **Candidates (Students)**, **Employers (Recruiters)**, and **Platform Administrators**. The application prevents recruitment scams and credential spoofing through mandatory corporate KYC validation, heuristics-based AI fraud scanning for job listings, and an administrative moderation panel for candidates and employers.

---

## 🚀 Key Features

### 1. Dual-Theme Experience
* **Sun/Moon Switcher Widget**: A custom dual-button bright/dark mode toggle integrated directly in the navigation bar.
* **Variable-Based CSS Styling**: Supports complete, variable-driven stylesheets for cards, tables, panels, sidebars, text states, and custom form inputs.

### 2. Candidate (Student) Dashboard
* **Visual Profile Completeness Widget**: Located at the top right of the dashboard, displaying the candidate's avatar inside a circular progress ring representing their profile completion percentage (calculated dynamically).
* **Naukri-Style Profile Grid**:
  * **Left Sidebar**: Quick navigation scroll-links (Resume, Summary, Skills, Education, Internships, Projects, Certifications, Languages).
  * **Right Content Cards**: Modern profile sections, each equipped with an edit pencil (`✏️`) modal.
* **Array-Based Multi-Entry Modals**: Allows candidates to add, edit, or remove multiple certifications, projects, internships, skills, and languages with dynamic tag fields and "+ Add Another" buttons.
* **Inline PDF Resume Viewer**: Embedded iframe viewer that displays uploaded PDF resumes directly on the page.
* **Smart Browse Feed**:
  * Displays approved, live job postings with verified company tags and salary brackets.
  * Disables buttons and shows **Already Applied** if the candidate has applied.
  * **Auto-Closure**: Dynamically hides job listings from candidate view when all openings are filled (offered counts meet or exceed openings count).
* **Dispute Ticket Center**: Direct reporting mechanism for fraudulent recruitment signals.

### 3. Employer (Recruiter) Dashboard
* **Top-Right Clickable Corporate Widget**: Displays recruiter avatar, company name, and verification state. Clicking it transitions to the Corporate Profile tab.
* **Corporate Profile Tab**: Displays the company's verified name, pan, gstin, registered email, and contains an inline document viewer showing their uploaded registration certificate (PDF/Image).
* **Application Review Split-Screen Workspace**:
  * **Left Column**: List of applicants with quick search and status indicators.
  * **Right Column**: Comprehensive read-only profile view of the selected candidate including their inline PDF resume viewer.
* **Recruiter Status Button Locking**:
  * Action controls (Mark Under Review, Schedule Interview, Extend Job Offer, Reject Candidate) lock state reactively.
  * The active status button is disabled, styled as selected (lowered opacity/not-allowed cursor), and shows a checkmark (e.g. `✓ Offer Extended`).
  * Allows transitions to other statuses (such as Reject Candidate), instantly updating the tracking steps in the candidate panel.
* **Post New Listings**: Complete details form including location, salary range, job type, and number of openings.
* **AI Fraud Scan**: Scans descriptions for spam flags and calculates fraud scores before going to moderation.

### 4. Admin Dashboard
* **Platform Control Center**: A centralized dashboard to manage employer KYC reviews, job moderation queues, fraud complaints, and registered members.
* **Student Verification Dropdown**:
  * In the candidates list, verification status is controlled via a `<select>` dropdown (`Pending`, `Real Student`, `Fake Student`).
  * Selecting `Real Student` updates `is_verified` in the database.
  * Selecting `Fake Student` blocks the candidate account (`is_blocked` is true) and flags them with the `Fake Student` badge in the database.
* **Corporate Validation**: Allows administrators to inspect uploaded certificate files, approve or reject KYC registrations (inputting reason fields), block/unblock businesses, and view custom Recruiter Badges.
* **Dispute Resolution Modal**: Lets administrators inspect reported listings and close tickets as resolved or dismissed.

---

## 🛠️ Technology Stack
* **Frontend**: React (Vite), HSL Tailwind/CSS variables theme structure.
* **Backend**: Python (Flask), JWT Auth (`flask_jwt_extended`).
* **Database**: MySQL.

---

## 📦 Database Schema

* **`users`**: Manages credential hashes, roles (`admin`, `employer`, `candidate`), blocked states, admin badges, and verification states.
* **`employer_kyc`**: Stores business credentials (GST, PAN), uploaded PDF certificate paths, verification statuses, and moderator rejection reasons.
* **`jobs`**: Job postings including titles, requirements, locations, openings counts, moderation statuses, and AI fraud scores.
* **`candidate_profiles`**: Candidate profile information including summaries, experience years, resumes, photos, skills, languages, internships, and certifications.
* **`job_applications`**: Submissions connecting candidate IDs to job listings, containing status trackers (`applied`, `under_review`, `interviewing`, `offered`, `rejected`) and feedback comments.
* **`complaints`**: Dispute tickets reporting potential scam recruiters.

---

## 🏃 Running the Application

### 1. Database Setup & Migrations
Ensure you have MySQL running locally. Update your credentials in `backend/config.py`. Initialize and migrate tables using the Python scripts:

```bash
# Initialize database and seed default admin user
python backend/db_init.py

# Run migrations to add missing columns (is_blocked, admin_badge, openings_count, profile fields)
python backend/migrate.py
```
*Default Admin Login*: Email: `admin@talent.com` | Password: `admin123`

### 2. Start the Backend Server
Run the Flask server (default port `5000`):
```bash
# Using the startup batch script
run_backend.bat

# Or directly using python
python backend/app.py
```

### 3. Start the Frontend Server
Run the Vite development server (default port `5173`):
```bash
# Using the startup batch script
run_frontend.bat

# Or directly using npm
cd frontend
npm run dev
```

---

## 📝 Antigravity Development Log & Discussion History

### Phase 1: Authentication & KYC Moderation Setup
* Implemented sign-up workflows for candidates and recruiters.
* Integrated the employer KYC moderation form. Recruiters are blocked from posting job listings until their official company certificate (GST, PAN, PDF upload) is manually reviewed and approved by the platform administrator.

### Phase 2: Application Workflows & Candidate Profile Details
* Resolved a critical recruitment preview load error where candidate details failed to display on the recruiter reviews panel because candidate IDs were omitted from the applications query in `get_job_applicants` inside `applications.py`.
* Extended backend routing for job application status updates. When a recruiter schedules an interview, it updates the application status to `interviewing` in MySQL. When offered, it updates to `offered` (indicating hired).
* Implemented double-application locks. Once a candidate applies to a job listing, they are blocked from repeating the submission, showing a disabled `Already Applied` tag.

### Phase 3: Naukri.com Dashboard Re-design
* Restructured the Candidate dashboard to match Naukri.com:
  * Removed the profile setup tab from the main navigation bar.
  * Placed a dynamic circular profile completion widget in the top-right corner. Clicking it exposes the Naukri Profile Setup grid containing a quick-scroll sidebar and individual edit pencil icons.
  * Created array-based modals to manage multiple projects, internships, languages, skills, and certifications dynamically.

### Phase 4: Verification Status Refinements & Clickable Recruiter Profile
* **Admin Verification Dropdown**: Replaced raw verification action badges with a select dropdown (`Pending`, `Real Student`, `Fake Student`) under the registered candidates list, bringing complete consistency to candidate validation.
* **Employer Clickable Profile**: Make the recruiter's top-right corporate widget clickable. Clicking it loads a premium Corporate Profile page displaying official email, company name, PAN, GSTIN, and an inline document viewer showing their registration certificate.
* **Recruiter Status Button State Locking**: Added button-state checks on the recruiter evaluation panel. The button for the applicant's active status displays a checkmark and is disabled (e.g. `✓ Offer Extended` and disabled when offered), but other transitions (e.g., Reject Candidate) remain active for flexible recruitment overrides.
