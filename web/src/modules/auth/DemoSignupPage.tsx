import { createEffect, createSignal, For, onCleanup, onMount, Show } from "solid-js";
import { useNavigate } from "@solidjs/router";
import { apiFetch, supabase, supabaseConfigured } from "../../shared/api";
import { setActiveTenantId } from "../../shared/activeContext";
import { useAuth } from "../../shared/auth-context";
import { DEFAULT_BRAND_LOGO_URL } from "../../shared/branding/defaults";
import { DemoLocaleSwitch } from "../../shared/DemoLocaleSwitch";
import { demoCopy, t } from "../../shared/demoCopy";
import { TryGuestDemoButton } from "./TryGuestDemoButton";

type DemoTemplate = {
  industry_code: string;
  label: string;
  description: string;
};

type Step = "form" | "verify" | "provisioning";

export default function DemoSignupPage() {
  const navigate = useNavigate();
  const auth = useAuth();

  const [templates, setTemplates] = createSignal<DemoTemplate[]>([]);
  const [step, setStep] = createSignal<Step>("form");
  const [loading, setLoading] = createSignal(false);
  const [error, setError] = createSignal<string | null>(null);
  const [info, setInfo] = createSignal<string | null>(null);

  const [fullName, setFullName] = createSignal("");
  const [email, setEmail] = createSignal("");
  const [mobile, setMobile] = createSignal("");
  const [company, setCompany] = createSignal("");
  const [industry, setIndustry] = createSignal("");
  const [code, setCode] = createSignal("");
  const [resendSecs, setResendSecs] = createSignal(30);

  onMount(async () => {
    const res = await apiFetch<{ templates: DemoTemplate[] }>("/api/v1/demo/templates", {}, { silent: true });
    if (res.success && res.data?.templates?.length) {
      setTemplates(res.data.templates);
    }
  });

  const startResendTimer = () => {
    setResendSecs(30);
  };

  createEffect(() => {
    if (step() !== "verify") return;
    startResendTimer();
    const id = setInterval(() => {
      setResendSecs((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    onCleanup(() => clearInterval(id));
  });

  const submitForm = async (e: Event) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!industry()) {
      setError("Choose an industry to continue.");
      return;
    }
    if (!supabaseConfigured) {
      setError("Sign-up is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.");
      return;
    }
    setLoading(true);
    const payload: Record<string, string> = {
      full_name: fullName().trim(),
      email: email().trim(),
      company_name: company().trim(),
      industry_code: industry(),
    };
    const mob = mobile().trim();
    if (mob) payload.mobile = mob;

    const res = await apiFetch<{ signup_id: number; email: string }>(
      "/api/v1/demo/signup",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      { silent: true },
    );
    if (!res.success) {
      setLoading(false);
      const firstFieldError = res.errors ? Object.values(res.errors)[0] : null;
      setError(firstFieldError ?? res.message ?? "Could not start the demo. Please try again.");
      return;
    }

    const { error: otpErr } = await supabase.auth.signInWithOtp({
      email: email().trim(),
      options: { shouldCreateUser: true },
    });
    setLoading(false);
    if (otpErr) {
      setError(otpErr.message);
      return;
    }
    setInfo(`We emailed a 6-digit code to ${email().trim()}. Enter it below to start your demo.`);
    setStep("verify");
  };

  const verifyCode = async (e?: Event) => {
    e?.preventDefault();
    if (loading()) return;
    setError(null);
    const token = code().trim();
    if (token.length < 6) {
      setError("Enter the 6-digit code from your email.");
      return;
    }
    setLoading(true);
    const { error: verifyErr } = await supabase.auth.verifyOtp({
      email: email().trim(),
      token,
      type: "email",
    });
    if (verifyErr) {
      setLoading(false);
      setError(verifyErr.message);
      return;
    }

    setStep("provisioning");
    const res = await apiFetch<{ tenant_id: number; company_code: string }>(
      "/api/v1/demo/provision",
      { method: "POST", body: "{}" },
      { silent: true },
    );
    if (!res.success || !res.data?.tenant_id) {
      setLoading(false);
      setStep("verify");
      setError(res.message ?? "Could not provision your demo workspace. Please try again.");
      return;
    }
    setActiveTenantId(res.data.tenant_id);
    await auth.refresh();
    navigate("/app/dashboard", { replace: true });
  };

  createEffect(() => {
    if (step() !== "verify" || loading()) return;
    if (code().length === 6) {
      void verifyCode();
    }
  });

  const resendCode = async () => {
    if (resendSecs() > 0) return;
    setError(null);
    setInfo(null);
    setLoading(true);
    const { error: otpErr } = await supabase.auth.signInWithOtp({
      email: email().trim(),
      options: { shouldCreateUser: true },
    });
    setLoading(false);
    if (otpErr) {
      setError(otpErr.message);
      return;
    }
    setInfo("A new code is on its way. Check spam if you do not see it.");
    startResendTimer();
  };

  return (
    <div class="flex min-h-screen bg-body">
      <div class="hidden w-1/2 flex-col justify-between bg-brand-600 p-12 text-white lg:flex">
        <div class="flex items-center gap-3">
          <img
            src={DEFAULT_BRAND_LOGO_URL}
            alt=""
            width={48}
            height={48}
            class="h-12 w-12 object-contain"
            decoding="async"
          />
          <span class="text-2xl font-semibold">BluearmERP</span>
        </div>
        <div>
          <h2 class="text-3xl font-semibold leading-tight">Try a fully-loaded demo</h2>
          <p class="mt-4 max-w-md text-brand-100">
            Your own isolated workspace, pre-filled with realistic sample data across quotations,
            inventory, sales, purchasing, finance, and CRM. No credit card. Nothing touches other accounts.
          </p>
        </div>
        <p class="text-sm text-brand-100">© Bluearm Philippines</p>
      </div>

      <div class="flex w-full flex-col justify-center px-6 py-12 lg:w-1/2 lg:px-16">
        <div class="mx-auto w-full max-w-md">
          <div class="mb-8 lg:hidden">
            <div class="flex items-center gap-2.5">
              <img
                src={DEFAULT_BRAND_LOGO_URL}
                alt=""
                width={40}
                height={40}
                class="h-10 w-10 object-contain"
                decoding="async"
              />
              <span class="text-lg font-semibold text-text-primary">BluearmERP</span>
            </div>
          </div>

          <div class="flex flex-wrap items-start justify-between gap-3">
            <h1 class="text-2xl font-semibold text-text-primary">
              <Show when={step() === "form"} fallback="Verify your email">
                {t(demoCopy.signIn.title)}
              </Show>
            </h1>
            <DemoLocaleSwitch />
          </div>
          <p class="mt-2 text-sm text-text-secondary">
            <Show
              when={step() === "form"}
              fallback="Enter the code we sent so we can build your sample workspace."
            >
              Tell us a bit about you — we'll spin up a sample workspace instantly.
            </Show>
          </p>

          <Show when={step() === "form"}>
            <TryGuestDemoButton disabled={loading()} class="mt-6 w-full rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900 transition hover:bg-emerald-100 disabled:opacity-60" />
            <p class="mt-3 text-center text-xs text-text-secondary">Or continue with email below</p>
            <form class="mt-4 space-y-4" onSubmit={(e) => void submitForm(e)}>
              <div>
                <label class="mb-1 block text-sm font-medium text-text-primary">Full name</label>
                <input
                  type="text"
                  required
                  value={fullName()}
                  onInput={(e) => setFullName(e.currentTarget.value)}
                  class="w-full rounded-lg border border-stroke bg-white px-3 py-2.5 text-sm text-text-primary outline-none focus:border-brand-500"
                  placeholder="Juan dela Cruz"
                />
              </div>
              <div>
                <label class="mb-1 block text-sm font-medium text-text-primary">Your email</label>
                <input
                  type="email"
                  required
                  value={email()}
                  onInput={(e) => setEmail(e.currentTarget.value)}
                  class="w-full rounded-lg border border-stroke bg-white px-3 py-2.5 text-sm text-text-primary outline-none focus:border-brand-500"
                  placeholder="you@company.com"
                />
              </div>
              <div>
                <label class="mb-1 block text-sm font-medium text-text-primary">
                  Mobile number <span class="text-text-secondary">(optional)</span>
                </label>
                <input
                  type="tel"
                  value={mobile()}
                  onInput={(e) => setMobile(e.currentTarget.value)}
                  class="w-full rounded-lg border border-stroke bg-white px-3 py-2.5 text-sm text-text-primary outline-none focus:border-brand-500"
                  placeholder="0917 123 4567"
                />
              </div>
              <div>
                <label class="mb-1 block text-sm font-medium text-text-primary">
                  Company <span class="text-text-secondary">(optional)</span>
                </label>
                <input
                  type="text"
                  value={company()}
                  onInput={(e) => setCompany(e.currentTarget.value)}
                  class="w-full rounded-lg border border-stroke bg-white px-3 py-2.5 text-sm text-text-primary outline-none focus:border-brand-500"
                  placeholder="Acme Trading Inc."
                />
              </div>
              <div>
                <p class="mb-2 block text-sm font-medium text-text-primary">Industry</p>
                <div class="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Industry">
                  <For each={templates()}>
                    {(t) => {
                      const selected = () => industry() === t.industry_code;
                      return (
                        <label
                          class={`cursor-pointer rounded-lg border px-3 py-3 text-left transition ${
                            selected()
                              ? "border-brand-600 bg-brand-50 ring-1 ring-brand-600"
                              : "border-stroke bg-white hover:border-brand-300"
                          }`}
                        >
                          <input
                            type="radio"
                            class="sr-only"
                            name="industry"
                            value={t.industry_code}
                            checked={selected()}
                            onChange={() => setIndustry(t.industry_code)}
                          />
                          <span class="block text-sm font-medium text-text-primary">{t.label}</span>
                          <span class="mt-1 block text-xs leading-snug text-text-secondary">{t.description}</span>
                        </label>
                      );
                    }}
                  </For>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading()}
                class="w-full rounded-lg bg-brand-600 px-4 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-brand-700 disabled:opacity-60"
              >
                {loading() ? "Sending code…" : t(demoCopy.signIn.sendCode)}
              </button>
            </form>
          </Show>

          <Show when={step() === "verify"}>
            <form class="mt-8 space-y-4" onSubmit={(e) => void verifyCode(e)}>
              <p class="text-xs text-text-secondary">
                {t(demoCopy.signIn.spamHint)}
              </p>
              <div>
                <label class="mb-1 block text-sm font-medium text-text-primary">6-digit code</label>
                <input
                  type="text"
                  inputmode="numeric"
                  autocomplete="one-time-code"
                  maxLength={6}
                  value={code()}
                  onInput={(e) => setCode(e.currentTarget.value.replace(/\D/g, ""))}
                  class="w-full rounded-lg border border-stroke bg-white px-3 py-2.5 text-center text-lg tracking-[0.5em] text-text-primary outline-none focus:border-brand-500"
                  placeholder="••••••"
                />
              </div>
              <button
                type="submit"
                disabled={loading()}
                class="w-full rounded-lg bg-brand-600 px-4 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-brand-700 disabled:opacity-60"
              >
                {loading() ? "Opening…" : "Open my demo"}
              </button>
              <div class="flex items-center justify-between text-xs text-text-secondary">
                <button type="button" class="hover:text-brand-600" onClick={() => setStep("form")}>
                  ← Change details
                </button>
                <button
                  type="button"
                  class="hover:text-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
                  disabled={resendSecs() > 0 || loading()}
                  onClick={() => void resendCode()}
                >
                  {resendSecs() > 0 ? `Resend code (${resendSecs()}s)` : "Resend code"}
                </button>
              </div>
            </form>
          </Show>

          <Show when={step() === "provisioning"}>
            <div class="mt-10 flex flex-col items-center text-center">
              <div class="mb-4 h-8 w-8 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
              <p class="text-sm text-text-secondary">Building your demo workspace and loading sample data…</p>
            </div>
          </Show>

          <Show when={error()}>
            <p class="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">{error()}</p>
          </Show>
          <Show when={info() && !error()}>
            <p class="mt-4 rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-sm text-brand-700">{info()}</p>
          </Show>

          <p class="mt-8 text-xs text-text-secondary">
            Already have an account?{" "}
            <button type="button" class="font-medium text-brand-600 hover:underline" onClick={() => navigate("/signin")}>
              Sign in
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}