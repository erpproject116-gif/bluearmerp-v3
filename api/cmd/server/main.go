package main

import (
	"context"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/go-chi/cors"

	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/activitylog"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/bi"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/booking"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/buying"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/cms"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/companybudget"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/copilot"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/crm"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/dashboard"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/datacenter"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/demodata"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/demoonboard"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/docgen"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/finance"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/fixedassets"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/goodsreceipt"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/helpassistant"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/hr"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/inventory"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/jobcosting"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/manufacturing"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/migration"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/okr"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/operations"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/portal"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/pos"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/purchaseorder"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/purchases"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/purchaserequest"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/quality"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/quotation"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/sales"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/sampledata"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/salesorder"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/selling"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/services"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/shipping"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/sop"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/support"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/usermgmt"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/wms"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/approval"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/audit"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/billing"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/branding"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/columnlabels"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/comms"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/config"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/console"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/customfields"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/drafts"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/formfields"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/health"
	platformmw "github.com/bluearm/bluearm-erp-v3/api/internal/platform/middleware"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/notify"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/onboard"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/onboarding"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/outbound"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/workflows"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/periodbi"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/presence"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/processpolicy"
	platformreports "github.com/bluearm/bluearm-erp-v3/api/internal/platform/reports"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/reporttemplates"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/response"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/retention"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/setupreadiness"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/uiprefs"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/usage"
)

func main() {
	cfg := config.Load()
	if cfg.DatabaseURL == "" {
		log.Fatal(config.DatabaseConfigError())
	}
	if cfg.SupabaseURL == "" && cfg.SupabaseJWTSecret == "" {
		log.Fatal("auth not configured: set SUPABASE_URL (JWKS) and/or SUPABASE_JWT_SECRET")
	}

	ctx := context.Background()
	pool, err := config.NewPool(ctx, cfg)
	if err != nil {
		log.Fatalf("db: %v", err)
	}
	defer pool.Close()

	if err := finance.RepairUnfinishedInvoiceJournals(ctx, pool); err != nil {
		log.Printf("unfinished invoice journal repair: %v", err)
	}

	audit.Configure(cfg)
	audit.StartWorker(pool, cfg)
	outbound.StartWorker(pool)

	r := chi.NewRouter()
	// CORS must wrap all handlers so every response (including errors) carries ACAO.
	r.Use(cors.Handler(cfg.CORSOptions()))
	r.Use(middleware.RequestID)
	r.Use(middleware.RealIP)
	r.Use(platformmw.RateLimitPublic(cfg.RateLimit))
	r.Use(middleware.Recoverer)
	r.Use(middleware.Timeout(60 * time.Second))
	r.Use(platformmw.SelectiveGzip(cfg.GzipEnabled))

	r.Get("/health", func(w http.ResponseWriter, _ *http.Request) {
		response.OK(w, map[string]string{"status": "ok"}, "OK")
	})
	r.Get("/health/db", health.DBHandler(pool, cfg))
	r.Get("/health/schema", health.SchemaHandler(pool))

	r.Route("/api/v1", func(api chi.Router) {
		crm.RegisterJobRoutes(api, pool)
		operations.RegisterJobRoutes(api, pool)
		finance.RegisterJobRoutes(api, pool)
		platformreports.RegisterJobRoutes(api, pool)
		retention.RegisterJobRoutes(api, pool, cfg)
		billing.RegisterJobRoutes(api, pool, cfg)
		copilot.RegisterJobRoutes(api, pool)
		billing.RegisterWebhookRoutes(api, pool)
		comms.RegisterPublicRoutes(api, pool, cfg)
		comms.RegisterJobRoutes(api, pool, cfg)
		notify.RegisterJobRoutes(api, pool)
		periodbi.RegisterJobRoutes(api, pool)
		portal.RegisterRoutes(api, pool, cfg.SupabaseURL, cfg.SupabaseJWTSecret)
		hr.RegisterPublicRoutes(api, pool)
		cms.RegisterPublicRoutes(api, pool, cfg)
		demoonboard.RegisterRoutes(api, pool, cfg)
		onboard.RegisterRoutes(api, pool, cfg)
		api.Group(func(protected chi.Router) {
			protected.Use(auth.Middleware(pool, cfg.SupabaseURL, cfg.SupabaseJWTSecret))
			protected.Use(platformmw.GuestRestrictions(pool))
			if cfg.SampleGuardEnabled {
				protected.Use(platformmw.SampleView(pool, cfg.SampleViewWritable))
			}
			protected.Use(platformmw.RateLimitProtected(cfg.RateLimit))
			protected.Use(platformmw.Entitlement(pool, cfg.EntitlementGraceDays))
			protected.Use(platformmw.ModuleEnablement(pool))
			protected.Use(platformmw.RequireCommercialUnlocked(pool))
			protected.Use(setupreadiness.RequireSetupReady(pool))
			protected.Use(audit.Middleware(pool))
			protected.Get("/auth/me", auth.MeHandler(pool, cfg))
			auth.RegisterAuthRoutes(protected, pool)
			onboarding.RegisterRoutes(protected, pool)
			outbound.RegisterRoutes(protected, pool)
			workflows.RegisterRoutes(protected, pool)
			billing.RegisterRoutes(protected, pool, cfg)
			setupreadiness.RegisterRoutes(protected, pool)
			console.RegisterRoutes(protected, pool, cfg)
			presence.RegisterRoutes(protected, pool)
			usage.RegisterRoutes(protected, pool)
			customfields.RegisterRoutes(protected, pool)
			drafts.RegisterRoutes(protected, pool)
			formfields.RegisterRoutes(protected, pool)
			columnlabels.RegisterRoutes(protected, pool)
			reporttemplates.RegisterRoutes(protected, pool)
			platformreports.RegisterRoutes(protected)
			branding.RegisterRoutes(protected, pool)
			uiprefs.RegisterRoutes(protected, pool)
			comms.RegisterRoutes(protected, pool)
			processpolicy.RegisterRoutes(protected, pool)
			approval.RegisterRoutes(protected, pool)
			approval.RegisterAmountPolicyRoutes(protected, pool)
			docgen.RegisterRoutes(protected, pool)
			demodata.RegisterRoutes(protected, pool, cfg)
			sampledata.RegisterRoutes(protected, pool, cfg)
			activitylog.RegisterRoutes(protected, pool)
			inventory.RegisterRoutes(protected, pool)
			quotation.RegisterRoutes(protected, pool)
			sales.RegisterRoutes(protected, pool)
			finance.RegisterRoutes(protected, pool)
			companybudget.RegisterRoutes(protected, pool)
			datacenter.RegisterRoutes(protected, pool)
			shipping.RegisterRoutes(protected, pool)
			wms.RegisterRoutes(protected, pool)
			salesorder.RegisterRoutes(protected, pool)
			selling.RegisterRoutes(protected, pool)
			buying.RegisterRoutes(protected, pool)
			purchaserequest.RegisterRoutes(protected, pool)
			purchaseorder.RegisterRoutes(protected, pool)
			purchases.RegisterRoutes(protected, pool)
			goodsreceipt.RegisterRoutes(protected, pool)
			usermgmt.RegisterRoutes(protected, pool)
			crm.RegisterRoutes(protected, pool)
			support.RegisterRoutes(protected, pool)
			migration.RegisterRoutes(protected, pool)
			booking.RegisterRoutes(protected, pool)
			bi.RegisterRoutes(protected, pool, api)
			fixedassets.RegisterRoutes(protected, pool)
			jobcosting.RegisterRoutes(protected, pool)
			operations.RegisterRoutes(protected, pool)
			sop.RegisterRoutes(protected, pool)
			cms.RegisterRoutes(protected, pool, cfg)
			okr.RegisterRoutes(protected, pool)
			manufacturing.RegisterRoutes(protected, pool)
			quality.RegisterRoutes(protected, pool)
			services.RegisterRoutes(protected, pool)
			pos.RegisterRoutes(protected, pool)
			hr.RegisterRoutes(protected, pool)
			dashboard.RegisterRoutes(protected, pool)
			helpassistant.RegisterRoutes(protected, pool)
			copilot.RegisterRoutes(protected, pool)
		})
	})

	schedCtx, schedCancel := context.WithCancel(context.Background())
	defer schedCancel()
	copilot.StartPurgeScheduler(schedCtx, pool)

	srv := &http.Server{Addr: ":" + cfg.Port, Handler: r}
	go func() {
		log.Printf("api listening on :%s", cfg.Port)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatal(err)
		}
	}()

	stop := make(chan os.Signal, 1)
	signal.Notify(stop, syscall.SIGINT, syscall.SIGTERM)
	<-stop
	schedCancel()
	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	auditCtx, auditCancel := context.WithTimeout(context.Background(), 5*time.Second)
	_ = audit.Shutdown(auditCtx)
	auditCancel()
	_ = srv.Shutdown(shutdownCtx)
}
