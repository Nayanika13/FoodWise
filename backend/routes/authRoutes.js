const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Institution = require("../models/Institution");

const router = express.Router();

function publicProfile(institution) {
  return {
    id: institution._id,
    institutionName: institution.institutionName,
    role: institution.role,
    institutionType: institution.institutionType,
    contactName: institution.contactName,
    contactPhone: institution.contactPhone,
    address: institution.address,
    email: institution.email
  };
}

router.post("/register", async (req, res) => {
  try {
    const fields = [
      "institutionName", "role", "institutionType",
      "contactName", "contactPhone", "address",
      "email", "password"
    ];

    if (
      fields.some(
        (field) =>
          typeof req.body[field] !== "string" ||
          !req.body[field].trim()
      )
    ) {
      return res.status(400).json({
        message: "All registration fields are required"
      });
    }

    const {
      institutionName, role, institutionType,
      contactName, contactPhone, address,
      email, password
    } = req.body;

    if (!["Provider", "Retailer", "NGO"].includes(role)) {
      return res.status(400).json({
        message: "Invalid workspace role"
      });
    }

    if (
      password.length < 8 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        message: "Password must be at least 8 characters and at most 72 bytes"
      });
    }

   if (!process.env.JWT_SECRET) {
  return res.status(500).json({
    message: "JWT secret is not configured"
  });
}

const passwordHash = await bcrypt.hash(password, 12);

const institution = await Institution.create({
  institutionName,
  role,
  institutionType,
  contactName,
  contactPhone,
  address,
  email,
  passwordHash
});

const token = jwt.sign(
  { role: institution.role },
  process.env.JWT_SECRET,
  {
    subject: institution._id.toString(),
    expiresIn: "1h",
    algorithm: "HS256"
  }
);

return res.status(201).json({
  message: "Institution registered successfully",
  token,
  institution: publicProfile(institution)
});
   
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "Email already registered"
      });
    }

    console.error("Registration error:", error);
    return res.status(500).json({
      message: "Registration failed"
    });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password, role } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      typeof role !== "string"
    ) {
      return res.status(400).json({
        message: "Email, password and workspace are required"
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        message: "JWT secret is not configured"
      });
    }

    const institution = await Institution.findOne({
      email: email.trim().toLowerCase(),
      role
    }).select("+passwordHash");

      if (
      !institution ||
      !(await bcrypt.compare(password, institution.passwordHash))
    ) {
      return res.status(401).json({
        message: "Invalid login details or workspace"
      });
    }

    if (institution.accountStatus === "suspended") {
      return res.status(403).json({
        message: "This account has been suspended. Contact the administrator."
      });
    }

    const token = jwt.sign(
      { role: institution.role },
      process.env.JWT_SECRET,
      {
        subject: institution._id.toString(),
        expiresIn: "1h",
        algorithm: "HS256"
      }
    );

    return res.json({
      token,
      institution: publicProfile(institution)
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({
      message: "Login failed"
    });
  }
});

module.exports = router;