// While neither CURSOR_APP_ID nor VERCEL is set, which is only your own dev server, a request without the identity header reads as this viewer, with simulated: true and an empty token. Nothing verified it. A published app never reads this file: the gate's signed header is the only viewer it trusts.

/** @type {import("./identity.js").DevViewer | null} */
export const DEV_VIEWER = {
  sub: "user:dev",
  email: "dev@example.com",
  name: "Dev Viewer",
  teamId: 1,
  teamRole: "admin",
};
