import { type ParentComponent, Show, createSignal, onMount } from "solid-js";
import { useNavigate } from "@solidjs/router";
import { supabase, apiNetworkErrorMessage } from "../shared/api";
import { useAuth } from "../shared/auth-context";
import { needsSignInRedirect, SessionLoading, NavigateToSignIn } from "./AuthRedirect";
import { signOutApp } from "./signOut";
import { endRolePreviewSession } from "./endRolePreviewSession";

export const ProtectedRoute: ParentComponent<{ optimistic?: boolean }> = (props) => {
  const auth = useAuth();
  const navigate = useNavigate();
  const [signedInAs, setSignedInAs] = createSignal("");
  const [endingPreview, setEndingPreview] = createSignal(false);

  onMount(() => {
    void supabase.auth.getSession().then(({ data }) => {
      const user = data.session?.user;
      if (user?.email) {
        setSignedInAs(user.id ? `${user.email} · ${user.id}` : user.email);
      }
    });
  });

  const signOut = async () => {
    const ok = await signOutApp("logout");
    if (!ok) return;
    navigate("/signin", { replace: true });
  };

  const exitRolePreviewAndRetry = async () => {
    if (endingPreview()) return;
    setEndingPreview(true);
    try {
      const serverCleared = await endRolePreviewSession();
      if (!serverCleared) return;
      await auth.refresh();
    } finally {
      setEndingPreview(false);
    }
  };

  const networkCopy = () => auth.bootstrapMessage || apiNetworkErrorMessage();

  return (
    <Show when={auth.bootstrapping && !props.optimistic} fallback={
      <Show
        when={auth.me || props.optimistic}
        fallback={
          <Show when={needsSignInRedirect(auth)} fallback={
            <Show
              when={auth.bootstrapError === "forbidden"}
              fallback={
                <div class="flex min-h-[100dvh] items-center justify-center bg-body p-6">
                  <div class="max-w-lg rounded-xl border border-stroke bg-white p-6 shadow-sm">
                    <p class="text-sm font-medium text-text-primary">Cannot reach the API</p>
                    <p class="mt-2 text-sm text-text-secondary">{networkCopy()}</p>
                    <p class="mt-2 text-xs text-text-secondary">
                      If you were using View as role, use Exit role preview — a CORS message often means the API
                      briefly failed (e.g. 502), not a misconfigured CORS_ORIGIN.
                    </p>
                    <div class="mt-5 flex flex-wrap gap-2">
                      <button
                        type="button"
                        class="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
                        onClick={() => void auth.refresh()}
                      >
                        Retry
                      </button>
                      <button
                        type="button"
                        class="rounded-lg border border-stroke px-4 py-2 text-sm text-text-secondary hover:bg-slate-50 disabled:opacity-50"
                        disabled={endingPreview()}
                        onClick={() => void exitRolePreviewAndRetry()}
                      >
                        {endingPreview() ? "Exiting…" : "Exit role preview"}
                      </button>
                      <button
                        type="button"
                        class="rounded-lg border border-stroke px-4 py-2 text-sm text-text-secondary hover:bg-slate-50"
                        onClick={() => void signOut()}
                      >
                        Sign out
                      </button>
                    </div>
                  </div>
                </div>
              }
            >
              <div class="flex min-h-[100dvh] items-center justify-center bg-body p-6">
                <div class="max-w-lg rounded-xl border border-stroke bg-white p-6 shadow-sm">
                  <p class="text-sm font-medium text-text-primary">No company workspace yet</p>
                  <p class="mt-2 text-sm text-text-secondary">
                    Your sign-in worked, but this email is not linked to a company yet. Bluearm does not need to
                    manually provision a default trial — you can:
                  </p>
                  <ul class="mt-3 list-inside list-disc space-y-1 text-sm text-text-secondary">
                    <li>
                      Ask your administrator to invite this exact email, then{" "}
                      <a href="/welcome" class="font-medium text-brand-600 hover:underline">
                        join your company
                      </a>
                    </li>
                    <li>
                      Or{" "}
                      <a href="/welcome" class="font-medium text-brand-600 hover:underline">
                        start a 14-day free trial
                      </a>{" "}
                      /{" "}
                      <a href="/demo" class="font-medium text-brand-600 hover:underline">
                        free demo
                      </a>{" "}
                      — only if this email is not already used on another Bluearm company
                    </li>
                  </ul>
                  {auth.bootstrapMessage && (
                    <p class="mt-2 text-xs text-text-secondary">{auth.bootstrapMessage}</p>
                  )}
                  {signedInAs() && (
                    <p class="mt-3 rounded-lg bg-slate-50 px-3 py-2 font-mono text-xs text-text-secondary">
                      Signed in as: {signedInAs()}
                    </p>
                  )}
                  <div class="mt-5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      class="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
                      onClick={() => void auth.refresh()}
                    >
                      Retry
                    </button>
                    <button
                      type="button"
                      class="rounded-lg border border-stroke px-4 py-2 text-sm text-text-secondary hover:bg-slate-50 disabled:opacity-50"
                      disabled={endingPreview()}
                      onClick={() => void exitRolePreviewAndRetry()}
                    >
                      {endingPreview() ? "Exiting…" : "Exit role preview"}
                    </button>
                    <button
                      type="button"
                      class="rounded-lg border border-stroke px-4 py-2 text-sm text-text-secondary hover:bg-slate-50"
                      onClick={() => void signOut()}
                    >
                      Sign out
                    </button>
                  </div>
                </div>
              </div>
            </Show>
          }>
            <NavigateToSignIn />
          </Show>
        }
      >
        {props.children}
      </Show>
    }>
      <SessionLoading />
    </Show>
  );
};
