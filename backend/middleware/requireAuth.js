const jwt = require("jsonwebtoken");
const Institution = require("../models/Institution");

module.exports = async function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";

  if (!header.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Login required" });
  }

  try {
    const token = header.slice(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"]
    });

    const institution = await Institution.findById(decoded.sub);

      if (!institution) {
      return res.status(401).json({ error: "Account not found" });
    }

    if (institution.accountStatus === "suspended") {
      return res.status(403).json({
        error: "This account has been suspended. Contact the administrator."
      });
    }

    req.institution = institution;
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
};