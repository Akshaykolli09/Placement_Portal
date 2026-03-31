// script.js - Core application logic

// --- Global Data Initialization ---
async function initData() {
  const usersStr = localStorage.getItem('users');
  let needsInit = !usersStr;

  // Force re-initialization if the data is from the very first version (<= 2 users)
  // or if they don't have the exams array populated yet (older seed)
  if (usersStr) {
    try {
      const parsed = JSON.parse(usersStr);
      if (parsed.length <= 2) {
        needsInit = true;
      }
    } catch(e) {}
  }
  
  if (!localStorage.getItem('exams')) {
    needsInit = true;
  }

  if (needsInit) {
    try {
      const adminRes = await fetch('admins.json');
      const studentRes = await fetch('students.json');
      const examRes = await fetch('exams.json');
      const jobsRes = await fetch('jobs.json');
      
      if (adminRes.ok && studentRes.ok && examRes.ok && jobsRes.ok) {
        const admins = await adminRes.json();
        const students = await studentRes.json();
        const exams = await examRes.json();
        const jobs = await jobsRes.json();
        
        localStorage.setItem('users', JSON.stringify([...admins, ...students]));
        localStorage.setItem('exams', JSON.stringify(exams));
        localStorage.setItem('jobs', JSON.stringify(jobs));
      }
    } catch (e) {
      console.error('Error loading initialization JSONs:', e);
    }
  }
}

// --- Utility Functions ---
function getUsers() { return JSON.parse(localStorage.getItem('users') || '[]'); }
function saveUsers(users) { localStorage.setItem('users', JSON.stringify(users)); }

function getJobs() { return JSON.parse(localStorage.getItem('jobs') || '[]'); }
function saveJobs(jobs) { localStorage.setItem('jobs', JSON.stringify(jobs)); }

function getExams() { return JSON.parse(localStorage.getItem('exams') || '[]'); }
function saveExams(exams) { localStorage.setItem('exams', JSON.stringify(exams)); }

function getCurrentUser() { return JSON.parse(localStorage.getItem('currentUser') || 'null'); }
function setCurrentUser(user) { localStorage.setItem('currentUser', JSON.stringify(user)); }

function logout() {
  localStorage.removeItem('currentUser');
  window.location.href = 'index.html';
}

function showToast(message, type = 'success') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerText = message;
  
  container.appendChild(toast);
  
  setTimeout(() => toast.classList.add('show'), 10);
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// --- Grading Logic ---
function calculateAverage(examScores, examsList) {
  if (!examsList || examsList.length === 0) return 0;
  
  let totalScore = 0;
  let totalMax = 0;
  
  examsList.forEach(ex => {
    totalMax += Number(ex.maxMarks || 100);
    totalScore += Number((examScores && examScores[ex.id]) || 0);
  });
  
  if (totalMax === 0) return 0;
  return (totalScore / totalMax) * 100; // Return %
}

function calculateStatus(examScores) {
  const avg = calculateAverage(examScores, getExams());
  
  if (avg >= 75) return 'eligible';
  if (avg >= 50 && avg < 75) return 'needs guidance';
  return 'failed';
}

function isEligibleForJob(studentStatus, jobMinStatus) {
  const statusHierarchy = {
    'eligible': 3,
    'needs guidance': 2,
    'failed': 1,
    'pending': 0
  };
  return statusHierarchy[studentStatus] >= statusHierarchy[jobMinStatus];
}


// --- Auth Page Logic ---
if (window.location.pathname.endsWith('index.html') || window.location.pathname === '/') {
  document.addEventListener('DOMContentLoaded', async () => {
    await initData();
    
    const loginForm = document.getElementById('login-form');
    const studentRegForm = document.getElementById('student-reg-form');
    const adminRegForm = document.getElementById('admin-reg-form');
    
    const loginTab = document.getElementById('tab-login');
    const studentRegTab = document.getElementById('tab-student-reg');
    const adminRegTab = document.getElementById('tab-admin-reg');

    function switchTab(activeTab, activeForm) {
      [loginTab, studentRegTab, adminRegTab].forEach(t => t.classList.remove('active'));
      [loginForm, studentRegForm, adminRegForm].forEach(f => f.classList.add('hidden'));
      activeTab.classList.add('active');
      activeForm.classList.remove('hidden');
    }

    if (loginTab) loginTab.addEventListener('click', () => switchTab(loginTab, loginForm));
    if (studentRegTab) studentRegTab.addEventListener('click', () => switchTab(studentRegTab, studentRegForm));
    if (adminRegTab) adminRegTab.addEventListener('click', () => switchTab(adminRegTab, adminRegForm));

    if (loginForm) {
      loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const pass = document.getElementById('login-pass').value;
        const users = getUsers();
        
        const user = users.find(u => u.uid === email && u.password === pass);
        if (user) {
          setCurrentUser(user);
          showToast('Login successful!');
          setTimeout(() => {
            window.location.href = user.role === 'admin' ? 'admin.html' : 'student.html';
          }, 500);
        } else {
          showToast('Invalid credentials', 'error');
        }
      });
    }

    if (studentRegForm) {
      studentRegForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const uid = document.getElementById('reg-s-email').value;
        const name = document.getElementById('reg-s-name').value;
        const usn = document.getElementById('reg-s-usn').value;
        const branch = document.getElementById('reg-s-branch').value;
        const mobile = document.getElementById('reg-s-mobile').value;
        const password = document.getElementById('reg-s-pass').value;
        const users = getUsers();

        if (users.find(u => u.uid === uid)) {
          showToast('Email already registered', 'error');
          return;
        }

        const newStudent = {
          uid, name, password, usn, branch, mobile,
          role: 'student',
          status: 'pending',
          examScores: {},
          placementStatus: { isPlaced: false, type: '', company: '' }
        };

        users.push(newStudent);
        saveUsers(users);
        showToast('Registration successful! Please login.');
        switchTab(loginTab, loginForm);
        studentRegForm.reset();
      });
    }

    if (adminRegForm) {
      adminRegForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const uid = document.getElementById('reg-a-email').value;
        const name = document.getElementById('reg-a-name').value;
        const password = document.getElementById('reg-a-pass').value;
        const users = getUsers();

        if (users.find(u => u.uid === uid)) {
          showToast('Email already registered', 'error');
          return;
        }

        users.push({ uid, name, password, role: 'admin' });
        saveUsers(users);
        showToast('Admin registration successful! Please login.');
        switchTab(loginTab, loginForm);
        adminRegForm.reset();
      });
    }
  });
}

// --- Admin Page Logic ---
if (window.location.pathname.endsWith('admin.html')) {
  document.addEventListener('DOMContentLoaded', async () => {
    await initData();
    
    const currentUser = getCurrentUser();
    if (!currentUser || currentUser.role !== 'admin') {
      window.location.href = 'index.html';
      return;
    }

    // Sidebar navigation
    const navs = {
      'nav-students': document.getElementById('section-students'),
      'nav-placed': document.getElementById('section-placed'),
      'nav-exams': document.getElementById('section-exams'),
      'nav-jobs': document.getElementById('section-jobs')
    };

    Object.keys(navs).forEach(navId => {
      const el = document.getElementById(navId);
      if (el) {
        el.addEventListener('click', () => {
          // Reset all
          Object.keys(navs).forEach(n => {
            document.getElementById(n).classList.remove('active');
            navs[n].classList.add('hidden');
          });
          // Activate clicked
          el.classList.add('active');
          navs[navId].classList.remove('hidden');
          
          if (navId === 'nav-students') renderStudents();
          if (navId === 'nav-placed') renderPlacedStudents();
        });
      }
    });

    document.getElementById('logout-btn').addEventListener('click', logout);

    // Filter logic
    const filterSelect = document.getElementById('filter-status');
    const studentTableBody = document.getElementById('student-table-body');
    const placedTableBody = document.getElementById('placed-table-body');
    
    function renderStudents() {
      if(!studentTableBody) return;
      const users = getUsers();
      const students = users.filter(u => u.role === 'student');
      const filterValue = filterSelect ? filterSelect.value : 'all';
      
      const filtered = filterValue === 'all' ? students : students.filter(s => s.status === filterValue);
        
      studentTableBody.innerHTML = '';
      filtered.forEach(s => {
        const tr = document.createElement('tr');
        const companyStr = s.placementStatus.isPlaced && s.placementStatus.company ? ` (${s.placementStatus.company})` : '';
        tr.innerHTML = `
          <td>${s.name}</td>
          <td>${s.usn}</td>
          <td>${s.branch}</td>
          <td><span class="badge badge-${s.status.replace(' ', '-')}">${s.status.toUpperCase()}</span></td>
          <td>${s.placementStatus.isPlaced ? `<span class="badge badge-success">Placed${companyStr}</span>` : '<span class="badge badge-neutral">Not Placed</span>'}</td>
          <td><button class="btn btn-secondary btn-sm" onclick="openGradeModal('${s.uid}')">Grade</button></td>
        `;
        studentTableBody.appendChild(tr);
      });
    }

    function renderPlacedStudents() {
      if(!placedTableBody) return;
      const users = getUsers();
      const placedStudents = users.filter(u => u.role === 'student' && u.placementStatus && u.placementStatus.isPlaced);
      
      placedTableBody.innerHTML = '';
      const allExams = getExams();
      
      placedStudents.forEach(s => {
        const tr = document.createElement('tr');
        const avg = calculateAverage(s.examScores, allExams).toFixed(2);
        tr.innerHTML = `
          <td>${s.name}</td>
          <td>${s.usn}</td>
          <td>${s.branch}</td>
          <td style="font-weight: 600; color: var(--primary-color);">${s.placementStatus.company || 'Not Specified'}</td>
          <td>${s.placementStatus.type || '-'}</td>
          <td>${avg}%</td>
        `;
        placedTableBody.appendChild(tr);
      });
    }

    if (filterSelect) filterSelect.addEventListener('change', renderStudents);
    renderStudents();

    // Modal Logic
    const modal = document.getElementById('grade-modal');
    const closeModalBtns = document.querySelectorAll('.modal-close');
    const gradeForm = document.getElementById('grade-form');
    const dynInputs = document.getElementById('dynamic-exam-inputs');
    const isPlacedCheckbox = document.getElementById('is-placed');
    const placementDetailsDiv = document.getElementById('placement-details');
    
    if (isPlacedCheckbox) {
      isPlacedCheckbox.addEventListener('change', (e) => {
        placementDetailsDiv.style.display = e.target.checked ? 'block' : 'none';
      });
    }
    
    window.openGradeModal = function(uid) {
      const users = getUsers();
      const student = users.find(u => u.uid === uid);
      if (!student) return;
      const exams = getExams();

      document.getElementById('grade-uid').value = uid;
      
      // Build dynamic exam inputs
      dynInputs.innerHTML = '';
      exams.forEach(ex => {
        const score = (student.examScores && student.examScores[ex.id]) || 0;
        const div = document.createElement('div');
        div.className = 'form-group';
        div.style.margin = '0';
        div.innerHTML = `
          <label for="e_${ex.id}">${ex.title} (/${ex.maxMarks})</label>
          <input type="number" id="e_${ex.id}" class="form-control" min="0" max="${ex.maxMarks}" value="${score}" required>
        `;
        dynInputs.appendChild(div);
      });

      const pStatus = student.placementStatus || { isPlaced: false, type: '', company: '' };
      isPlacedCheckbox.checked = pStatus.isPlaced;
      placementDetailsDiv.style.display = pStatus.isPlaced ? 'block' : 'none';
      
      document.getElementById('placement-type').value = pStatus.type || '';
      document.getElementById('placement-company').value = pStatus.company || '';
      
      modal.classList.add('active');
    };

    closeModalBtns.forEach(btn => btn.addEventListener('click', () => modal.classList.remove('active')));

    if (gradeForm) {
      gradeForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const uid = document.getElementById('grade-uid').value;
        const exams = getExams();
        const users = getUsers();
        const studentIndex = users.findIndex(u => u.uid === uid);
        
        if (studentIndex > -1) {
          const student = users[studentIndex];
          student.examScores = student.examScores || {};
          
          exams.forEach(ex => {
            const el = document.getElementById('e_' + ex.id);
            if(el) student.examScores[ex.id] = Number(el.value);
          });
          
          const isPlaced = isPlacedCheckbox.checked;
          const pType = document.getElementById('placement-type').value;
          const pCompany = document.getElementById('placement-company').value;
          
          student.status = calculateStatus(student.examScores);
          student.placementStatus = { isPlaced, type: isPlaced ? pType : '', company: isPlaced ? pCompany : '' };
          
          saveUsers(users);
          showToast(`Updated grades for ${student.name}`);
          renderStudents();
          renderPlacedStudents();
          modal.classList.remove('active');
        }
      });
    }

    // Exams Section Logic
    const examForm = document.getElementById('exam-form');
    const examsListEl = document.getElementById('exams-list');

    function renderExamsList() {
      if(!examsListEl) return;
      const exams = getExams();
      examsListEl.innerHTML = '';
      if(exams.length === 0) {
        examsListEl.innerHTML = '<li class="text-muted">No exams created yet.</li>';
        return;
      }
      exams.forEach(ex => {
        const li = document.createElement('li');
        li.style.padding = '0.75rem';
        li.style.border = '1px solid var(--border-color)';
        li.style.borderRadius = 'var(--radius-md)';
        li.style.marginBottom = '0.5rem';
        li.style.display = 'flex';
        li.style.justifyContent = 'space-between';
        
        li.innerHTML = `
          <strong>${ex.title}</strong>
          <span class="text-muted">Max: ${ex.maxMarks}</span>
        `;
        examsListEl.appendChild(li);
      });
    }
    
    renderExamsList();

    if (examForm) {
      examForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = document.getElementById('exam-title').value;
        const maxMarks = document.getElementById('exam-max').value;
        
        const exams = getExams();
        exams.push({
          id: 'exam_' + Date.now(),
          title,
          maxMarks: Number(maxMarks)
        });
        saveExams(exams);
        
        // When a new exam is added, we must recalculate everyone's average!
        const users = getUsers();
        users.forEach(u => {
          if(u.role === 'student') {
             u.status = calculateStatus(u.examScores);
          }
        });
        saveUsers(users);
        
        showToast('Exam created successfully!');
        renderExamsList();
        renderStudents();
        examForm.reset();
      });
    }

    // Job Posting Logic
    const jobForm = document.getElementById('job-form');
    if (jobForm) {
      jobForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = document.getElementById('job-title').value;
        const desc = document.getElementById('job-desc').value;
        const link = document.getElementById('job-link').value;
        const minStatus = document.getElementById('job-criteria').value;
        const branch = document.getElementById('job-branch') ? document.getElementById('job-branch').value : 'Any';
        
        const jobs = getJobs();
        jobs.push({
          id: 'job_' + Date.now(),
          title,
          description: desc,
          applyLink: link,
          criteria: { minStatus, branch }
        });
        
        saveJobs(jobs);
        showToast('Job posted successfully!');
        jobForm.reset();
      });
    }
  });
}

// --- Student Page Logic ---
if (window.location.pathname.endsWith('student.html')) {
  document.addEventListener('DOMContentLoaded', async () => {
    await initData();
    
    // Refresh student data from localStorage
    const cachedUser = getCurrentUser();
    if (!cachedUser || cachedUser.role !== 'student') {
      window.location.href = 'index.html';
      return;
    }
    
    const users = getUsers();
    const currentUser = users.find(u => u.uid === cachedUser.uid);
    if (!currentUser) return logout();

    document.getElementById('logout-btn').addEventListener('click', logout);

    // Sidebar navigation
    const navProfile = document.getElementById('nav-profile');
    const navJobs = document.getElementById('nav-jobs');
    const secProfile = document.getElementById('section-profile');
    const secJobs = document.getElementById('section-jobs');

    navProfile.addEventListener('click', () => {
      navProfile.classList.add('active');
      navJobs.classList.remove('active');
      secProfile.classList.remove('hidden');
      secJobs.classList.add('hidden');
    });

    navJobs.addEventListener('click', () => {
      navJobs.classList.add('active');
      navProfile.classList.remove('active');
      secJobs.classList.remove('hidden');
      secProfile.classList.add('hidden');
      renderJobs();
    });

    // Populate Profile
    document.getElementById('s-name').innerText = currentUser.name;
    document.getElementById('s-usn').innerText = currentUser.usn;
    document.getElementById('s-branch').innerText = currentUser.branch;
    
    // Status Badge
    const statusEl = document.getElementById('s-status');
    statusEl.innerHTML = `<span class="badge badge-${currentUser.status.replace(' ', '-')}">${currentUser.status.toUpperCase()}</span>`;
    
    const placementEl = document.getElementById('s-placement');
    const pStatus = currentUser.placementStatus;
    if (pStatus && pStatus.isPlaced) {
      placementEl.innerHTML = `<span class="badge badge-success">Placed at ${pStatus.company || 'Company'} (${pStatus.type})</span>`;
    } else {
      placementEl.innerHTML = `<span class="badge badge-neutral">Not Placed</span>`;
    }

    // Dynamic Exams Render
    const examsGrid = document.getElementById('s-exams-grid');
    const exams = getExams();
    examsGrid.innerHTML = '';
    
    if (exams.length === 0) {
      examsGrid.innerHTML = '<p class="text-muted">No exams assigned yet.</p>';
    } else {
      exams.forEach(ex => {
        const score = (currentUser.examScores && currentUser.examScores[ex.id]) || 0;
        const div = document.createElement('div');
        div.className = 'stat-card';
        div.innerHTML = `
          <div class="stat-label">${ex.title}</div>
          <div class="stat-value">${score} <span style="font-size: 0.875rem; color: var(--text-muted); font-weight: 400;">/ ${ex.maxMarks}</span></div>
        `;
        examsGrid.appendChild(div);
      });
    }
    
    const avg = calculateAverage(currentUser.examScores, exams).toFixed(2);
    document.getElementById('s-avg').innerText = avg + '%';

    // Render Jobs
    function renderJobs() {
      const jobs = getJobs();
      const jobsGrid = document.getElementById('jobs-grid');
      jobsGrid.innerHTML = '';
      
      const visibleJobs = jobs.filter(job => 
        job.criteria.branch === 'Any' || (job.criteria.branch.toLowerCase() === currentUser.branch.toLowerCase())
      );
      
      if (visibleJobs.length === 0) {
        jobsGrid.innerHTML = '<p class="text-muted">No jobs available for your branch at the moment.</p>';
        return;
      }

      visibleJobs.forEach(job => {
        const card = document.createElement('div');
        card.className = 'card';
        
        const isEligible = isEligibleForJob(currentUser.status, job.criteria.minStatus);
        
        card.innerHTML = `
          <h3>${job.title}</h3>
          <p class="text-muted mb-4" style="font-size: 0.875rem;">${job.description}</p>
          <div class="mb-4">
            <span style="font-size: 0.75rem; color: var(--text-muted); display: block; margin-bottom: 0.25rem;">Required Parameters:</span>
            <span class="badge badge-${job.criteria.minStatus.replace(' ', '-')}">${job.criteria.minStatus.toUpperCase()}</span>
            <span class="badge badge-neutral">${job.criteria.branch || 'Any'} Branch</span>
          </div>
          ${isEligible 
            ? `<a href="${job.applyLink}" target="_blank" class="btn btn-primary btn-block">Apply Now</a>`
            : `<button class="btn btn-secondary btn-block" disabled style="opacity: 0.6; cursor: not-allowed;">Not Eligible for this Role</button>`
          }
        `;
        jobsGrid.appendChild(card);
      });
    }
  });
}
