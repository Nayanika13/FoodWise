
const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema({
  actorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Institution",
    required: true,
    immutable: true
  },
  actorName: {
    type: String,
    required: true,
    trim: true,
    immutable: true
  },
  targetUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Institution",
    required: true,
    immutable: true
  },
  targetInstitutionName: {
    type: String,
    required: true,
    trim: true,
    immutable: true
  },
  targetEmail: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    immutable: true
  },
  targetRole: {
    type: String,
    required: true,
    immutable: true
  },
  action: {
    type: String,
    enum: ["ACCOUNT_SUSPENDED", "ACCOUNT_REACTIVATED"],
    required: true,
    immutable: true
  },
  reason: {
    type: String,
    required: true,
    trim: true,
    maxlength: 500,
    immutable: true
  },
  createdAt: {
    type: Date,
    default: Date.now,
    immutable: true
  }
});

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ targetUserId: 1, createdAt: -1 });

module.exports = mongoose.model("AuditLog", auditLogSchema);
