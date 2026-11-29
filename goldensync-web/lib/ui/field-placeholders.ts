/**
 * WHAT: Example placeholders that guide what to type in each input.
 * SCREEN: Empty fields across add-subject, overview, plan, calculator, etc.
 * EDIT: Change the example text here — call sites import these keys.
 * KEEP: Labels stay on the field; placeholders never replace required labels.
 * RISK: Low — display hints only. Keep Compact-friendly (short).
 */

export const FIELD_PLACEHOLDERS = {
  // Subject / course identity
  subjectCode: "e.g. ITE 14",
  subjectTitle: "e.g. Integrative Programming",
  units: "e.g. 3",
  lectureUnits: "e.g. 2",
  labUnits: "e.g. 1",
  prerequisite: "e.g. ITE 13",
  corequisite: "e.g. none",
  effectivity: "e.g. AY 2026–2027",
  lectureHours: "e.g. 2",
  labHours: "e.g. 3",
  learningModality: "e.g. Face-to-face",
  learningResources: "e.g. LMS, textbook",
  obeEvidence: "e.g. exams, projects",
  courseDescription: "e.g. This course covers…",

  // Faculty
  instructorName: "e.g. Juan Dela Cruz",
  college: "e.g. College of Computing",
  consultationTime: "e.g. Mon 1–3 PM",
  contactHours: "e.g. 54",

  // Outcomes / policies
  peos: "e.g. Graduates will…",
  pos: "e.g. Apply computing knowledge…",
  policies: "e.g. Attendance, late work…",
  vision: "e.g. A leading…",
  mission: "e.g. To educate…",
  graduateAttributes: "e.g. Critical thinker…",
  outcomeCode: "e.g. CO1",
  outcomeDescription: "e.g. Students will be able to…",

  // Plan weeks
  weekNumber: "e.g. 1",
  weekTopic: "e.g. Intro to OOP",
  weekOutcome: "e.g. CO1",
  weekActivities: "e.g. Lecture, lab",

  // Notes
  notesSearch: "Search notes…",
  notesLibrarySearch: "Search…",
  noteTitle: "e.g. Week 3 review",
  noteTopic: "e.g. Recursion",
  noteBody: "e.g. Key points from class…",

  // Checklist
  checklistTitle: "e.g. Finish lab report",
  checklistDetail: "Detail (optional)",
  checklistDue: "Pick due date",

  // Semester
  semesterLabel: "e.g. 1st Semester AY 2026–2027",
  semesterStart: "Pick start date",
  semesterEnd: "Pick end date",

  // Schedule
  scheduleCode: "e.g. ITE 14",
  scheduleTitle: "e.g. Integrative Programming",
  scheduleRoom: "e.g. Lab 3 / Meet link",

  // Calculator / grading
  activityLabel: "e.g. Quiz 1",
  activityMax: "e.g. 100",
  scoreValue: "e.g. 85",
  scoreZero: "0",
  coCode: "e.g. CO1",
  coWeight: "e.g. 25",
  taskName: "e.g. Midterm Exam",
  taskWeight: "e.g. 40",
  finalWeight: "e.g. 30",
  domainCpa: "e.g. C / P / A",
  domainNote: "e.g. C = Cognitive",
  gradeStatus: "e.g. Passed",
  gradeDisposition: "e.g. Eligible to enroll",
  numericalGrade: "e.g. 1.25",
  percentGrade: "e.g. 90–94",
  letterGrade: "e.g. A",
  gradeDescription: "e.g. Excellent",

  // Account
  dateOfBirth: "Pick date of birth",

  // Global search
  commandSearch: "Search subjects, weeks, notes…",
} as const;

export type FieldPlaceholderKey = keyof typeof FIELD_PLACEHOLDERS;
