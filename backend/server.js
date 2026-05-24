require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const db = require("./db");
const { v4: uuidv4 } = require("uuid");
const multer = require("multer");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "../")));
app.use("/uploads", express.static("uploads"));

/* =========================
   FILE UPLOAD CONFIG
========================= */
const storage = multer.diskStorage({
  destination: "./uploads/",
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  }
});
const upload = multer({ storage });

app.delete("/files/:id", (req, res) => {
  db.query("DELETE FROM files WHERE id=?", [req.params.id],
    (err) => {
      if (err) return res.send(err);
      res.send("File deleted");
    });
});

app.delete("/folders/:id", (req, res) => {
  db.query("DELETE FROM folders WHERE id=?", [req.params.id],
    (err) => {
      if (err) return res.send(err);
      res.send("Folder deleted");
    });
});

app.put("/folders/:id", (req, res) => {
  db.query(
    "UPDATE folders SET name=? WHERE id=?",
    [req.body.name, req.params.id],
    (err) => {
      if (err) return res.send(err);
      res.send("Folder renamed");
    }
  );
});

/* =========================
   1. REGISTER API
========================= */
app.post("/register", (req, res) => {
  const { name, email, password } = req.body;

  const id = uuidv4();

  db.query(
    "INSERT INTO users (id, name, email, password) VALUES (?, ?, ?, ?)",
    [id, name, email, password],
    (err) => {
      if (err) {
        console.log("Register Error:", err);
        return res.send({ message: "Registration failed", error: err });
      }
      res.send({ message: "User registered successfully" });
    }
  );
});

/* =========================
   2. LOGIN API
========================= */
app.post("/login", (req, res) => {
  const { email, password } = req.body;

  db.query(
    "SELECT * FROM users WHERE email=? AND password=?",
    [email, password],
    (err, result) => {
      if (err) {
        console.log("Login Error:", err);
        return res.send({ message: "Login failed", error: err });
      }

      if (result.length > 0) {
        res.send(result[0]);
      } else {
        res.send({ message: "Invalid credentials" });
      }
    }
  );
});

/* =========================
   3. CREATE FOLDER API
========================= */
app.post("/folders", (req, res) => {
  const { user_id, name, relation, color } = req.body;

  db.query(
    "INSERT INTO folders VALUES (?, ?, ?, ?, ?, NOW())",
    [uuidv4(), user_id, name, relation, color],
    (err) => {
      if (err) return res.send(err);
      res.send("Folder created");
    }
  );
});

/* =========================
   4. GET FOLDERS
========================= */
app.get("/folders/:userId", (req, res) => {
  db.query(
    "SELECT * FROM folders WHERE user_id=?",
    [req.params.userId],
    (err, result) => {
      if (err) return res.send(err);
      res.send(result);
    }
  );
});

/* =========================
   5. FILE UPLOAD
========================= */
app.post("/upload", upload.single("file"), (req, res) => {
  const { user_id, folder_id, note } = req.body;

  db.query(
  "INSERT INTO files (id, user_id, folder_id, name, type, size, path, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())",
  [
    uuidv4(),
    user_id,
    folder_id,
    req.file.originalname,
    req.file.mimetype,
    req.file.size,
    req.file.path.replace(/\\/g, "/"),
    note
  ],
  (err) => {
    if (err) {
      console.log("Upload Error:", err);
      return res.send(err);
    }
    res.send("File uploaded");
  }
);
});

/* =========================
   START SERVER
========================= */
app.get("/files/:folderId", (req, res) => {
  const folderId = req.params.folderId;

  db.query(
    "SELECT * FROM files WHERE folder_id=?",
    [folderId],
    (err, result) => {
      if (err) return res.send(err);
      res.send(result);
    }
  );
});
// GET RECENT FILES FOR DASHBOARD
app.get("/files/user/:userId", (req, res) => {
  db.query(
    "SELECT * FROM files WHERE user_id=? ORDER BY created_at DESC LIMIT 5",
    [req.params.userId],
    (err, result) => {
      if (err) return res.send(err);
      res.send(result);
    }
  );
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});