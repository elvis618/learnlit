import type { UserSignupEvent } from "@netlify/functions";

export default {
  userSignup(event: UserSignupEvent) {
    const adminEmail = Netlify.env.get("LEARNLIT_ADMIN_EMAIL")?.trim().toLowerCase();
    const email = event.user.email?.trim().toLowerCase();
    const application = event.user.userMetadata?.teacherApplication;
    const roles = email && adminEmail && email === adminEmail
      ? ["admin"]
      : application
        ? ["guest"]
        : ["learner"];

    // The role is stored in server-controlled app_metadata, not user-editable metadata.
    return {
      user: {
        ...event.user,
        appMetadata: {
          ...event.user.appMetadata,
          roles
        }
      }
    };
  }
};
