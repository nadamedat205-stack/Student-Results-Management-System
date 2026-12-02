const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const initSqlJs = require("sql.js");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
    secret: "student-results-secret-key",
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        maxAge: 1000 * 60 * 60
    }
}));

let db;
const databasePath = path.join(__dirname, "students.db");

function saveDatabase() {
    const data = db.export();
    fs.writeFileSync(databasePath, Buffer.from(data));
}

function getStudents() {
    const result = db.exec("SELECT * FROM students ORDER BY id DESC");

    if (result.length === 0) return [];

    const columns = result[0].columns;

    return result[0].values.map(row => {
        const student = {};
        columns.forEach((column, index) => {
            student[column] = row[index];
        });
        return student;
    });
}

// عرض كل الطلاب
app.get("/api/students", (req, res) => {
    res.json(getStudents());
});

// إضافة طالب جديد
app.post("/api/students", (req, res) => {
    try {
        const { name, grade1, grade2, grade3, attendance } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({
                message: "اسم الطالب مطلوب."
            });
        }

        const grades = [grade1, grade2, grade3, attendance];

        for (const grade of grades) {
            const number = Number(grade);

            if (
                grade === "" ||
                grade === null ||
                grade === undefined ||
                !Number.isFinite(number) ||
                number < 0 ||
                number > 100
            ) {
                return res.status(400).json({
                    message: "الدرجات ونسبة الحضور يجب أن تكون من 0 إلى 100."
                });
            }
        }

        db.run(
            `INSERT INTO students
            (name, grade1, grade2, grade3, attendance)
            VALUES (?, ?, ?, ?, ?)`,
            [
                name.trim(),
                Number(grade1),
                Number(grade2),
                Number(grade3),
                Number(attendance)
            ]
        );

        saveDatabase();

        const result = db.exec(
            "SELECT * FROM students WHERE id = last_insert_rowid()"
        );

        const columns = result[0].columns;
        const values = result[0].values[0];

        const student = {};
        columns.forEach((column, index) => {
            student[column] = values[index];
        });

        res.status(201).json({
            message: "تمت إضافة الطالب بنجاح.",
            student
        });

    } catch (error) {
        res.status(500).json({
            message: "حدث خطأ أثناء حفظ الطالب."
        });
    }
});

// Check whether an admin is logged in
function requireAdmin(req, res, next) {
    if (!req.session.adminId) {
        return res.status(401).json({
            message: "يجب تسجيل دخول الأدمن أولاً"
        });
    }

    next();
}

// Check current admin session
app.get("/api/admin/session", (req, res) => {
    if (!req.session.adminId) {
        return res.json({ loggedIn: false });
    }

    res.json({
        loggedIn: true,
        username: req.session.adminUsername
    });
});


app.post("/api/admin/login", (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({
                message: "اكتبي اسم المستخدم وكلمة المرور"
            });
        }

        const loginStmt = db.prepare(
            "SELECT id, username, password FROM admins WHERE username = ?"
        );

        loginStmt.bind([username]);

        const loginFound = loginStmt.step();
        const loginAdmin = loginFound ? loginStmt.getAsObject() : null;

        loginStmt.free();

        if (
            !loginAdmin ||
            !bcrypt.compareSync(password, loginAdmin.password)
        ) {
            return res.status(401).json({
                message: "اسم المستخدم أو كلمة المرور غير صحيحة"
            });
        }

        req.session.adminId = loginAdmin.id;
        req.session.adminUsername = loginAdmin.username;

        res.json({
            message: "تم تسجيل الدخول بنجاح",
            admin: { username: loginAdmin.username }
        });

    } catch (error) {
        console.error("Admin login error:", error);

        res.status(500).json({
            message: "حدث خطأ أثناء تسجيل الدخول"
        });
    }
});

// Admin logout
app.post("/api/admin/logout", (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({
                message: "حدث خطأ أثناء تسجيل الخروج"
            });
        }

        res.clearCookie("connect.sid");
        res.json({ message: "تم تسجيل الخروج" });
    });
});

async function startServer() {
    const SQL = await initSqlJs();

    if (fs.existsSync(databasePath)) {
        const fileBuffer = fs.readFileSync(databasePath);
        db = new SQL.Database(fileBuffer);
    } else {
        db = new SQL.Database();
    }

    db.run(`
        CREATE TABLE IF NOT EXISTS students (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            grade1 REAL NOT NULL,
            grade2 REAL NOT NULL,
            grade3 REAL NOT NULL,
            attendance REAL NOT NULL
        )
    `);

    db.run(`
        CREATE TABLE IF NOT EXISTS admins (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL
        )
    `);

    const adminExists = db.exec(
        "SELECT id FROM admins WHERE username = 'admin'"
    );

    if (
    adminExists.length === 0 ||
    adminExists[0].values.length === 0
) {
        const hashedPassword = await bcrypt.hash("Admin@12345", 10);

        db.run(
            "INSERT INTO admins (username, password) VALUES (?, ?)",
            ["admin", hashedPassword]
        );

        saveDatabase();
    }

    app.use(express.static(__dirname));

    app.listen(PORT, () => {
        console.log(`Server is running at http://localhost:${PORT}`);
    });
}

startServer().catch(error => {
    console.error("Server error:", error);
});
