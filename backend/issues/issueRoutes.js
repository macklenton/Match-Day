const express = require("express");

const COLLECTION = "customerIssues";

const ALLOWED_CATEGORIES = [
  "general",
  "booking",
  "payment",
  "ticket",
  "feedback",
  "other",
];

const ALLOWED_STATUSES = ["open", "in_progress", "resolved"];
const ALLOWED_PRIORITIES = ["low", "normal", "high", "urgent"];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function toIso(value) {
  if (!value) return null;

  if (typeof value.toDate === "function") {
    return value.toDate().toISOString();
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  return null;
}

function serializeIssue(doc) {
  const data = doc.data();

  return {
    issueId: doc.id,
    name: data.name || "",
    email: data.email || "",
    subject: data.subject || "",
    category: data.category || "other",
    message: data.message || "",
    priority: data.priority || "normal",
    status: data.status || "open",
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
    resolvedAt: toIso(data.resolvedAt),
  };
}

function createIssueRoutes({
  db,
  FieldValue,
  verifyFirebaseToken,
  verifyAdmin,
}) {
  const router = express.Router();

  // --------------------------------------------------
  // PUBLIC: SUBMIT CUSTOMER ISSUE
  // --------------------------------------------------

  router.post("/issues", async (req, res) => {
    try {
      const { name, email, subject, category, message, website } =
        req.body || {};

      // Honeypot field: bots that fill it are rejected.
      if (website) {
        return res.status(400).json({
          success: false,
          message: "Unable to submit this enquiry.",
        });
      }

      const cleanName = typeof name === "string" ? name.trim() : "";
      const cleanEmail =
        typeof email === "string" ? email.trim().toLowerCase() : "";
      const cleanSubject = typeof subject === "string" ? subject.trim() : "";
      const cleanCategory =
        typeof category === "string" ? category.trim().toLowerCase() : "";
      const cleanMessage = typeof message === "string" ? message.trim() : "";

      if (
        cleanName.length < 2 ||
        cleanName.length > 100 ||
        !EMAIL_PATTERN.test(cleanEmail) ||
        cleanEmail.length > 254 ||
        cleanSubject.length < 2 ||
        cleanSubject.length > 120 ||
        !ALLOWED_CATEGORIES.includes(cleanCategory) ||
        cleanMessage.length < 10 ||
        cleanMessage.length > 4000
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Please provide valid contact details and a message between 10 and 4000 characters.",
        });
      }

      const issueRef = await db.collection(COLLECTION).add({
        name: cleanName,
        email: cleanEmail,
        subject: cleanSubject,
        category: cleanCategory,
        message: cleanMessage,
        priority: "normal",
        status: "open",
        source: "contact_form",
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
        resolvedAt: null,
        resolvedBy: null,
      });

      return res.status(201).json({
        success: true,
        message: "Your message has been submitted successfully.",
        issueId: issueRef.id,
      });
    } catch (error) {
      console.error("Customer issue submission failed:", error.message);

      return res.status(500).json({
        success: false,
        message: "We could not submit your enquiry. Please try again.",
      });
    }
  });

  // All routes below this point require an authenticated admin.
  router.use("/admin/issues", verifyFirebaseToken, verifyAdmin);

  // ADMIN: ISSUE ANALYTICS
  router.get("/admin/issues/analytics", async (req, res) => {
    try {
      const snapshot = await db.collection(COLLECTION).get();
      const issues = snapshot.docs.map((doc) => doc.data());

      const summary = {
        total: issues.length,
        unresolved: issues.filter((issue) => issue.status !== "resolved")
          .length,
        resolved: issues.filter((issue) => issue.status === "resolved").length,
        urgent: issues.filter(
          (issue) => issue.priority === "urgent" && issue.status !== "resolved",
        ).length,
      };

      const categoryCounts = {};
      const priorityCounts = {};

      issues.forEach((issue) => {
        const category = issue.category || "other";
        const priority = issue.priority || "normal";

        categoryCounts[category] = (categoryCounts[category] || 0) + 1;

        priorityCounts[priority] = (priorityCounts[priority] || 0) + 1;
      });

      const byCategory = Object.entries(categoryCounts).map(
        ([category, count]) => ({ category, count }),
      );

      const byPriority = Object.entries(priorityCounts).map(
        ([priority, count]) => ({ priority, count }),
      );

      const today = new Date();
      today.setUTCHours(0, 0, 0, 0);

      const dailyTrend = [];

      for (let i = 6; i >= 0; i--) {
        const date = new Date(today);
        date.setUTCDate(date.getUTCDate() - i);

        const dateKey = date.toISOString().slice(0, 10);

        dailyTrend.push({
          date: dateKey,
          created: 0,
          resolved: 0,
        });
      }

      const trendMap = new Map(dailyTrend.map((day) => [day.date, day]));

      issues.forEach((issue) => {
        const createdAt = toIso(issue.createdAt);
        const resolvedAt = toIso(issue.resolvedAt);

        if (createdAt) {
          const day = trendMap.get(createdAt.slice(0, 10));
          if (day) day.created++;
        }

        if (resolvedAt) {
          const day = trendMap.get(resolvedAt.slice(0, 10));
          if (day) day.resolved++;
        }
      });

      return res.json({
        success: true,
        analytics: {
          summary,
          byCategory,
          byPriority,
          dailyTrend,
        },
      });
    } catch (error) {
      console.error("Issue analytics failed:", error.message);

      return res.status(500).json({
        success: false,
        message: "Unable to calculate customer issue analytics.",
      });
    }
  });

  // --------------------------------------------------
  // ADMIN: LIST CUSTOMER ISSUES
  // --------------------------------------------------

  router.get("/admin/issues", async (req, res) => {
    try {
      const snapshot = await db.collection(COLLECTION).get();

      const issues = snapshot.docs.map(serializeIssue).sort((a, b) => {
        return (
          new Date(b.createdAt || 0).getTime() -
          new Date(a.createdAt || 0).getTime()
        );
      });

      return res.json({
        success: true,
        issues,
      });
    } catch (error) {
      console.error("Customer issue listing failed:", error.message);

      return res.status(500).json({
        success: false,
        message: "Unable to load customer issues.",
      });
    }
  });

  // --------------------------------------------------
  // ADMIN: UPDATE ISSUE STATUS / PRIORITY
  // --------------------------------------------------

  router.patch("/admin/issues/:issueId", async (req, res) => {
    try {
      const { issueId } = req.params;
      const { status, priority } = req.body || {};

      const updates = {};

      if (status !== undefined) {
        if (!ALLOWED_STATUSES.includes(status)) {
          return res.status(400).json({
            success: false,
            message: "Invalid issue status.",
          });
        }

        updates.status = status;

        if (status === "resolved") {
          updates.resolvedAt = FieldValue.serverTimestamp();
          updates.resolvedBy = req.user.uid;
        } else {
          updates.resolvedAt = FieldValue.delete();
          updates.resolvedBy = FieldValue.delete();
        }
      }

      if (priority !== undefined) {
        if (!ALLOWED_PRIORITIES.includes(priority)) {
          return res.status(400).json({
            success: false,
            message: "Invalid issue priority.",
          });
        }

        updates.priority = priority;
      }

      if (Object.keys(updates).length === 0) {
        return res.status(400).json({
          success: false,
          message: "No valid changes were supplied.",
        });
      }

      updates.updatedAt = FieldValue.serverTimestamp();
      updates.updatedBy = req.user.uid;

      const issueRef = db.collection(COLLECTION).doc(issueId);
      const issueSnapshot = await issueRef.get();

      if (!issueSnapshot.exists) {
        return res.status(404).json({
          success: false,
          message: "Customer issue not found.",
        });
      }

      await issueRef.update(updates);

      const updatedSnapshot = await issueRef.get();

      return res.json({
        success: true,
        issue: serializeIssue(updatedSnapshot),
      });
    } catch (error) {
      console.error("Customer issue update failed:", error.message);

      return res.status(500).json({
        success: false,
        message: "Unable to update this customer issue.",
      });
    }
  });

  return router;
}

module.exports = createIssueRoutes;
