import React from "react";
import { createRoot } from "react-dom/client";
import DeveloperCreditsPopup from "./DeveloperCreditsPopup";

// This is a separate Vite entry point, not imported by the main application.
// A failure while loading or rendering the SETHIS app cannot prevent this popup
// entry point from mounting.
const excludedPaths = [
  "/admin",
  "/support-desk",
  "/gift-box-preview",
  "/avatar-diagnostic",
  "/avatar-animation-test",
  "/football-runner-preview",
];
const path = window.location.pathname;
const excluded = excludedPaths.some(
  (item) => path === item || (item === "/admin" && path.startsWith("/admin/"))
);

if (!excluded && !document.getElementById("developer-credits-root")) {
  const host = document.createElement("div");
  host.id = "developer-credits-root";
  document.body.appendChild(host);

  createRoot(host).render(
    <React.StrictMode>
      <DeveloperCreditsPopup />
    </React.StrictMode>
  );
}
