import { AuditAction } from "@prisma/client";

export interface AuditLogLike {
  action: AuditAction | string;
  entityType: string;
  details?: any;
  actor?: {
    name?: string | null;
    email?: string | null;
  } | null;
}

/**
 * Generates a clean, readable English summary from an AuditLog's action, entityType, and details JSON.
 */
export function formatAuditSummary(log: AuditLogLike): string {
  const { action, entityType, details } = log;
  const d = typeof details === "object" && details !== null ? details : {};

  // Custom bulk or explicit messages
  if (d.message && typeof d.message === "string") {
    return d.message;
  }

  switch (action) {
    case AuditAction.ASSIGN: {
      if (entityType === "HardwareAsset") {
        const target = d.assignedToName || d.assignedTo || d.assignedToEmail || "employee";
        const tag = d.assetTag || "Hardware asset";
        const model = d.model ? ` (${d.model})` : "";
        const notes = d.notes ? ` — Notes: ${d.notes}` : "";
        return `Assigned ${tag}${model} to ${target}${notes}`;
      }
      if (entityType === "LicenseSeat") {
        const target = d.userName || d.userEmail || "employee";
        const license = d.licenseName || "SaaS license";
        return `Allocated seat on ${license} to ${target}`;
      }
      const target = d.assignedToName || d.assignedTo || d.userName || "employee";
      return `Assigned ${d.name || d.assetTag || entityType} to ${target}`;
    }

    case AuditAction.RETURN: {
      if (entityType === "HardwareAsset") {
        const prev = d.previousAssigneeName || d.offboardedUserName || d.previousAssigneeEmail || "employee";
        const tag = d.assetTag || "Hardware asset";
        const reason = d.reason ? ` (${d.reason})` : "";
        const notes = d.notes ? ` — Notes: ${d.notes}` : "";
        return `Returned ${tag} from ${prev}${reason}${notes}`;
      }
      if (entityType === "LicenseSeat") {
        const target = d.userName || d.offboardedUserName || d.userEmail || "employee";
        const license = d.licenseName || "SaaS license";
        const reason = d.reason ? ` (${d.reason})` : "";
        return `Revoked seat on ${license} for ${target}${reason}`;
      }
      return `Returned ${d.name || d.assetTag || entityType}`;
    }

    case AuditAction.MAINTENANCE: {
      const tag = d.assetTag || "asset";
      const title = d.ticketTitle || d.title || "ticket";
      const costInfo = d.cost ? ` [Cost: $${Number(d.cost).toFixed(2)}]` : "";

      if (d.event === "TICKET_CREATED") {
        return `Logged maintenance ticket "${title}" for ${tag} (${d.type || "REPAIR"})${costInfo}`;
      }
      if (d.event === "EMPLOYEE_REPORTED_ISSUE") {
        return `Employee reported issue for ${tag}: "${title}"`;
      }
      if (d.event === "STATUS_UPDATE") {
        return `Updated maintenance ticket "${title}" on ${tag} (${d.oldStatus || "OPEN"} → ${d.newStatus || "UPDATED"})${costInfo}`;
      }
      return `Maintenance recorded for ${tag}: "${title}" (${d.status || d.type || "Ticket"})${costInfo}`;
    }

    case AuditAction.STATUS_CHANGE: {
      if (entityType === "User") {
        if (d.event === "OFFBOARDED") {
          const reclaimed = d.reclaimedAssetsCount ?? 0;
          const revoked = d.revokedLicensesCount ?? 0;
          return `Offboarded ${d.targetUserName || "user"} (reclaimed ${reclaimed} assets, revoked ${revoked} licenses)`;
        }
        return `Changed status of user ${d.targetUserName || d.targetUserEmail || "account"}`;
      }
      if (entityType === "HardwareAsset") {
        const tag = d.assetTag || "Hardware asset";
        const transition = d.oldStatus && d.newStatus ? ` (${d.oldStatus} → ${d.newStatus})` : "";
        const reason = d.reason ? ` — ${d.reason}` : "";
        const notes = d.notes ? ` [${d.notes}]` : "";
        return `Status changed for ${tag}${transition}${reason}${notes}`;
      }
      if (entityType === "SaaSLicense") {
        const name = d.name || "SaaS license";
        const transition = d.oldStatus && d.newStatus ? ` (${d.oldStatus} → ${d.newStatus})` : "";
        return `Status changed for ${name}${transition}`;
      }
      return `Changed status of ${entityType} (${d.oldStatus || "Previous"} → ${d.newStatus || "New"})`;
    }

    case AuditAction.CREATE: {
      if (entityType === "HardwareAsset") {
        return `Created asset ${d.assetTag || ""}${d.model ? ` (${d.model})` : ""}${d.cost ? ` — $${Number(d.cost).toFixed(2)}` : ""}`;
      }
      if (entityType === "SaaSLicense") {
        return `Created SaaS license "${d.name || ""}" with ${d.totalSeats || 1} seats`;
      }
      if (entityType === "User") {
        return `Created user account for ${d.name || d.email || "new user"}`;
      }
      if (entityType === "MaintenanceLog") {
        return `Created maintenance ticket "${d.ticketTitle || "Ticket"}" for ${d.assetTag || "asset"}`;
      }
      return `Created new ${entityType}${d.name ? ` "${d.name}"` : ""}`;
    }

    case AuditAction.UPDATE: {
      if (d.event === "PASSWORD_CHANGED") {
        return `Password updated for ${d.email || "user"}`;
      }
      if (entityType === "HardwareAsset") {
        const modelChange = d.oldModel && d.newModel && d.oldModel !== d.newModel
          ? ` (model changed: ${d.oldModel} → ${d.newModel})`
          : "";
        return `Updated asset ${d.assetTag || ""}${modelChange}`;
      }
      if (entityType === "SaaSLicense") {
        const seatsChange = d.oldTotalSeats && d.newTotalSeats && d.oldTotalSeats !== d.newTotalSeats
          ? ` (seats: ${d.oldTotalSeats} → ${d.newTotalSeats})`
          : "";
        return `Updated license "${d.name || ""}"${seatsChange}`;
      }
      if (entityType === "User") {
        return `Updated profile for ${d.name || d.email || "user"}`;
      }
      return `Updated ${entityType}`;
    }

    case AuditAction.DELETE: {
      if (entityType === "HardwareAsset") {
        return `Deleted hardware asset ${d.assetTag || ""}${d.model ? ` (${d.model})` : ""}`;
      }
      if (entityType === "SaaSLicense") {
        const seats = d.deletedSeatsCount ? ` (revoked ${d.deletedSeatsCount} seats)` : "";
        return `Deleted SaaS license "${d.name || ""}"${seats}`;
      }
      return `Deleted ${entityType}${d.name || d.assetTag ? ` (${d.name || d.assetTag})` : ""}`;
    }

    case AuditAction.LOGIN: {
      return `User logged in (${d.email || log.actor?.email || "session"})`;
    }

    default:
      break;
  }

  // Generic fallback: format key values
  const readableEntries = Object.entries(d)
    .filter(([key]) => !["id", "passwordHash"].includes(key))
    .slice(0, 3)
    .map(([k, v]) => `${k}: ${String(v)}`)
    .join(", ");

  return readableEntries ? `${action} ${entityType}: ${readableEntries}` : `${action} on ${entityType}`;
}
