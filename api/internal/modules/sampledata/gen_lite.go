package sampledata

import (
	"context"
	"errors"
	"fmt"
	"math/rand/v2"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/finance"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/goodsreceipt"
	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/sales"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/codes"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/taxcalc"
)

type liteMaster struct {
	ID      int64
	Code    string
	Name    string
	Price   float64
	Cost    float64
	TaxCode string
}

type litePartner struct {
	ID   int64
	Code string
}

func liteRNG() *rand.Rand {
	return rand.New(rand.NewPCG(20261209, uint64(datasetVersion)))
}

func liteRound(v float64) float64 {
	return float64(int64(v*100+0.5)) / 100
}

func smpSeries(entity string) codes.NumberSource {
	return codes.NumberSource{Prefix: "SMP-", Series: "smp:" + entity}
}

func runLiteDocumentSteps(ctx context.Context, pool *pgxpool.Pool, tenantID, userID, batchID int64, historyWeeks int) error {
	if historyWeeks <= 0 {
		historyWeeks = 13
	}
	anchor, err := loadBatchAnchor(ctx, pool, batchID)
	if err != nil {
		return err
	}
	refs, err := loadLiteRefs(ctx, pool, tenantID, batchID)
	if err != nil {
		return err
	}
	rng := liteRNG()

	tx, err := pool.Begin(ctx)
	if err != nil {
		return err
	}
	if err := setWriteBatch(ctx, tx, batchID); err != nil {
		_ = tx.Rollback(ctx)
		return err
	}
	historyMonths := 3
	if historyWeeks > 20 {
		historyMonths = 12
	}
	if err := ensureFiscalCalendar(ctx, tx, tenantID, anchor, historyMonths); err != nil {
		_ = tx.Rollback(ctx)
		return fmt.Errorf("fiscal: %w", err)
	}
	if err := tx.Commit(ctx); err != nil {
		return err
	}

	if err := seedOpeningStock(ctx, pool, tenantID, userID, batchID, anchor, refs, rng); err != nil {
		return fmt.Errorf("opening stock: %w", err)
	}

	weeks := historyWeeks
	var pendingPOs []int64
	for w := 0; w < weeks; w++ {
		poDate := anchor.AddDate(0, 0, -7*(weeks-w))
		if poDate.After(anchor) {
			continue
		}
		sup := refs.suppliers[rng.IntN(len(refs.suppliers))]
		loc := refs.locWH1
		items := pickItems(rng, refs.items, 2, 4)
		poID, err := createLitePO(ctx, pool, tenantID, userID, batchID, poDate, sup.ID, loc, refs.taxVATInc, refs.currencyID, items, rng)
		if err != nil {
			return fmt.Errorf("po week %d: %w", w, err)
		}
		if w >= weeks-2 {
			pendingPOs = append(pendingPOs, poID)
			continue
		}
		grLag := 2 + rng.IntN(4)
		grDate := poDate.AddDate(0, 0, grLag)
		if grDate.After(anchor) {
			grDate = anchor
		}
		payBill := false // PV posting needs bank account wiring; bills still post AP via supplier invoice journal
		if err := createLiteGRAndBill(ctx, pool, tenantID, userID, batchID, poID, grDate, loc, refs.currencyID, payBill); err != nil {
			return fmt.Errorf("gr/bill week %d: %w", w, err)
		}
	}

	minPartial := 0
	if historyWeeks > 20 {
		minPartial = 5
	}
	if err := seedLiteSales(ctx, pool, tenantID, userID, batchID, anchor, refs, rng, weeks, minPartial); err != nil {
		return err
	}
	if err := seedLiteExpenses(ctx, pool, tenantID, userID, batchID, anchor, refs); err != nil {
		return err
	}
	_ = pendingPOs
	return nil
}

type liteRefs struct {
	currencyID  int64
	taxVATInc   int64
	taxZero     int64
	taxExempt   int64
	locWH1      int64
	locCEB      int64
	items       []liteMaster
	suppliers   []litePartner
	customers   []litePartner
	customerMap map[string]int64
}

func loadBatchAnchor(ctx context.Context, pool *pgxpool.Pool, batchID int64) (time.Time, error) {
	var anchor time.Time
	err := pool.QueryRow(ctx, `select anchor_date from public.sample_batches where id = $1`, batchID).Scan(&anchor)
	return anchor, err
}

func loadLiteRefs(ctx context.Context, pool *pgxpool.Pool, tenantID, batchID int64) (liteRefs, error) {
	var out liteRefs
	_ = pool.QueryRow(ctx, `
		select id from public.quo_currencies
		where tenant_id=$1 and sample_batch_id=$2 order by id limit 1`, tenantID, batchID).Scan(&out.currencyID)
	if out.currencyID == 0 {
		_ = pool.QueryRow(ctx, `
			select id from public.quo_currencies where tenant_id=$1 and currency_code='SMPPHP' limit 1`, tenantID).Scan(&out.currencyID)
	}
	rows, err := pool.Query(ctx, `
		select id, tax_code from public.quo_tax_types where tenant_id=$1 and sample_batch_id=$2`, tenantID, batchID)
	if err != nil {
		return out, err
	}
	taxMap := map[string]int64{}
	for rows.Next() {
		var id int64
		var code string
		if err := rows.Scan(&id, &code); err != nil {
			rows.Close()
			return out, err
		}
		taxMap[code] = id
	}
	rows.Close()
	out.taxVATInc = taxMap["SV12I"]
	out.taxZero = taxMap["SZR12"]
	out.taxExempt = taxMap["SVX12"]

	locRows, err := pool.Query(ctx, `
		select id, location_code from public.inv_locations
		where tenant_id=$1 and sample_batch_id=$2`, tenantID, batchID)
	if err != nil {
		return out, err
	}
	for locRows.Next() {
		var id int64
		var code string
		if err := locRows.Scan(&id, &code); err != nil {
			locRows.Close()
			return out, err
		}
		if strings.Contains(code, "WH1") || strings.HasSuffix(code, "WH1") {
			out.locWH1 = id
		}
		if strings.Contains(code, "CEB") {
			out.locCEB = id
		}
	}
	locRows.Close()
	if out.locWH1 == 0 || out.locCEB == 0 {
		return out, fmt.Errorf("sample branches WH1/CEB not found")
	}

	itemRows, err := pool.Query(ctx, `
		select i.id, i.item_code, i.item_name, i.sales_price::float8, i.purchase_price::float8
		from public.inv_items i
		where i.tenant_id=$1 and i.sample_batch_id=$2
		  and coalesce(i.track_lot,false)=false and coalesce(i.track_serial,false)=false
		  and coalesce(i.track_inventory_qty,false)=true
		order by i.id`, tenantID, batchID)
	if err != nil {
		return out, err
	}
	for itemRows.Next() {
		var m liteMaster
		if err := itemRows.Scan(&m.ID, &m.Code, &m.Name, &m.Price, &m.Cost); err != nil {
			itemRows.Close()
			return out, err
		}
		m.TaxCode = "SV12I"
		out.items = append(out.items, m)
	}
	itemRows.Close()
	if len(out.items) < 3 {
		return out, fmt.Errorf("need inventory items without lot/serial")
	}

	partRows, err := pool.Query(ctx, `
		select id, partner_code, partner_kind from public.inv_partners
		where tenant_id=$1 and sample_batch_id=$2 and status='active'`, tenantID, batchID)
	if err != nil {
		return out, err
	}
	out.customerMap = map[string]int64{}
	for partRows.Next() {
		var p litePartner
		var kind string
		if err := partRows.Scan(&p.ID, &p.Code, &kind); err != nil {
			partRows.Close()
			return out, err
		}
		if kind == "vendor" {
			out.suppliers = append(out.suppliers, p)
		} else {
			out.customers = append(out.customers, p)
			out.customerMap[p.Code] = p.ID
		}
	}
	partRows.Close()
	return out, nil
}

func pickItems(rng *rand.Rand, items []liteMaster, minN, maxN int) []liteMaster {
	n := minN + rng.IntN(maxN-minN+1)
	if n > len(items) {
		n = len(items)
	}
	idx := rng.Perm(len(items))[:n]
	out := make([]liteMaster, n)
	for i, j := range idx {
		out[i] = items[j]
	}
	return out
}

func createLitePO(ctx context.Context, pool *pgxpool.Pool, tenantID, userID, batchID int64, orderDate time.Time, supplierID, locationID, taxTypeID, currencyID int64, items []liteMaster, rng *rand.Rand) (int64, error) {
	tx, err := pool.Begin(ctx)
	if err != nil {
		return 0, err
	}
	defer tx.Rollback(ctx)
	if err := setWriteBatch(ctx, tx, batchID); err != nil {
		return 0, err
	}
	poNo, err := codes.AllocateCode(ctx, tx, tenantID, "purchase_order", smpSeries("po_purchase_orders"))
	if err != nil {
		return 0, err
	}
	var dateSeq int
	_ = tx.QueryRow(ctx, `select coalesce(max(date_seq),0)+1 from public.po_purchase_orders where tenant_id=$1 and order_date=$2::date`,
		tenantID, orderDate.Format("2006-01-02")).Scan(&dateSeq)
	var sub, tax, grand float64
	type line struct {
		item liteMaster
		qty  float64
	}
	var lines []line
	for _, it := range items {
		qty := float64(5 + rng.IntN(20))
		lines = append(lines, line{item: it, qty: qty})
		tt, _ := loadTaxType(ctx, tx, tenantID, taxTypeID)
		am := taxcalc.ComputeLine(tt, it.Cost, qty, taxcalc.InputNonVatUnit)
		sub += am.NonVatTotal
		tax += am.TaxAmount
		grand += am.LineTotal
	}
	var poID int64
	if err := tx.QueryRow(ctx, `
		insert into public.po_purchase_orders (
		  tenant_id, order_date, date_seq, purchase_order_no, tax_type_id, currency_id, partner_id,
		  location_id, status, progress_status, subtotal, tax_total, grand_total, created_by_user_id
		) values ($1,$2,$3,$4,$5,$6,$7,$8,'draft','unconfirmed',$9,$10,$11,$12)
		returning id`,
		tenantID, orderDate, dateSeq, poNo, taxTypeID, currencyID, supplierID, locationID, sub, tax, grand, userID).Scan(&poID); err != nil {
		return 0, err
	}
	for i, ln := range lines {
		tt, _ := loadTaxType(ctx, tx, tenantID, taxTypeID)
		am := taxcalc.ComputeLine(tt, ln.item.Cost, ln.qty, taxcalc.InputNonVatUnit)
		_, err := tx.Exec(ctx, `
			insert into public.po_purchase_order_lines (
			  purchase_order_id, line_no, item_id, item_code, item_name, partner_id, qty,
			  unit_non_vat, non_vat_total, tax_amount, unit_vat_inc, line_total
			) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
			poID, i+1, ln.item.ID, ln.item.Code, ln.item.Name, supplierID, ln.qty,
			ln.item.Cost, am.NonVatTotal, am.TaxAmount, am.UnitVatInc, am.LineTotal)
		if err != nil {
			return 0, err
		}
	}
	_, err = tx.Exec(ctx, `
		update public.po_purchase_orders set status='confirmed', progress_status='completed', updated_at=now() where id=$1`, poID)
	if err != nil {
		return 0, err
	}
	if err := tx.Commit(ctx); err != nil {
		return 0, err
	}
	return poID, nil
}

func loadTaxType(ctx context.Context, tx pgx.Tx, tenantID, id int64) (taxcalc.TaxType, error) {
	var tt taxcalc.TaxType
	err := tx.QueryRow(ctx, `
		select tax_mode, rate_percent::float8 from public.quo_tax_types where id=$1 and tenant_id=$2`, id, tenantID).
		Scan(&tt.TaxMode, &tt.RatePercent)
	return tt, err
}

func createLiteGRAndBill(ctx context.Context, pool *pgxpool.Pool, tenantID, userID, batchID int64, poID int64, grDate time.Time, locationID, currencyID int64, payBill bool) error {
	tx, err := pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	if err := setWriteBatch(ctx, tx, batchID); err != nil {
		return err
	}
	var grID int64
	if err := tx.QueryRow(ctx, `
		insert into public.gr_goods_receipts (
		  tenant_id, purchase_order_id, receipt_date, location_id, status, inspection_status, created_by_user_id
		) values ($1,$2,$3::date,$4,'draft','released',$5) returning id`,
		tenantID, poID, grDate.Format("2006-01-02"), locationID, userID).Scan(&grID); err != nil {
		return err
	}
	poLines, err := tx.Query(ctx, `
		select id, line_no, (qty-received_qty)::float8 from public.po_purchase_order_lines
		where purchase_order_id=$1 and (qty-received_qty)>0.0001 order by line_no`, poID)
	if err != nil {
		return err
	}
	type polOpen struct {
		id       int64
		lineNo   int
		openQty  float64
	}
	var opens []polOpen
	for poLines.Next() {
		var row polOpen
		if err := poLines.Scan(&row.id, &row.lineNo, &row.openQty); err != nil {
			poLines.Close()
			return err
		}
		opens = append(opens, row)
	}
	poLines.Close()
	if err := poLines.Err(); err != nil {
		return err
	}
	for i, row := range opens {
		_, err = tx.Exec(ctx, `
			insert into public.gr_goods_receipt_lines (goods_receipt_id, purchase_order_line_id, line_no, expected_qty, received_qty)
			values ($1,$2,$3,$4,$4)`, grID, row.id, i+1, row.openQty)
		if err != nil {
			return err
		}
	}
	if err := goodsreceipt.PostGoodsReceiptTx(ctx, tx, tenantID, userID, grID); err != nil {
		var pve *goodsreceipt.PostValidationError
		if errors.As(err, &pve) {
			return fmt.Errorf("post gr: %v", pve.Fields)
		}
		return fmt.Errorf("post gr: %w", err)
	}
	siID, err := createSupplierInvoiceFromGRTx(ctx, tx, tenantID, userID, grID)
	if err != nil {
		return fmt.Errorf("supplier invoice: %w", err)
	}
	if err := finance.SyncPurchaseInvoiceJournalAfterBillTx(ctx, tx, tenantID, userID, siID); err != nil {
		return fmt.Errorf("bill journal: %w", err)
	}
	if payBill {
		if err := paySupplierInvoiceTx(ctx, tx, tenantID, userID, batchID, siID, currencyID, grDate.AddDate(0, 0, 5)); err != nil {
			return fmt.Errorf("payment: %w", err)
		}
	}
	return tx.Commit(ctx)
}

func createSupplierInvoiceFromGRTx(ctx context.Context, tx pgx.Tx, tenantID, userID, grID int64) (int64, error) {
	var receiptDate time.Time
	var partnerID, currencyID int64
	if err := tx.QueryRow(ctx, `
		select gr.receipt_date, po.partner_id, po.currency_id
		from public.gr_goods_receipts gr
		join public.po_purchase_orders po on po.id = gr.purchase_order_id
		where gr.id=$1 and gr.tenant_id=$2`, grID, tenantID).Scan(&receiptDate, &partnerID, &currencyID); err != nil {
		return 0, err
	}
	invNo, err := codes.AllocateCode(ctx, tx, tenantID, "supplier_invoice", smpSeries("fin_supplier_invoices"))
	if err != nil {
		return 0, err
	}
	var dateSeq int
	_ = tx.QueryRow(ctx, `select coalesce(max(date_seq),0)+1 from public.fin_supplier_invoices where tenant_id=$1 and invoice_date=$2::date`,
		tenantID, receiptDate.Format("2006-01-02")).Scan(&dateSeq)
	rows, err := tx.Query(ctx, `
		select grl.id, grl.received_qty::float8, pol.unit_non_vat::float8, pol.item_id, pol.item_code, pol.item_name, pol.id,
		  po.tax_type_id
		from public.gr_goods_receipt_lines grl
		join public.po_purchase_order_lines pol on pol.id = grl.purchase_order_line_id
		join public.po_purchase_orders po on po.id = pol.purchase_order_id
		where grl.goods_receipt_id=$1 and grl.received_qty>0 order by grl.line_no`, grID)
	if err != nil {
		return 0, err
	}
	type invLine struct {
		grLine                                 int64
		qty, unitNonVat, nonVat, taxAmt, total float64
		itemID                                 int64
		itemCode, itemName                     string
		poLineID                               int64
		taxTypeID                              int64
	}
	var raw []invLine
	for rows.Next() {
		var ln invLine
		if err := rows.Scan(&ln.grLine, &ln.qty, &ln.unitNonVat, &ln.itemID, &ln.itemCode, &ln.itemName, &ln.poLineID, &ln.taxTypeID); err != nil {
			rows.Close()
			return 0, err
		}
		raw = append(raw, ln)
	}
	rows.Close()
	if err := rows.Err(); err != nil {
		return 0, err
	}
	var sub, tax, grand float64
	lines := make([]invLine, 0, len(raw))
	for _, ln := range raw {
		tt, _ := loadTaxType(ctx, tx, tenantID, ln.taxTypeID)
		am := taxcalc.ComputeLine(tt, ln.unitNonVat, ln.qty, taxcalc.InputNonVatUnit)
		ln.nonVat = am.NonVatTotal
		ln.taxAmt = am.TaxAmount
		ln.total = am.LineTotal
		sub += ln.nonVat
		tax += ln.taxAmt
		grand += ln.total
		lines = append(lines, ln)
	}
	var siID int64
	if err := tx.QueryRow(ctx, `
		insert into public.fin_supplier_invoices (
		  tenant_id, invoice_date, date_seq, invoice_no, partner_id, currency_id,
		  subtotal, tax_total, grand_total, progress_status, created_by_user_id
		) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,'completed',$10) returning id`,
		tenantID, receiptDate, dateSeq, invNo, partnerID, currencyID, sub, tax, grand, userID).Scan(&siID); err != nil {
		return 0, err
	}
	for i, ln := range lines {
		var lineID int64
		if err := tx.QueryRow(ctx, `
			insert into public.fin_supplier_invoice_lines (
			  supplier_invoice_id, line_no, goods_receipt_line_id, purchase_order_line_id,
			  item_id, item_code, item_name, qty, unit_non_vat, non_vat_total, tax_amount, line_total
			) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) returning id`,
			siID, i+1, ln.grLine, ln.poLineID, ln.itemID, ln.itemCode, ln.itemName, ln.qty,
			ln.unitNonVat, ln.nonVat, ln.taxAmt, ln.total).Scan(&lineID); err != nil {
			return 0, err
		}
		_, _ = tx.Exec(ctx, `
			insert into public.gr_goods_receipt_slip_lines (goods_receipt_line_id, slip_type, slip_ref, qty, supplier_invoice_id)
			values ($1,'supplier_invoice',$2,$3,$4)`, ln.grLine, invNo, ln.qty, siID)
	}
	return siID, nil
}

func paySupplierInvoiceTx(ctx context.Context, tx pgx.Tx, tenantID, userID, batchID, siID, currencyID int64, payDate time.Time) error {
	var partnerID int64
	var amount float64
	var invoiceNo string
	if err := tx.QueryRow(ctx, `
		select partner_id, grand_total::float8, invoice_no from public.fin_supplier_invoices
		where id=$1 and tenant_id=$2`, siID, tenantID).Scan(&partnerID, &amount, &invoiceNo); err != nil {
		return err
	}
	payNo, err := codes.AllocateCode(ctx, tx, tenantID, "payment_voucher", smpSeries("fin_payment_vouchers"))
	if err != nil {
		return err
	}
	var dateSeq int
	_ = tx.QueryRow(ctx, `select coalesce(max(date_seq),0)+1 from public.fin_payment_vouchers where tenant_id=$1 and payment_date=$2::date`,
		tenantID, payDate.Format("2006-01-02")).Scan(&dateSeq)
	var pvID int64
	if err := tx.QueryRow(ctx, `
		insert into public.fin_payment_vouchers (
		  tenant_id, payment_date, date_seq, payment_no, partner_id, currency_id, payment_method,
		  amount_total, created_by_user_id
		) values ($1,$2,$3,$4,$5,$6,'bank_transfer',$7,$8) returning id`,
		tenantID, payDate.Format("2006-01-02"), dateSeq, payNo, partnerID, currencyID, amount, userID).Scan(&pvID); err != nil {
		return err
	}
	_, err = tx.Exec(ctx, `
		insert into public.fin_payment_applications (payment_voucher_id, supplier_invoice_id, applied_amount)
		values ($1,$2,$3)`, pvID, siID, amount)
	if err != nil {
		return err
	}
	return finance.PostPaymentVoucherAPTx(ctx, tx, tenantID, pvID, payDate, partnerID, amount)
}

func seedOpeningStock(ctx context.Context, pool *pgxpool.Pool, tenantID, userID, batchID int64, anchor time.Time, refs liteRefs, rng *rand.Rand) error {
	openDate := anchor.AddDate(0, -3, 0)
	// Stock every sellable item. Weekly sales always debit refs.items[0] at WH1; a random
	// subset left that SKU at zero and failed guest-pool warm with "not enough stock".
	items := refs.items
	if len(items) == 0 {
		return fmt.Errorf("no inventory items for opening stock")
	}
	poID, err := createLitePO(ctx, pool, tenantID, userID, batchID, openDate, refs.suppliers[0].ID, refs.locWH1, refs.taxVATInc, refs.currencyID, items, rng)
	if err != nil {
		return fmt.Errorf("po: %w", err)
	}
	if err := createLiteGRAndBill(ctx, pool, tenantID, userID, batchID, poID, openDate.AddDate(0, 0, 3), refs.locWH1, refs.currencyID, false); err != nil {
		return fmt.Errorf("gr: %w", err)
	}
	return nil
}

func seedLiteSales(ctx context.Context, pool *pgxpool.Pool, tenantID, userID, batchID int64, anchor time.Time, refs liteRefs, rng *rand.Rand, weeks, minPartial int) error {
	overdueCount := 0
	partialCount := 0
	for w := 0; w < weeks; w++ {
		invDate := anchor.AddDate(0, 0, -7*(weeks-w))
		if invDate.After(anchor) {
			continue
		}
		cust := refs.customers[rng.IntN(len(refs.customers))]
		taxID := refs.taxVATInc
		lineQty := 1.0
		linePrice := refs.items[0].Price
		if w == 2 {
			linePrice = 112.0
			lineQty = 1.0
		}
		if w == weeks-1 && refs.taxZero > 0 {
			if id, ok := refs.customerMap[smpMasterCode("C9001")]; ok {
				cust.ID = id
				taxID = refs.taxZero
				linePrice = 500.0
			}
		}
		if w%5 == 0 && refs.taxExempt > 0 {
			taxID = refs.taxExempt
			linePrice = refs.items[0].Price
		}
		salesID, grand, err := createLiteSale(ctx, pool, tenantID, userID, batchID, invDate, cust.ID, refs.locWH1, taxID, refs.currencyID, refs.items[0], lineQty, linePrice)
		if err != nil {
			return err
		}
		due := invDate.AddDate(0, 0, 15)
		collect := true
		if strings.Contains(cust.Code, "C0010") || strings.Contains(cust.Code, "C0010") {
			collect = w < weeks-3
		}
		if invDate.Before(anchor.AddDate(0, 0, -45)) {
			overdueCount++
			collect = overdueCount > 3 && rng.Float64() < 0.3
		}
		if collect && grand > 0 {
			rcptDate := invDate.AddDate(0, 0, 3+rng.IntN(10))
			if rcptDate.After(anchor) {
				rcptDate = anchor
			}
			payAmt := grand
			if minPartial > 0 && partialCount < minPartial && w%4 == 1 {
				payAmt = liteRound(grand * (0.35 + rng.Float64()*0.35))
				partialCount++
			}
			if err := createLiteReceipt(ctx, pool, tenantID, userID, batchID, rcptDate, cust.ID, salesID, payAmt); err != nil {
				return err
			}
		}
		_, _ = due, salesID
	}
	return nil
}

func createLiteSale(ctx context.Context, pool *pgxpool.Pool, tenantID, userID, batchID int64, orderDate time.Time, partnerID, locationID, taxTypeID, currencyID int64, item liteMaster, qty, unitVatInc float64) (int64, float64, error) {
	tx, err := pool.Begin(ctx)
	if err != nil {
		return 0, 0, err
	}
	defer tx.Rollback(ctx)
	if err := setWriteBatch(ctx, tx, batchID); err != nil {
		return 0, 0, err
	}
	salesNo, err := codes.AllocateCode(ctx, tx, tenantID, "sales", smpSeries("sa_sales"))
	if err != nil {
		return 0, 0, err
	}
	var dateSeq int
	_ = tx.QueryRow(ctx, `select coalesce(max(date_seq),0)+1 from public.sa_sales where tenant_id=$1 and order_date=$2::date`,
		tenantID, orderDate.Format("2006-01-02")).Scan(&dateSeq)
	tt, err := loadTaxType(ctx, tx, tenantID, taxTypeID)
	if err != nil {
		return 0, 0, err
	}
	am := taxcalc.ComputeLine(tt, unitVatInc, qty, taxcalc.InputVatIncUnit)
	var salesID int64
	if err := tx.QueryRow(ctx, `
		insert into public.sa_sales (
		  tenant_id, order_date, date_seq, sales_no, tax_type_id, currency_id, partner_id, location_id,
		  progress_status, subtotal, tax_total, grand_total, created_by_user_id, due_date, payment_terms
		) values ($1,$2,$3,$4,$5,$6,$7,$8,'completed',$9,$10,$11,$12,$13,'Net 15')
		returning id`,
		tenantID, orderDate, dateSeq, salesNo, taxTypeID, currencyID, partnerID, locationID,
		am.NonVatTotal, am.TaxAmount, am.LineTotal, userID, orderDate.AddDate(0, 0, 15).Format("2006-01-02")).Scan(&salesID); err != nil {
		return 0, 0, err
	}
	_, err = tx.Exec(ctx, `
		insert into public.sa_sales_lines (
		  sales_id, line_no, item_id, item_code, item_name, qty,
		  unit_non_vat, non_vat_total, tax_amount, unit_vat_inc, line_total
		) values ($1,1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
		salesID, item.ID, item.Code, item.Name, qty, am.UnitNonVat, am.NonVatTotal, am.TaxAmount, am.UnitVatInc, am.LineTotal)
	if err != nil {
		return 0, 0, err
	}
	if err := sales.SyncSalesInvoiceJournalFromDefaultsTx(ctx, tx, tenantID, userID, salesID); err != nil {
		return 0, 0, err
	}
	if err := sales.ApplySaleStockTx(ctx, tx, tenantID, salesID, locationID, userID); err != nil {
		return 0, 0, err
	}
	if err := tx.Commit(ctx); err != nil {
		return 0, 0, err
	}
	return salesID, am.LineTotal, nil
}

func createLiteReceipt(ctx context.Context, pool *pgxpool.Pool, tenantID, userID, batchID int64, receiptDate time.Time, partnerID, salesID int64, amount float64) error {
	tx, err := pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	if err := setWriteBatch(ctx, tx, batchID); err != nil {
		return err
	}
	rcptNo, err := codes.AllocateCode(ctx, tx, tenantID, "official_receipt", smpSeries("fin_official_receipts"))
	if err != nil {
		return err
	}
	var dateSeq int
	_ = tx.QueryRow(ctx, `select coalesce(max(date_seq),0)+1 from public.fin_official_receipts where tenant_id=$1 and receipt_date=$2::date`,
		tenantID, receiptDate.Format("2006-01-02")).Scan(&dateSeq)
	var rcptID int64
	if err := tx.QueryRow(ctx, `
		insert into public.fin_official_receipts (
		  tenant_id, receipt_date, date_seq, receipt_no, partner_id, payment_method,
		  amount_total, created_by_user_id
		) values ($1,$2,$3,$4,$5,'cash',$6,$7) returning id`,
		tenantID, receiptDate.Format("2006-01-02"), dateSeq, rcptNo, partnerID, amount, userID).Scan(&rcptID); err != nil {
		return err
	}
	_, err = tx.Exec(ctx, `
		insert into public.fin_receipt_applications (official_receipt_id, sales_id, applied_amount)
		values ($1,$2,$3)`, rcptID, salesID, amount)
	if err != nil {
		return err
	}
	if err := finance.PostOfficialReceiptCashTx(ctx, tx, tenantID, rcptID, receiptDate, partnerID, amount); err != nil {
		return err
	}
	return tx.Commit(ctx)
}

func seedLiteExpenses(ctx context.Context, pool *pgxpool.Pool, tenantID, userID, batchID int64, anchor time.Time, refs liteRefs) error {
	categories := []struct{ cat string; amt float64 }{
		{"Rent", 18000}, {"Power", 4200}, {"Water", 900}, {"Internet", 2500}, {"Fuel", 1800},
	}
	for m := 0; m < 3; m++ {
		monthDate := time.Date(anchor.Year(), anchor.Month(), 1, 0, 0, 0, 0, anchor.Location()).AddDate(0, -m, 0)
		for _, row := range categories {
			expDate := monthDate.AddDate(0, 0, 5)
			if expDate.After(anchor) {
				expDate = anchor
			}
			if err := createLiteExpense(ctx, pool, tenantID, userID, batchID, expDate, refs.suppliers[0].ID, row.cat, row.amt); err != nil {
				return err
			}
		}
	}
	return nil
}

func createLiteExpense(ctx context.Context, pool *pgxpool.Pool, tenantID, userID, batchID int64, expenseDate time.Time, partnerID int64, category string, amount float64) error {
	tx, err := pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	if err := setWriteBatch(ctx, tx, batchID); err != nil {
		return err
	}
	expNo, err := codes.AllocateCode(ctx, tx, tenantID, "expense", smpSeries("fin_expenses"))
	if err != nil {
		return err
	}
	var dateSeq int
	_ = tx.QueryRow(ctx, `select coalesce(max(date_seq),0)+1 from public.fin_expenses where tenant_id=$1 and expense_date=$2::date`,
		tenantID, expenseDate.Format("2006-01-02")).Scan(&dateSeq)
	var id int64
	if err := tx.QueryRow(ctx, `
		insert into public.fin_expenses (
		  tenant_id, expense_date, date_seq, expense_no, partner_id, category, description, amount, created_by_user_id
		) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id`,
		tenantID, expenseDate.Format("2006-01-02"), dateSeq, expNo, partnerID, category, "Sample "+category, amount, userID).Scan(&id); err != nil {
		return err
	}
	if err := finance.PostExpenseAccrualJournalTx(ctx, tx, tenantID, userID, id); err != nil {
		return err
	}
	return tx.Commit(ctx)
}

func loadExtraLiteCustomer(ctx context.Context, tx pgx.Tx, tenantID int64) error {
	rows, err := readMasterCSV("customers.csv")
	if err != nil {
		return err
	}
	idx := headerIndex(rows[0])
	for _, rec := range rows[1:] {
		if rec[idx["partner_code"]] != "C9001" {
			continue
		}
		code := smpMasterCode("C9001")
		name := rec[idx["company_name"]]
		_, err := tx.Exec(ctx, `
			insert into public.inv_partners (tenant_id, partner_code, partner_kind, company_name, status)
			values ($1,$2,'customer',$3,'active') on conflict do nothing`, tenantID, code, name)
		return err
	}
	return nil
}