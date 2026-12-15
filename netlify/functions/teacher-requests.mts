import { admin, getUser, verifyRequestOrigin } from "@netlify/identity";
import type { Config } from "@netlify/functions";

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

function isSiteAdministrator(user: Awaited<ReturnType<typeof getUser>>) {
  if (!user?.email) return false;
  const configuredEmail = Netlify.env.get("LEARNLIT_ADMIN_EMAIL")?.trim().toLowerCase();
  return Boolean(
    user.roles?.includes("admin") ||
    (configuredEmail && user.email.trim().toLowerCase() === configuredEmail)
  );
}

export default async (req: Request) => {
  try {
    const user = await getUser();
    if (!user) return json({ error: "Sign in is required." }, 401);
    if (!isSiteAdministrator(user)) return json({ error: "Only the Learn.lit site administrator can review teacher applications." }, 403);

    if (req.method === "GET") {
      const allUsers = await admin.listUsers({ page: 1, perPage: 100 });
      const requests = allUsers
        .filter(candidate => {
          const roles = candidate.roles || [];
          const application = candidate.userMetadata?.teacherApplication as Record<string, unknown> | undefined;
          return roles.includes("guest") && application?.status === "pending";
        })
        .map(candidate => ({
          userId: candidate.id,
          name: String(candidate.userMetadata?.full_name || candidate.name || "Applicant"),
          email: candidate.email || "",
          application: candidate.userMetadata?.teacherApplication || {},
          submittedAt: candidate.createdAt || ""
        }));
      return json({ requests });
    }

    if (req.method === "POST") {
      verifyRequestOrigin(req);
      const body = await req.json() as { userId?: string; decision?: string };
      if (!body.userId || !["approve", "reject"].includes(body.decision || "")) {
        return json({ error: "A user ID and approve/reject decision are required." }, 400);
      }
      const target = await admin.getUser(body.userId);
      const roles = target.roles || [];
      const application = target.userMetadata?.teacherApplication as Record<string, unknown> | undefined;
      if (!roles.includes("guest") || !application || application.status !== "pending") {
        return json({ error: "This application is no longer pending." }, 409);
      }

      const approved = body.decision === "approve";
      await admin.updateUser(target.id, {
        app_metadata: {
          ...(target.appMetadata || {}),
          roles: approved ? ["teacher"] : ["guest"]
        },
        user_metadata: {
          ...(target.userMetadata || {}),
          teacherApplication: {
            ...application,
            status: approved ? "approved" : "rejected",
            reviewedAt: new Date().toISOString(),
            reviewedBy: user.email
          }
        }
      });

      return json({
        success: true,
        role: approved ? "teacher" : "guest",
        message: approved
          ? "Teacher approved. The applicant must log out and log in again (or refresh the session) before the new role takes effect."
          : "Application declined. The applicant remains in Guest Mode."
      });
    }

    return json({ error: "Method not allowed." }, 405);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Request failed." }, 500);
  }
};

export const config: Config = {
  path: "/api/teacher-requests",
  method: ["GET", "POST"]
};
