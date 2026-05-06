// Predefined Classes
const CLASSES = [
    { id: 'c1', name: 'Electronics' },
    { id: 'c2', name: 'Physics' },
    { id: 'c3', name: 'Chemistry' },
    { id: 'c4', name: 'Python' },
    { id: 'c5', name: 'Maths' }
];

// State Management
const STATE = {
    people: JSON.parse(localStorage.getItem('attendpro_people')) || [],
    records: JSON.parse(localStorage.getItem('attendpro_records')) || {}
};

function saveState() {
    localStorage.setItem('attendpro_people', JSON.stringify(STATE.people));
    localStorage.setItem('attendpro_records', JSON.stringify(STATE.records));
    updateDashboard();
}

function generateId() {
    return Math.random().toString(36).substring(2, 9);
}

// Utility: Date & Time
function getTodayDateString() {
    const today = new Date();
    return today.toISOString().split('T')[0];
}

function getCurrentTime() {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDateString(dateStr) {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateStr).toLocaleDateString(undefined, options);
}

// DOM Elements
const views = document.querySelectorAll('.view');
const navItems = document.querySelectorAll('.nav-item');
const toastEl = document.getElementById('toast');
const toastMessage = document.getElementById('toast-message');

// Navigation
navItems.forEach(item => {
    item.addEventListener('click', () => {
        const targetId = item.getAttribute('data-target');
        navigateTo(targetId);
    });
});

function navigateTo(targetId, extraData = null) {
    navItems.forEach(nav => {
        if(nav.getAttribute('data-target') === targetId) {
            nav.classList.add('active');
        } else {
            nav.classList.remove('active');
        }
    });

    views.forEach(view => {
        view.classList.remove('active');
        if (view.id === targetId) {
            view.classList.add('active');
        }
    });

    if (targetId === 'dashboard') updateDashboard();
    if (targetId === 'people') renderPeopleList();
    if (targetId === 'attendance') initAttendanceView(extraData);
    if (targetId === 'history') initHistoryView();
}

// Toast Notification
function showToast(message) {
    toastMessage.textContent = message;
    toastEl.classList.add('show');
    setTimeout(() => {
        toastEl.classList.remove('show');
    }, 3000);
}

// Populate Class Dropdowns
function populateClassDropdowns() {
    const selects = ['new-person-class', 'edit-person-class', 'attendance-class', 'history-class'];
    selects.forEach(selectId => {
        const select = document.getElementById(selectId);
        if (!select) return;
        select.innerHTML = '';
        CLASSES.forEach(c => {
            const option = document.createElement('option');
            option.value = c.id;
            option.textContent = c.name;
            select.appendChild(option);
        });
    });
}

function getClassName(classId) {
    const c = CLASSES.find(c => c.id === classId);
    return c ? c.name : 'Unknown';
}

// --- Dashboard View ---
function updateDashboard() {
    const todayStr = getTodayDateString();
    document.getElementById('dashboard-date').textContent = formatDateString(todayStr);
    document.getElementById('stat-total-people').textContent = STATE.people.length;
    
    let present = 0, absent = 0;
    
    if (STATE.records[todayStr]) {
        const todayRecord = STATE.records[todayStr];
        Object.values(todayRecord).forEach(record => {
            // Handle backwards compatibility where record was just a string
            const status = typeof record === 'object' ? record.status : record;
            if (status === 'present') present++;
            if (status === 'absent') absent++;
        });
    }
    
    document.getElementById('stat-today-present').textContent = present;
    document.getElementById('stat-today-absent').textContent = absent;

    const dashboardClasses = document.getElementById('dashboard-classes');
    dashboardClasses.innerHTML = '';

    CLASSES.forEach(c => {
        const classStudents = STATE.people.filter(p => p.classId === c.id);
        
        const card = document.createElement('div');
        card.className = 'class-card';
        card.innerHTML = `
            <div class="class-icon">
                <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>
            </div>
            <h3>${c.name}</h3>
            <p>${classStudents.length} Students</p>
        `;
        
        card.addEventListener('click', () => {
            navigateTo('attendance', { classId: c.id });
        });

        dashboardClasses.appendChild(card);
    });
}

// --- People Management View ---
const addPersonForm = document.getElementById('add-person-form');
const newPersonNameInput = document.getElementById('new-person-name');
const newPersonClassSelect = document.getElementById('new-person-class');
const peopleListBody = document.getElementById('people-list-body');
const editModal = document.getElementById('edit-modal');
const editPersonForm = document.getElementById('edit-person-form');
const editPersonNameInput = document.getElementById('edit-person-name');
const editPersonClassSelect = document.getElementById('edit-person-class');
const editPersonIdInput = document.getElementById('edit-person-id');

if (addPersonForm) {
    addPersonForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = newPersonNameInput.value.trim();
        const classId = newPersonClassSelect.value;
        if (name && classId) {
            STATE.people.push({ id: generateId(), name, classId });
            saveState();
            newPersonNameInput.value = '';
            renderPeopleList();
            updateDashboard();
            showToast('Student added successfully');
        }
    });
}

function renderPeopleList() {
    peopleListBody.innerHTML = '';
    
    if (STATE.people.length === 0) {
        peopleListBody.innerHTML = `<tr><td colspan="3" style="text-align: center; color: var(--text-secondary);">No students added yet.</td></tr>`;
        return;
    }

    const sortedPeople = [...STATE.people].sort((a, b) => {
        const c1 = getClassName(a.classId);
        const c2 = getClassName(b.classId);
        if (c1 === c2) return a.name.localeCompare(b.name);
        return c1.localeCompare(c2);
    });

    sortedPeople.forEach(person => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${person.name}</strong></td>
            <td><span class="status-badge unmarked" style="background: var(--primary-light); color: var(--primary);">${getClassName(person.classId)}</span></td>
            <td class="actions-cell">
                <button class="icon-btn edit" onclick="openEditModal('${person.id}', '${person.name.replace(/'/g, "\\'")}', '${person.classId}')" title="Edit">
                    <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                </button>
                <button class="icon-btn delete" onclick="deletePerson('${person.id}')" title="Delete">
                    <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                </button>
            </td>
        `;
        peopleListBody.appendChild(tr);
    });
}

window.openEditModal = (id, name, classId) => {
    editPersonIdInput.value = id;
    editPersonNameInput.value = name;
    editPersonClassSelect.value = classId;
    editModal.classList.add('active');
};

document.getElementById('close-modal').addEventListener('click', () => editModal.classList.remove('active'));
document.getElementById('cancel-edit').addEventListener('click', () => editModal.classList.remove('active'));

if (editPersonForm) {
    editPersonForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = editPersonIdInput.value;
        const newName = editPersonNameInput.value.trim();
        const newClassId = editPersonClassSelect.value;
        
        if (newName && newClassId) {
            const index = STATE.people.findIndex(p => p.id === id);
            if (index !== -1) {
                STATE.people[index].name = newName;
                STATE.people[index].classId = newClassId;
                saveState();
                renderPeopleList();
                editModal.classList.remove('active');
                showToast('Student updated successfully');
            }
        }
    });
}

window.deletePerson = (id) => {
    if (confirm('Are you sure you want to remove this student?')) {
        STATE.people = STATE.people.filter(p => p.id !== id);
        saveState();
        renderPeopleList();
        updateDashboard();
        showToast('Student removed');
    }
};

// --- Smart Take Attendance View ---
const attendanceDateInput = document.getElementById('attendance-date');
const attendanceClassSelect = document.getElementById('attendance-class');
const attendanceStudentSelect = document.getElementById('attendance-student-select');
const btnPresent = document.getElementById('btn-present');
const btnAbsent = document.getElementById('btn-absent');
const liveAttendanceBody = document.getElementById('live-attendance-body');
const btnDownloadCSV = document.getElementById('btn-download-csv');
const btnClearAttendance = document.getElementById('btn-clear-attendance');

function initAttendanceView(extraData) {
    if (!attendanceDateInput.value) {
        attendanceDateInput.value = getTodayDateString();
    }
    if (extraData && extraData.classId) {
        attendanceClassSelect.value = extraData.classId;
    }
    populateStudentDropdown();
    renderLiveTableAndSummary();
}

if (attendanceClassSelect) {
    attendanceClassSelect.addEventListener('change', () => {
        populateStudentDropdown();
        renderLiveTableAndSummary();
    });
}

if (attendanceDateInput) {
    attendanceDateInput.addEventListener('change', renderLiveTableAndSummary);
}

function populateStudentDropdown() {
    const classId = attendanceClassSelect.value;
    const classStudents = STATE.people.filter(p => p.classId === classId).sort((a,b) => a.name.localeCompare(b.name));
    
    attendanceStudentSelect.innerHTML = '<option value="">-- Select Student --</option>';
    classStudents.forEach(p => {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.textContent = p.name;
        attendanceStudentSelect.appendChild(opt);
    });
}

function markAttendance(status) {
    const studentId = attendanceStudentSelect.value;
    const date = attendanceDateInput.value;
    const classId = attendanceClassSelect.value;
    
    if (!studentId) {
        showToast('Please select a student first');
        return;
    }
    if (!date) {
        showToast('Please select a date');
        return;
    }

    if (!STATE.records[date]) {
        STATE.records[date] = {};
    }

    STATE.records[date][studentId] = {
        status: status,
        time: getCurrentTime(),
        classId: classId
    };

    saveState();
    
    // Automatically select the next student in the dropdown
    const selectedIndex = attendanceStudentSelect.selectedIndex;
    if (selectedIndex > 0 && selectedIndex < attendanceStudentSelect.options.length - 1) {
        attendanceStudentSelect.selectedIndex = selectedIndex + 1;
    } else {
        attendanceStudentSelect.selectedIndex = 0; // Reset
    }

    renderLiveTableAndSummary();
    showToast(`Marked ${status} successfully`);
}

if (btnPresent) btnPresent.addEventListener('click', () => markAttendance('present'));
if (btnAbsent) btnAbsent.addEventListener('click', () => markAttendance('absent'));

function renderLiveTableAndSummary() {
    const date = attendanceDateInput.value;
    const classId = attendanceClassSelect.value;
    const classStudents = STATE.people.filter(p => p.classId === classId);
    
    const recordMap = STATE.records[date] || {};
    
    let presentCount = 0;
    let absentCount = 0;
    let totalCount = classStudents.length;

    liveAttendanceBody.innerHTML = '';

    // Loop through all students in this class
    classStudents.sort((a,b) => a.name.localeCompare(b.name)).forEach(student => {
        const record = recordMap[student.id];
        
        // If they have a record for today, show it in the table
        if (record) {
            const status = typeof record === 'object' ? record.status : record;
            const time = typeof record === 'object' && record.time ? record.time : '--:--';
            
            if (status === 'present') presentCount++;
            if (status === 'absent') absentCount++;

            const statusClass = status === 'present' ? 'present' : 'absent';
            const statusText = status.charAt(0).toUpperCase() + status.slice(1);

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${student.name}</strong></td>
                <td><span class="status-badge ${statusClass}">${statusText}</span></td>
                <td>${date}</td>
                <td>${time}</td>
            `;
            liveAttendanceBody.appendChild(tr);
        }
    });

    // Update Summary
    document.getElementById('att-summary-total').textContent = totalCount;
    document.getElementById('att-summary-present').textContent = presentCount;
    document.getElementById('att-summary-absent').textContent = absentCount;
    
    let percent = totalCount > 0 ? Math.round(((presentCount + absentCount) > 0 ? (presentCount / totalCount) * 100 : 0)) : 0;
    // Calculate percentage based on total students in the class.
    document.getElementById('att-summary-percent').textContent = `${percent}%`;

    // Show empty state if no records
    if (liveAttendanceBody.innerHTML === '') {
        liveAttendanceBody.innerHTML = `<tr><td colspan="4" style="text-align: center; color: var(--text-secondary);">No attendance recorded yet for this class today.</td></tr>`;
    }
}

if (btnDownloadCSV) {
    btnDownloadCSV.addEventListener('click', () => {
        const date = attendanceDateInput.value;
        const classId = attendanceClassSelect.value;
        const className = getClassName(classId);
        const classStudents = STATE.people.filter(p => p.classId === classId);
        const recordMap = STATE.records[date] || {};

        let csvContent = "data:text/csv;charset=utf-8,";
        csvContent += "Name,Status,Date,Time\n";

        classStudents.forEach(student => {
            const record = recordMap[student.id];
            if (record) {
                const status = typeof record === 'object' ? record.status : record;
                const time = typeof record === 'object' && record.time ? record.time : '--:--';
                csvContent += `${student.name},${status},${date},${time}\n`;
            }
        });

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `Attendance_${className.replace(/\s+/g, '_')}_${date}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    });
}

if (btnClearAttendance) {
    btnClearAttendance.addEventListener('click', () => {
        if (confirm('Are you sure you want to clear ALL attendance records for this class on this date?')) {
            const date = attendanceDateInput.value;
            const classId = attendanceClassSelect.value;
            const classStudents = STATE.people.filter(p => p.classId === classId);
            
            if (STATE.records[date]) {
                classStudents.forEach(student => {
                    delete STATE.records[date][student.id];
                });
                saveState();
                renderLiveTableAndSummary();
                showToast('Attendance cleared');
            }
        }
    });
}

// --- History View ---
const historyDateInput = document.getElementById('history-date');
const historyClassSelect = document.getElementById('history-class');
const historyEmptyState = document.getElementById('history-empty-state');
const historyDataContainer = document.getElementById('history-data-container');
const historyListBody = document.getElementById('history-list-body');

function initHistoryView() {
    if (!historyDateInput.value) {
        historyDateInput.value = getTodayDateString();
    }
    renderHistory();
}

if (historyDateInput) historyDateInput.addEventListener('change', renderHistory);
if (historyClassSelect) historyClassSelect.addEventListener('change', renderHistory);

function renderHistory() {
    const selectedDate = historyDateInput.value;
    const selectedClassId = historyClassSelect.value;
    const record = STATE.records[selectedDate];
    const classStudents = STATE.people.filter(p => p.classId === selectedClassId);

    if (classStudents.length === 0 || !record || Object.keys(record).length === 0) {
        historyEmptyState.classList.remove('hidden');
        historyDataContainer.classList.add('hidden');
        return;
    }

    const hasRecordForClass = classStudents.some(p => record[p.id]);

    if (!hasRecordForClass) {
        historyEmptyState.classList.remove('hidden');
        historyDataContainer.classList.add('hidden');
        return;
    }

    historyEmptyState.classList.add('hidden');
    historyDataContainer.classList.remove('hidden');

    let present = 0, absent = 0;
    historyListBody.innerHTML = '';

    classStudents.sort((a,b) => a.name.localeCompare(b.name)).forEach(person => {
        const studentRecord = record[person.id];
        
        if (studentRecord) {
            const status = typeof studentRecord === 'object' ? studentRecord.status : studentRecord;
            const time = typeof studentRecord === 'object' && studentRecord.time ? studentRecord.time : '--:--';
            
            if (status === 'present') present++;
            if (status === 'absent') absent++;

            const statusText = status.charAt(0).toUpperCase() + status.slice(1);
            
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${person.name}</strong></td>
                <td><span class="status-badge ${status}">${statusText}</span></td>
                <td>${time}</td>
            `;
            historyListBody.appendChild(tr);
        } else {
             const tr = document.createElement('tr');
             tr.innerHTML = `
                 <td><strong>${person.name}</strong></td>
                 <td><span class="status-badge unmarked">Not Marked</span></td>
                 <td>--:--</td>
             `;
             historyListBody.appendChild(tr);
        }
    });

    document.getElementById('history-summary-present').textContent = present;
    document.getElementById('history-summary-absent').textContent = absent;
}

// Initial Setup
populateClassDropdowns();
updateDashboard();
