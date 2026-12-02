
module.exports = function requireAdmin(req, res, next) {
  if (!req.institution) {
    return res.status(401).json({
      error: "Authentication required"
    });
  }

  if (req.institution.role !== "Admin") {
    return res.status(403).json({
      error: "Administrator access required"
    });
  }

  next();
};
