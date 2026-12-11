import { render } from "solid-js/web";
import { registerSW } from "virtual:pwa-register";
import "./index.css";
import SignInApp from "./signInApp";
import { applyResolvedTheme } from "./shared/theme-preference";
import { noteUpdateWaiting, promptUpdateIfWaiting, registerAcceptUpdate } from "./shell/appUpdate";

applyResolvedTheme();

const LIGHT_PATHS = new Set([
  "/",
  "/signin",
  "/signup",
  "/forgot-password",
  "/demo",
  "/demo/guest",
  "/welcome",
  "/pending-approval",
  "/auth/login",
  "/auth/reset-password",
  "/auth/callback",
  "/portal/login",
  "/portal/dashboard",
]);

function isLightShellPath(path: string) {
  if (LIGHT_PATHS.has(path)) return true;
  if (path === "/apply" || path.startsWith("/apply/")) return true;
  if (path === "/careers" || path.startsWith("/careers/")) return true;
  if (path === "/app/hr/client-portal" || path.startsWith("/app/hr/client-portal/")) return true;
  if (path === "/portal/dashboard" || path.startsWith("/portal/dashboard/")) return true;
  return false;
}

function consumeResumePath() {
  const resume = sessionStorage.getItem("bluearm:resume-path");
  if (!resume) return;
  sessionStorage.removeItem("bluearm:resume-path");
  if (!resume.startsWith("/app/") || resume.startsWith("//")) return;
  const here = `${window.location.pathname}${window.location.search}`;
  const onHub = window.location.pathname === "/app/production" || window.location.pathname === "/app/production/";
  if (onHub && here !== resume) window.location.replace(resume);
}

consumeResumePath();

let updateSW: (reloadPage?: boolean) => Promise<void> = async () => {};

registerAcceptUpdate(async () => {
  window.dispatchEvent(new Event("bluearm:before-update"));
  const path = `${window.location.pathname}${window.location.search}`;
  sessionStorage.setItem("bluearm:resume-path", path);
  if ("caches" in window) {
    const keys = await caches.keys();
    await Promise.all(keys.map((key) => caches.delete(key)));
  }
  await updateSW(true);
});

function startServiceWorker() {
  updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      noteUpdateWaiting();
    },
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      const check = () => void registration.update();
      check();
      window.setInterval(check, 60_000);
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState !== "visible") return;
        promptUpdateIfWaiting();
        check();
      });
    },
  });
}

function hideBootSplash() {
  const bootSplash = document.getElementById("boot-splash");
  if (!bootSplash) return;
  bootSplash.classList.add("is-done");
  window.setTimeout(() => bootSplash.remove(), 220);
}

function hideBootSplashWhenPainted() {
  const root = document.getElementById("root");
  const started = performance.now();
  const tick = () => {
    if (root?.querySelector("h1, header") || performance.now() - started > 2500) {
      hideBootSplash();
      return;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

const bootPath = window.location.pathname;
const lightShell = isLightShellPath(bootPath);
if (!lightShell && bootPath.startsWith("/app")) {
  void import("./shell/AppShell");
  if (bootPath === "/app/production" || bootPath.startsWith("/app/production/")) {
    void import("./modules/production/ProductionHubPage");
  }
}

if (lightShell) {
  render(() => <SignInApp />, document.getElementById("root")!);
  hideBootSplashWhenPainted();
} else {
  void import("./App").then((mod) => {
    const Boot = mod.default;
    render(() => <Boot />, document.getElementById("root")!);
    hideBootSplashWhenPainted();
  });
}

if (typeof requestIdleCallback === "function") {
  requestIdleCallback(() => startServiceWorker(), { timeout: 2500 });
} else {
  window.setTimeout(startServiceWorker, 1);
}
