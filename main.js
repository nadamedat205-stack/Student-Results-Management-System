
"use strict";

// ==========================================
// 1. Student Class
// ==========================================

class Student {
    #name;
    #grade1;
    #grade2;
    #grade3;
    #attendance;

    constructor(name, grade1, grade2, grade3, attendance) {
        if (typeof name !== "string" || name.trim() === "") {
            throw new Error("من فضلك اكتبي اسم الطالب.");
        }

        this.#name = name.trim();
        this.grade1 = grade1;
        this.grade2 = grade2;
        this.grade3 = grade3;
        this.attendance = attendance;
    }

    validateValue(value, fieldName) {
        if (
            value === "" ||
            value === null ||
            value === undefined ||
            (typeof value === "string" && value.trim() === "")
        ) {
            throw new Error("حقل " + fieldName + " مطلوب.");
        }

        const number = Number(value);

        if (!Number.isFinite(number) || number < 0 || number > 100) {
            throw new Error(fieldName + " يجب أن تكون من 0 إلى 100.");
        }

        return number;
    }

    set grade1(value) {
        this.#grade1 = this.validateValue(value, "المادة الأولى");
    }

    set grade2(value) {
        this.#grade2 = this.validateValue(value, "المادة الثانية");
    }

    set grade3(value) {
        this.#grade3 = this.validateValue(value, "المادة الثالثة");
    }

    set attendance(value) {
        this.#attendance = this.validateValue(value, "نسبة الحضور");
    }

    get name() {
        return this.#name;
    }

    get grades() {
        return [this.#grade1, this.#grade2, this.#grade3];
    }

    get attendance() {
        return this.#attendance;
    }

    get average() {
        return (this.#grade1 + this.#grade2 + this.#grade3) / 3;
    }
}

// ==========================================
// 2. Students Array
// ==========================================

const studentsList = [];

// ==========================================
// 3. Get HTML Elements
// ==========================================

const studentName = document.getElementById("studentName");
const grade1 = document.getElementById("grade1");
const grade2 = document.getElementById("grade2");
const grade3 = document.getElementById("grade3");
const attendance = document.getElementById("attendance");

const addStudentBtn = document.getElementById("addStudentBtn");
const clearFormBtn = document.getElementById("clearFormBtn");
const graceBtn = document.getElementById("graceBtn");

const errorMessage = document.getElementById("errorMessage");
const successMessage = document.getElementById("successMessage");

const studentsTableBody = document.getElementById("studentsTableBody");
const emptyStudents = document.getElementById("emptyStudents");
const graceReport = document.getElementById("graceReport");

// ==========================================
// 4. Helper Functions
// ==========================================

function hideMessages() {
    errorMessage.textContent = "";
    successMessage.textContent = "";
    errorMessage.style.display = "none";
    successMessage.style.display = "none";
}

function clearForm() {
    studentName.value = "";
    grade1.value = "";
    grade2.value = "";
    grade3.value = "";
    attendance.value = "";
}

function showError(message) {
    errorMessage.textContent = message;
    errorMessage.style.display = "block";
}

function showSuccess(message) {
    successMessage.textContent = message;
    successMessage.style.display = "block";
}

function escapeHTML(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// ==========================================
// 5. Render Students
// ==========================================

function renderStudents() {
    studentsTableBody.innerHTML = "";

    studentsList.forEach(function (student, index) {
        const row = document.createElement("tr");

        const studentData = [
            index + 1,
            student.name,
            student.grades[0],
            student.grades[1],
            student.grades[2],
            student.attendance + "%",
            student.average.toFixed(2)
        ];

        studentData.forEach(function (value) {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        studentsTableBody.appendChild(row);
    });

    if (emptyStudents) {
        emptyStudents.style.display =
            studentsList.length === 0 ? "block" : "none";
    }

    updateStatistics();
}

// ==========================================
// 6. Load Students From Database
// ==========================================

async function loadStudents() {
    try {
        const response = await fetch("/api/students");

        if (!response.ok) {
            throw new Error("تعذر تحميل بيانات الطلاب.");
        }

        const data = await response.json();

        studentsList.length = 0;

        data.forEach(function (item) {
            const student = new Student(
                item.name,
                item.grade1,
                item.grade2,
                item.grade3,
                item.attendance
            );

            student.id = item.id;
            studentsList.push(student);
        });

        renderStudents();

    } catch (error) {
        showError(error.message);
    }
}

// ==========================================
// 7. Add Student To Database
// ==========================================

addStudentBtn.addEventListener("click", async function () {
    hideMessages();

    try {
        const student = new Student(
            studentName.value,
            grade1.value,
            grade2.value,
            grade3.value,
            attendance.value
        );

        addStudentBtn.disabled = true;

        const response = await fetch("/api/students", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name: student.name,
                grade1: student.grades[0],
                grade2: student.grades[1],
                grade3: student.grades[2],
                attendance: student.attendance
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "فشل حفظ الطالب.");
        }

        const savedStudent = result.student;

        const newStudent = new Student(
            savedStudent.name,
            savedStudent.grade1,
            savedStudent.grade2,
            savedStudent.grade3,
            savedStudent.attendance
        );

        newStudent.id = savedStudent.id;
        studentsList.push(newStudent);

        renderStudents();
        clearForm();

        showSuccess("تمت إضافة الطالب وحفظ بياناته في قاعدة البيانات بنجاح.");

    } catch (error) {
        showError(error.message);

    } finally {
        addStudentBtn.disabled = false;
    }
});

// ==========================================
// 8. Clear Form
// ==========================================

clearFormBtn.addEventListener("click", function () {
    clearForm();
    hideMessages();
});

// ==========================================
// 9. Update Statistics
// ==========================================

function updateStatistics() {
    const totalStudents = studentsList.length;

    document.getElementById("totalStudents").textContent = totalStudents;
    document.getElementById("addedStudents").textContent = totalStudents;

    const totalAverage = studentsList.reduce(function (sum, student) {
        return sum + student.average;
    }, 0);

    const overallAverage = totalStudents > 0
        ? totalAverage / totalStudents
        : 0;

    document.getElementById("overallAverage").textContent =
        overallAverage.toFixed(2);

    const graceStudents = studentsList.filter(function (student) {
        return student.average >= 40 && student.average <= 49;
    });

    document.getElementById("graceStudents").textContent =
        graceStudents.length;
}

// ==========================================
// 10. Grace Committee Report
// ==========================================

graceBtn.addEventListener("click", function () {
    const graceStudents = studentsList.filter(function (student) {
        return student.average >= 40 && student.average <= 49;
    });

    const studentsAfterGrace = graceStudents.map(function (student) {
        return {
            name: student.name,
            oldAverage: student.average,
            newAverage: Math.min(100, student.average + 5)
        };
    });

    const totalAverageAfterGrace = studentsAfterGrace.reduce(
        function (sum, student) {
            return sum + student.newAverage;
        },
        0
    );

    const finalAverage = studentsAfterGrace.length > 0
        ? totalAverageAfterGrace / studentsAfterGrace.length
        : 0;

    if (studentsAfterGrace.length === 0) {
        graceReport.innerHTML = `
            <div class="report-empty">
                <i class="fa-solid fa-circle-info"></i>
                <h4>تقرير لجنة الرأفة</h4>
                <p>لا يوجد طلاب مستحقون للجنة الرأفة حاليًا.</p>
                <strong>عدد الطلاب المستحقين: 0</strong>
            </div>
        `;
        return;
    }

    const studentsReport = studentsAfterGrace.map(function (student) {
        return `
            <tr>
                <td>${escapeHTML(student.name)}</td>
                <td>${student.oldAverage.toFixed(2)}</td>
                <td>${student.newAverage.toFixed(2)}</td>
            </tr>
        `;
    }).join("");

    graceReport.innerHTML = `
        <div class="grace-report-card">
            <div class="report-summary">
                <div>
                    <span>عدد الطلاب المستحقين</span>
                    <strong>${studentsAfterGrace.length}</strong>
                </div>
                <div>
                    <span>المتوسط بعد الرأفة</span>
                    <strong>${finalAverage.toFixed(2)}</strong>
                </div>
            </div>

            <h4>تفاصيل الطلاب المستحقين</h4>

            <div class="table-responsive">
                <table class="table text-center align-middle">
                    <thead>
                        <tr>
                            <th>اسم الطالب</th>
                            <th>المتوسط قبل الرأفة</th>
                            <th>المتوسط بعد الرأفة</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${studentsReport}
                    </tbody>
                </table>
            </div>
        </div>
    `;
});

// ==========================================
// 11. Sidebar Navigation
// ==========================================

const sidebarLinks = document.querySelectorAll(".sidebar-link");

sidebarLinks.forEach(function (link) {
    link.addEventListener("click", function () {
        sidebarLinks.forEach(function (item) {
            item.classList.remove("active");
        });

        link.classList.add("active");
    });
});

// ==========================================
// 12. Start Application
// ==========================================

loadStudents();

console.log("Student Results Management System is ready.");

// ================= ADMIN LOGIN =================

// Open admin login window
const adminLoginBtn = document.getElementById("adminLoginBtn");
const adminLogoutBtn = document.getElementById("adminLogoutBtn");
const adminLoginForm = document.getElementById("adminLoginForm");
const adminLoginModalElement = document.getElementById("adminLoginModal");

if (adminLoginBtn && adminLoginModalElement) {
    adminLoginBtn.addEventListener("click", () => {
        const modal = bootstrap.Modal.getOrCreateInstance(adminLoginModalElement);
        modal.show();
    });
}

// Show admin status
function updateAdminUI(loggedIn, username = "") {
    const adminName = document.getElementById("adminName");
    const adminStatus = document.getElementById("adminStatus");

    if (adminName) {
        adminName.textContent = loggedIn ? username : "زائر";
    }

    if (adminStatus) {
        adminStatus.textContent = loggedIn
            ? "Administrator"
            : "لم يتم تسجيل الدخول";
    }

    if (adminLoginBtn) {
        adminLoginBtn.style.display = loggedIn ? "none" : "inline-block";
    }

    if (adminLogoutBtn) {
        adminLogoutBtn.style.display = loggedIn ? "inline-block" : "none";
    }
}

// Check existing admin session
async function checkAdminSession() {
    try {
        const response = await fetch("/api/admin/session");
        const data = await response.json();

        updateAdminUI(data.loggedIn, data.username || "");
    } catch (error) {
        console.error("Admin session error:", error);
        updateAdminUI(false);
    }
}

// Admin login
if (adminLoginForm) {
    adminLoginForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const username = document.getElementById("adminUsername").value.trim();
        const password = document.getElementById("adminPassword").value;
        const message = document.getElementById("adminLoginMessage");
        const submitBtn = document.getElementById("adminSubmitBtn");

        message.classList.add("d-none");
        submitBtn.disabled = true;

        try {
            const response = await fetch("/api/admin/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ username, password })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "فشل تسجيل الدخول");
            }

            updateAdminUI(true, data.admin.username);

            bootstrap.Modal.getOrCreateInstance(adminLoginModalElement).hide();
            adminLoginForm.reset();

            alert("تم تسجيل دخول الأدمن بنجاح");
        } catch (error) {
            message.textContent = error.message;
            message.classList.remove("d-none");
        } finally {
            submitBtn.disabled = false;
        }
    });
}

// Admin logout
if (adminLogoutBtn) {
    adminLogoutBtn.addEventListener("click", async () => {
        try {
            const response = await fetch("/api/admin/logout", {
                method: "POST"
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "فشل تسجيل الخروج");
            }

            updateAdminUI(false);
            alert("تم تسجيل الخروج");
        } catch (error) {
            alert(error.message);
        }
    });
}

// Run session check
checkAdminSession();
