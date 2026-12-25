// Sample roleplay data for DEMO MODE only. Not used once Supabase is set up.
window.SIS_DEMO_SEED = function () {
  var today = new Date();
  function d(offset) {
    var x = new Date(today); x.setDate(x.getDate() - offset);
    return x.toISOString().slice(0, 10);
  }
  return {
    schools: [
      { id: 1, code: "HRHS", name: "Hawk Ridge High School", level: "High School", grades: "9th-12th", principal: "Principal Jack", status: "Open" },
      { id: 2, code: "HVMS", name: "Harbor View Middle School (sample)", level: "Middle School", grades: "6th-8th", principal: "Principal Lane", status: "Open" }
    ],
    school_codes: [
      { id: 1, school_id: 1, code: "HAWK01" },
      { id: 2, school_id: 2, code: "HARB02" }
    ],
    profiles: [
      { id: "p1", email: "superintendent@example.com", full_name: "Dr. Matthew", discord: "demo_superintendent", position: "Superintendent", role: "admin", school_id: null },
      { id: "p2", email: "hamilton@example.com", full_name: "Mr. Hamilton", discord: "demo_exec_assistant", position: "Executive Assistant to the Superintendent", role: "admin", school_id: null },
      { id: "p3", email: "alexa@example.com", full_name: "Ms. Gold", discord: "demo_student_services", position: "Counselor, Hawk Ridge", role: "student_services", school_id: 1 },
      { id: "p4", email: "claire@example.com", full_name: "Ms. Claire", discord: "demo_support", position: "Student Support Specialist, Hawk Ridge", role: "student_services", school_id: 1 },
      { id: "p5", email: "noa@example.com", full_name: "Ms. Shaw", discord: "demo_front_office", position: "Registrar, Hawk Ridge", role: "front_office", school_id: 1 },
      { id: "p6", email: "jack@example.com", full_name: "Principal Jack", discord: "demo_principal", position: "Site Principal, Hawk Ridge", role: "site_admin", school_id: 1 },
      { id: "p8", email: "teacher@example.com", full_name: "Mr. Rivera", discord: "demo_teacher", position: "Teacher (sample)", role: "teacher", school_id: 1 },
      { id: "p9", email: "viewer@example.com", full_name: "Board Member", discord: "demo_board", position: "Site Council, Hawk Ridge (sample)", role: "viewer", school_id: 1 },
      { id: "p10", email: "lane@example.com", full_name: "Principal Lane", discord: "demo_principal2", position: "Site Principal, Harbor View (sample)", role: "site_admin", school_id: 2 },
      { id: "p7", email: "newperson@example.com", full_name: "New Staff Member", discord: "newstaff", position: "", role: "pending", school_id: null }
    ],
    students: [
      { id: 100001, first_name: "Avery", last_name: "Collins", roblox_username: "AveryBuilds", discord_username: "avery.c", school_id: 1, grade: "9th", status: "Active", enrollment_type: "New", enroll_date: d(12), previous_school: "", homeroom: "Room 101", counselor: "Ms. Claire", guardian_name: "Dana Collins", guardian_discord: "", notes: "Sample student (demo)." },
      { id: 100002, first_name: "Jordan", last_name: "Reyes", roblox_username: "JReyesRP", discord_username: "jreyes", school_id: 1, grade: "10th", status: "Active", enrollment_type: "Transfer In", enroll_date: d(10), previous_school: "Palm High School", homeroom: "Room 104", counselor: "Ms. Claire", guardian_name: "", guardian_discord: "", notes: "" },
      { id: 100003, first_name: "Maya", last_name: "Patel", roblox_username: "mayaP_blox", discord_username: "mayap", school_id: 1, grade: "11th", status: "Active", enrollment_type: "New", enroll_date: d(9), previous_school: "", homeroom: "Room 110", counselor: "", guardian_name: "", guardian_discord: "", notes: "" },
      { id: 100004, first_name: "Ethan", last_name: "Brooks", roblox_username: "EBrooks22", discord_username: "ethanb", school_id: 1, grade: "12th", status: "Active", enrollment_type: "New", enroll_date: d(7), previous_school: "", homeroom: "Room 101", counselor: "", guardian_name: "", guardian_discord: "", notes: "" },
      { id: 100005, first_name: "Sofia", last_name: "Nguyen", roblox_username: "SofiaNRP", discord_username: "sofia.n", school_id: 1, grade: "9th", status: "Pending", enrollment_type: "New", enroll_date: d(2), previous_school: "", homeroom: "", counselor: "", guardian_name: "", guardian_discord: "", notes: "" },
      { id: 100006, first_name: "Liam", last_name: "Carter", roblox_username: "LiamC_08", discord_username: "liamc", school_id: 1, grade: "10th", status: "Withdrawn", enrollment_type: "New", enroll_date: d(30), previous_school: "", homeroom: "", counselor: "", guardian_name: "", guardian_discord: "", notes: "Left the server." },
      { id: 100007, first_name: "Riley", last_name: "Park", roblox_username: "RileyP_HV", discord_username: "rileyp", school_id: 2, grade: "7th", status: "Active", enrollment_type: "New", enroll_date: d(6), previous_school: "", homeroom: "Room 12", counselor: "", guardian_name: "", guardian_discord: "", notes: "" },
      { id: 100008, first_name: "Quinn", last_name: "Ortiz", roblox_username: "QOrtizRP", discord_username: "quinno", school_id: 2, grade: "8th", status: "Active", enrollment_type: "New", enroll_date: d(5), previous_school: "", homeroom: "Room 14", counselor: "", guardian_name: "", guardian_discord: "", notes: "" }
    ],
    enrollment_requests: [
      { id: 1, request_date: d(1), student_name: "Harper Lee", roblox_username: "HarperBlox", discord_username: "harper.l", school_id: 1, grade: "9th", request_type: "New", previous_school: "", ticket: "#transfer-harper", status: "Pending", processed_by: "", student_id: null, notes: "" },
      { id: 2, request_date: d(3), student_name: "Noah Kim", roblox_username: "NoahK_RP", discord_username: "noahk", school_id: 1, grade: "11th", request_type: "Transfer In", previous_school: "North Ridge Boarding School", ticket: "#transfer-noahk", status: "Pending", processed_by: "", student_id: null, notes: "" },
      { id: 3, request_date: d(10), student_name: "Jordan Reyes", roblox_username: "JReyesRP", discord_username: "jreyes", school_id: 1, grade: "10th", request_type: "Transfer In", previous_school: "Palm High School", ticket: "#transfer-jreyes", status: "Approved", processed_by: "Ms. Shaw", student_id: 100002, notes: "" }
    ],
    courses: [
      { id: 1, code: "ENG9", name: "English 9", school_id: 1, teacher: "Mr. Rivera", teacher_id: "p8", period: "1", room: "101", term: "Semester 1" },
      { id: 2, code: "ALG1", name: "Algebra I", school_id: 1, teacher: "", period: "2", room: "104", term: "Semester 1" },
      { id: 3, code: "BIO", name: "Biology", school_id: 1, teacher: "", period: "3", room: "110", term: "Semester 1" },
      { id: 4, code: "WHIST", name: "World History", school_id: 1, teacher: "", period: "4", room: "112", term: "Semester 1" },
      { id: 5, code: "THTR", name: "Theatre Arts", school_id: 1, teacher: "Mr. Rivera", teacher_id: "p8", period: "5", room: "Black Box", term: "Semester 1" },
      { id: 6, code: "PE", name: "Physical Education", school_id: 1, teacher: "", period: "6", room: "Gym", term: "Semester 1" },
      { id: 7, code: "MATH7", name: "Math 7", school_id: 2, teacher: "Principal Lane", period: "1", room: "12", term: "Semester 1" }
    ],
    enrollments: [
      { id: 1, student_id: 100001, course_id: 1, term: "Semester 1", mark: "A", comment: "Great participation." },
      { id: 2, student_id: 100001, course_id: 2, term: "Semester 1", mark: "B+", comment: "" },
      { id: 3, student_id: 100001, course_id: 5, term: "Semester 1", mark: "", comment: "" },
      { id: 4, student_id: 100002, course_id: 2, term: "Semester 1", mark: "A-", comment: "" },
      { id: 5, student_id: 100002, course_id: 3, term: "Semester 1", mark: "B", comment: "" },
      { id: 6, student_id: 100003, course_id: 3, term: "Semester 1", mark: "", comment: "" },
      { id: 7, student_id: 100004, course_id: 4, term: "Semester 1", mark: "C+", comment: "" },
      { id: 8, student_id: 100007, course_id: 7, term: "Semester 1", mark: "B", comment: "" },
      { id: 9, student_id: 100008, course_id: 7, term: "Semester 1", mark: "", comment: "" }
    ],
    attendance: [
      { id: 1, date: d(3), student_id: 100001, session: "RP Session", status: "Present", notes: "", recorded_by: "Principal Jack" },
      { id: 2, date: d(3), student_id: 100002, session: "RP Session", status: "Tardy", notes: "", recorded_by: "Principal Jack" },
      { id: 3, date: d(3), student_id: 100003, session: "RP Session", status: "Present", notes: "", recorded_by: "Principal Jack" },
      { id: 4, date: d(3), student_id: 100004, session: "RP Session", status: "Absent", notes: "", recorded_by: "Principal Jack" },
      { id: 5, date: d(1), student_id: 100001, session: "RP Session", status: "Present", notes: "", recorded_by: "Principal Jack" },
      { id: 6, date: d(1), student_id: 100002, session: "RP Session", status: "Present", notes: "", recorded_by: "Principal Jack" },
      { id: 7, date: d(1), student_id: 100004, session: "RP Session", status: "Excused", notes: "Out of town (RP)", recorded_by: "Principal Jack" }
    ],
    cases: [
      { id: 1, opened: d(4), student_id: 100004, case_type: "Attendance (SART)", summary: "Missed two sessions in a row. Check in with student.", assigned_to: "Ms. Claire", status: "Open", closed: null, notes: "" },
      { id: 2, opened: d(8), student_id: 100002, case_type: "Counseling", summary: "New transfer check-in.", assigned_to: "Ms. Claire", status: "Closed", closed: d(5), notes: "Settled in well." }
    ]
  };
};
