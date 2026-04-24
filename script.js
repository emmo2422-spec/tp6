// --- State Management ---
let students = JSON.parse(localStorage.getItem('sgm_students')) || [];

// --- DOM Elements ---
// Tabs
const tabBtns = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');

// Forms
const studentForm = document.getElementById('student-form');
const gradeForm = document.getElementById('grade-form');

// Inputs
const studentNameInput = document.getElementById('student-name');
const studentMajorInput = document.getElementById('student-major');
const gradeStudentSelect = document.getElementById('grade-student');
const gradeSubjectInput = document.getElementById('grade-subject');
const gradeValueInput = document.getElementById('grade-value');

// Controls
const searchInput = document.getElementById('search-input');
const sortSelect = document.getElementById('sort-select');

// Actions
const btnExport = document.getElementById('btn-export');
const btnDemo = document.getElementById('btn-demo');
const btnClear = document.getElementById('btn-clear');

// Display
const tableBody = document.getElementById('table-body');
const emptyState = document.getElementById('empty-state');
const studentsTable = document.getElementById('students-table');

// Stats
const statStudents = document.getElementById('stat-students');
const statClassAvg = document.getElementById('stat-class-avg');
const statBestGrade = document.getElementById('stat-best-grade');
const statSuccessRate = document.getElementById('stat-success-rate');

// --- Initialization ---
function init() {
    updateStudentSelect();
    renderTable();
    updateStats();
}

// --- Event Listeners ---
// Tabs
tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        // Remove active class
        tabBtns.forEach(b => b.classList.remove('active'));
        tabContents.forEach(c => c.style.display = 'none');
        
        // Add active class
        btn.classList.add('active');
        document.getElementById(`${btn.dataset.tab}-tab`).style.display = 'block';
    });
});

// Forms
studentForm.addEventListener('submit', handleAddStudent);
gradeForm.addEventListener('submit', handleAddGrade);

// Controls
searchInput.addEventListener('input', renderTable);
sortSelect.addEventListener('change', renderTable);

// Actions
btnExport.addEventListener('click', exportCSV);
btnDemo.addEventListener('click', loadDemoData);
btnClear.addEventListener('click', clearAllData);

// --- Core Logic ---

function saveData() {
    localStorage.setItem('sgm_students', JSON.stringify(students));
    updateStudentSelect();
    renderTable();
    updateStats();
}

function handleAddStudent(e) {
    e.preventDefault();
    const name = studentNameInput.value.trim();
    const major = studentMajorInput.value.trim();
    
    if (name && major) {
        const newStudent = {
            id: Date.now().toString(36) + Math.random().toString(36).substr(2),
            name: name,
            major: major,
            grades: []
        };
        students.push(newStudent);
        saveData();
        studentForm.reset();
    }
}

function handleAddGrade(e) {
    e.preventDefault();
    const studentId = gradeStudentSelect.value;
    const subject = gradeSubjectInput.value.trim();
    const value = parseFloat(gradeValueInput.value);
    
    if (studentId && subject && !isNaN(value) && value >= 0 && value <= 20) {
        const student = students.find(s => s.id === studentId);
        if (student) {
            student.grades.push({
                subject: subject,
                value: value
            });
            saveData();
            
            // Reset only grade value and subject to allow rapid entry
            gradeSubjectInput.value = '';
            gradeValueInput.value = '';
            gradeSubjectInput.focus();
        }
    }
}

function deleteStudent(id) {
    if (confirm('Êtes-vous sûr de vouloir supprimer cet étudiant ?')) {
        students = students.filter(s => s.id !== id);
        saveData();
    }
}

function updateStudentSelect() {
    // Reset select
    gradeStudentSelect.innerHTML = '<option value="" disabled selected>Sélectionner un étudiant...</option>';
    
    // Sort students alphabetically for the dropdown
    const sortedStudents = [...students].sort((a, b) => a.name.localeCompare(b.name));
    
    sortedStudents.forEach(student => {
        const option = document.createElement('option');
        option.value = student.id;
        option.textContent = student.name;
        gradeStudentSelect.appendChild(option);
    });
}

function calculateStudentAvg(student) {
    if (student.grades.length === 0) return null;
    const sum = student.grades.reduce((acc, grade) => acc + grade.value, 0);
    return sum / student.grades.length;
}

function getMention(avg) {
    if (avg === null) return { text: '-', class: 'mention-none' };
    if (avg >= 16) return { text: 'Excellent', class: 'mention-excellent' };
    if (avg >= 14) return { text: 'Très Bien', class: 'mention-tresbien' };
    if (avg >= 12) return { text: 'Bien', class: 'mention-bien' };
    if (avg >= 10) return { text: 'Assez Bien', class: 'mention-assezbien' };
    if (avg >= 8) return { text: 'Passable', class: 'mention-passable' };
    return { text: 'Échec', class: 'mention-echec' };
}

// --- Rendering ---
function renderTable() {
    const searchTerm = searchInput.value.toLowerCase();
    const sortBy = sortSelect.value;
    
    // Filter
    let filteredStudents = students.filter(s => 
        s.name.toLowerCase().includes(searchTerm) || 
        s.major.toLowerCase().includes(searchTerm)
    );
    
    // Sort
    filteredStudents.sort((a, b) => {
        const avgA = calculateStudentAvg(a) || 0;
        const avgB = calculateStudentAvg(b) || 0;
        
        switch (sortBy) {
            case 'name-asc': return a.name.localeCompare(b.name);
            case 'name-desc': return b.name.localeCompare(a.name);
            case 'avg-desc': return avgB - avgA;
            case 'avg-asc': return avgA - avgB;
            default: return 0;
        }
    });
    
    // Render
    tableBody.innerHTML = '';
    
    if (filteredStudents.length === 0) {
        studentsTable.style.display = 'none';
        emptyState.style.display = 'block';
    } else {
        studentsTable.style.display = 'table';
        emptyState.style.display = 'none';
        
        filteredStudents.forEach((student, index) => {
            const avg = calculateStudentAvg(student);
            const mention = getMention(avg);
            
            const tr = document.createElement('tr');
            
            // Grades HTML
            let gradesHtml = '<div class="grades-list">';
            if (student.grades.length === 0) {
                gradesHtml += '<span class="text-muted" style="font-size:0.8rem">-</span>';
            } else {
                student.grades.forEach(g => {
                    gradesHtml += `<span class="grade-badge" title="${g.subject}">${g.subject.substring(0,3)}: <span class="grade-val">${g.value.toFixed(2)}</span></span>`;
                });
            }
            gradesHtml += '</div>';
            
            // Calculate avg text color class
            let avgClass = '';
            if (avg !== null) {
                avgClass = avg >= 10 ? 'text-green' : 'text-danger';
            }
            
            tr.innerHTML = `
                <td class="student-id">${index + 1}</td>
                <td class="student-name">${student.name}</td>
                <td class="student-major">${student.major}</td>
                <td>${gradesHtml}</td>
                <td class="avg-val ${avgClass}">${avg !== null ? avg.toFixed(2) : '-'}</td>
                <td><span class="mention-badge ${mention.class}">${mention.text}</span></td>
                <td>
                    <button class="action-btn" onclick="deleteStudent('${student.id}')" title="Supprimer">
                        <i class='bx bx-trash'></i>
                    </button>
                </td>
            `;
            tableBody.appendChild(tr);
        });
    }
}

function updateStats() {
    const totalStudents = students.length;
    statStudents.textContent = totalStudents;
    
    if (totalStudents === 0) {
        statClassAvg.textContent = '-';
        statBestGrade.textContent = '-';
        statSuccessRate.textContent = '0%';
        return;
    }
    
    let totalGradesCount = 0;
    let sumGrades = 0;
    let maxGrade = -1;
    let passingStudents = 0;
    let gradedStudents = 0;
    
    students.forEach(student => {
        const avg = calculateStudentAvg(student);
        if (avg !== null) {
            gradedStudents++;
            if (avg >= 10) passingStudents++;
            
            student.grades.forEach(g => {
                sumGrades += g.value;
                totalGradesCount++;
                if (g.value > maxGrade) maxGrade = g.value;
            });
        }
    });
    
    // Class average based on all grades globally or average of averages?
    // Let's use average of averages for class average
    let sumAverages = 0;
    students.forEach(student => {
        const avg = calculateStudentAvg(student);
        if (avg !== null) sumAverages += avg;
    });
    
    const classAvg = gradedStudents > 0 ? (sumAverages / gradedStudents).toFixed(2) : '-';
    statClassAvg.textContent = classAvg;
    statClassAvg.className = 'stat-value ' + (classAvg !== '-' ? (classAvg >= 10 ? 'text-green' : '') : '');
    
    statBestGrade.textContent = maxGrade >= 0 ? maxGrade.toFixed(2) : '-';
    
    const successRate = gradedStudents > 0 ? Math.round((passingStudents / gradedStudents) * 100) : 0;
    statSuccessRate.textContent = successRate + '%';
}

// --- Extra Features ---
function exportCSV() {
    if (students.length === 0) {
        alert("Aucune donnée à exporter.");
        return;
    }
    
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Nom,Filiere,Moyenne,Mention,Notes (Matiere:Note)\n";
    
    students.forEach(student => {
        const avg = calculateStudentAvg(student);
        const mention = getMention(avg).text;
        const avgStr = avg !== null ? avg.toFixed(2) : '';
        const gradesStr = student.grades.map(g => `${g.subject}:${g.value}`).join('|');
        
        const row = `"${student.name}","${student.major}","${avgStr}","${mention}","${gradesStr}"`;
        csvContent += row + "\r\n";
    });
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "student_grades.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function loadDemoData() {
    if (students.length > 0 && !confirm("Cela ajoutera des données de démonstration à vos données existantes. Continuer ?")) {
        return;
    }
    
    const demoStudents = [
        { id: "d1", name: "Alexandre Dupont", major: "INFO-L2", grades: [{subject: "Algo", value: 16.5}, {subject: "Web", value: 18}] },
        { id: "d2", name: "Sophie Martin", major: "INFO-L2", grades: [{subject: "Algo", value: 12}, {subject: "Web", value: 14}, {subject: "BDD", value: 15}] },
        { id: "d3", name: "Lucas Bernard", major: "MATH-L1", grades: [{subject: "Analyse", value: 8}, {subject: "Algèbre", value: 9.5}] },
        { id: "d4", name: "Emma Petit", major: "MATH-L1", grades: [{subject: "Analyse", value: 19}, {subject: "Algèbre", value: 17}] },
        { id: "d5", name: "Thomas Robert", major: "INFO-L2", grades: [] }
    ];
    
    // Regenerate IDs to avoid conflicts
    demoStudents.forEach(s => {
        s.id = Date.now().toString(36) + Math.random().toString(36).substr(2);
        students.push(s);
    });
    
    saveData();
}

function clearAllData() {
    if (confirm("ATTENTION : Voulez-vous vraiment effacer toutes les données ? Cette action est irréversible.")) {
        students = [];
        saveData();
    }
}

// Start
init();
