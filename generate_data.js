const fs = require('fs');

const branches = ['CSE', 'ISE', 'ECE', 'ME', 'CV'];
const statuses = ['eligible', 'needs guidance', 'failed'];
const firstNames = ['Aarav', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun', 'Sai', 'Reyansh', 'Ayaan', 'Krishna', 'Ishaan', 'Shaurya', 'Atharv', 'Kabir', 'Rishab', 'Rohan', 'Pranav', 'Dev', 'Aditi', 'Diya', 'Isha', 'Riya', 'Aanya', 'Kavya', 'Neha', 'Priya', 'Ananya', 'Sneha', 'Meera', 'Tara'];
const lastNames = ['Sharma', 'Patel', 'Singh', 'Kumar', 'Das', 'Sen', 'Garg', 'Gupta', 'Verma', 'Jain', 'Reddy', 'Rao', 'Yadav', 'Iyer', 'Menon', 'Nair', 'Chopra', 'Malhotra', 'Mehta', 'Mishra'];
const companies = ['TCS', 'Infosys', 'Wipro', 'Amazon', 'Google', 'Microsoft', 'Atlassian'];

// Generate Admins
const admins = [{
  uid: 'admin@portal.com',
  name: 'Admin Officer',
  password: 'admin',
  role: 'admin'
}];

// Generate Base Exams
const exams = [
  { id: 'exam_1', title: 'Quantitative Aptitude', maxMarks: 100 },
  { id: 'exam_2', title: 'Technical Theory', maxMarks: 100 },
  { id: 'exam_3', title: 'Hands-on Coding', maxMarks: 100 }
];

// Generate Students
const students = [];
for (let i = 1; i <= 50; i++) {
  const status = statuses[Math.floor(Math.random() * statuses.length)];
  let aptitude, technical, coding;
  
  if (status === 'eligible') {
    aptitude = 75 + Math.floor(Math.random() * 25);
    technical = 75 + Math.floor(Math.random() * 25);
    coding = 75 + Math.floor(Math.random() * 25);
  } else if (status === 'needs guidance') {
    aptitude = 50 + Math.floor(Math.random() * 24);
    technical = 50 + Math.floor(Math.random() * 24);
    coding = 50 + Math.floor(Math.random() * 24);
  } else {
    aptitude = Math.floor(Math.random() * 49);
    technical = Math.floor(Math.random() * 49);
    coding = Math.floor(Math.random() * 49);
  }

  // Assign random placement if eligible
  const isPlaced = status === 'eligible' && Math.random() > 0.5;
  const placementType = Math.random() > 0.5 ? 'Full-time' : 'Internship';
  const company = isPlaced ? companies[Math.floor(Math.random() * companies.length)] : '';
  
  const branch = branches[Math.floor(Math.random() * branches.length)];
  const isDefaultStudent = (i === 1);
  const randomFirst = firstNames[Math.floor(Math.random() * firstNames.length)];
  const randomLast = lastNames[Math.floor(Math.random() * lastNames.length)];
  
  students.push({
    uid: isDefaultStudent ? 'student@portal.com' : `student${i}@portal.com`,
    name: isDefaultStudent ? 'Rahul Sharma' : `${randomFirst} ${randomLast}`,
    password: 'student',
    mobile: `98765432${i.toString().padStart(2, '0')}`,
    branch: isDefaultStudent ? 'CSE' : branch,
    usn: `1RV20${branch}${i.toString().padStart(3, '0')}`,
    role: 'student',
    status: status,
    examScores: {
      'exam_1': aptitude,
      'exam_2': technical,
      'exam_3': coding
    },
    placementStatus: { isPlaced, type: placementType, company }
  });
}

// Generate Jobs
const jobs = [];
const jobTitles = ['Software Engineer Intern', 'Trainee Developer', 'QA Tester', 'Data Analyst Intern', 'Full Stack Developer', 'Cloud Engineer'];
const minStatuses = ['eligible', 'needs guidance', 'failed'];
const jobBranches = ['Any', 'CSE', 'ISE', 'ECE', 'ME', 'CV'];

for (let i = 1; i <= 20; i++) {
  const title = jobTitles[Math.floor(Math.random() * jobTitles.length)];
  const minStatus = minStatuses[Math.floor(Math.random() * minStatuses.length)];
  const branch = jobBranches[Math.floor(Math.random() * jobBranches.length)];
  
  jobs.push({
    id: `job_${i}`,
    title: `${title} - Role ${i}`,
    description: `Exciting opportunity for ${branch === 'Any' ? 'all' : branch} students. Minimum eligibility: ${minStatus}.`,
    applyLink: `https://example.com/apply/job${i}`,
    criteria: { minStatus, branch }
  });
}

// Write to files
fs.writeFileSync('admins.json', JSON.stringify(admins, null, 2));
fs.writeFileSync('students.json', JSON.stringify(students, null, 2));
fs.writeFileSync('jobs.json', JSON.stringify(jobs, null, 2));
fs.writeFileSync('exams.json', JSON.stringify(exams, null, 2));

console.log('JSON files created successfully!');
