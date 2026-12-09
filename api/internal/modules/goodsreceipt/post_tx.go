package goodsreceipt

import (
	"context"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5"

	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/inventory"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/fiscalyear"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/inventorygl"
)

// PostValidationError carries field validation messages from goods receipt posting.
type PostValidationError struct {
	Fields map[string]string
}

func (e *PostValidationError) Error() string { return "validation failed" }

// PostGoodsReceiptTx posts a draft, inspection-released goods receipt (inventory-qty lines only).
// Serial- and lot-tracked lines must be fully captured before post; otherwise an error is returned.
func PostGoodsReceiptTx(ctx context.Context, tx pgx.Tx, tenantID, userID, grID int64) error {
	var purchaseOrderID, locationID int64
	var receiptDate time.Time
	var status, inspectionStatus string
	err := tx.QueryRow(ctx, `
		select purchase_order_id, location_id, receipt_date, status, inspection_status
		from public.gr_goods_receipts
		where id = $1 and tenant_id = $2
		for update`, grID, tenantID).Scan(&purchaseOrderID, &locationID, &receiptDate, &status, &inspectionStatus)
	if err != nil {
		return fmt.Errorf("goods receipt not found: %w", err)
	}
	if status != "draft" {
		return &PostValidationError{Fields: map[string]string{"status": "Only draft goods receipts can be posted."}}
	}
	if ferrs := fiscalyear.FieldErrorIfClosed(ctx, tx, tenantID, receiptDate, "receipt_date"); ferrs != nil {
		return &PostValidationError{Fields: ferrs}
	}
	if inspectionStatus != "released" {
		return &PostValidationError{Fields: map[string]string{
			"inspection_status": "Goods receipt must be inspection-released before posting.",
		}}
	}

	var poStatus string
	if err := tx.QueryRow(ctx, `
		select status from public.po_purchase_orders
		where id = $1 and tenant_id = $2 and deleted_at is null
		for update`, purchaseOrderID, tenantID).Scan(&poStatus); err != nil {
		return fmt.Errorf("purchase order not found: %w", err)
	}
	if poStatus != "draft" && poStatus != "confirmed" && poStatus != "partially_received" {
		return &PostValidationError{Fields: map[string]string{"purchase_order_id": "Purchase order is not open for receiving."}}
	}
	if v := validatePOApprovalForReceipt(ctx, tx, tenantID, purchaseOrderID); v != nil {
		return &PostValidationError{Fields: v}
	}

	lineRows, err := tx.Query(ctx, `
		select grl.id, grl.purchase_order_line_id, grl.received_qty::float8,
		  pol.qty::float8, pol.received_qty::float8,
		  pol.item_id, pol.unit_id,
		  coalesce(pol.unit_non_vat, 0)::float8,
		  coalesce(i.track_serial, false), coalesce(i.track_lot, false),
		  coalesce(i.track_inventory_qty, false)
		from public.gr_goods_receipt_lines grl
		join public.po_purchase_order_lines pol on pol.id = grl.purchase_order_line_id
		left join public.inv_items i on i.id = pol.item_id
		where grl.goods_receipt_id = $1
		order by grl.line_no`, grID)
	if err != nil {
		return err
	}

	type linePost struct {
		ID                  int64
		PurchaseOrderLineID int64
		ReceivedQty         float64
		POQty               float64
		POReceivedQty       float64
		ItemID              *int64
		UnitID              *int64
		UnitCost            float64
		BaseQty             float64
		TrackSerial         bool
		TrackLot            bool
		TrackInventory      bool
	}
	var lines []linePost
	hasReceiptQty := false
	for lineRows.Next() {
		var ln linePost
		if err := lineRows.Scan(
			&ln.ID, &ln.PurchaseOrderLineID, &ln.ReceivedQty,
			&ln.POQty, &ln.POReceivedQty,
			&ln.ItemID, &ln.UnitID, &ln.UnitCost,
			&ln.TrackSerial, &ln.TrackLot, &ln.TrackInventory,
		); err != nil {
			return err
		}
		if ln.ReceivedQty <= 0 {
			continue
		}
		hasReceiptQty = true
		openQty := ln.POQty - ln.POReceivedQty
		if ln.ReceivedQty > openQty+0.0001 {
			return &PostValidationError{Fields: map[string]string{
				"received_qty": fmt.Sprintf("Line %d qty exceeds open PO qty", ln.ID),
			}}
		}
		lines = append(lines, ln)
	}
	lineRows.Close()
	if err := lineRows.Err(); err != nil {
		return err
	}
	if !hasReceiptQty {
		return &PostValidationError{Fields: map[string]string{"lines": "At least one line must have a received quantity."}}
	}

	for i := range lines {
		ln := &lines[i]
		ln.BaseQty = ln.ReceivedQty
		if ln.ItemID != nil {
			baseQty, err := inventory.BaseQtyForLine(ctx, tx, tenantID, *ln.ItemID, ln.UnitID, ln.ReceivedQty)
			if err != nil {
				return &PostValidationError{Fields: map[string]string{"unit_id": fmt.Sprintf("Line %d: %v", ln.ID, err)}}
			}
			ln.BaseQty = baseQty
		}
		if ln.TrackSerial || ln.TrackLot {
			return &PostValidationError{Fields: map[string]string{
				"lines": "Serial/lot capture is required for this receipt; use the goods receipt post API.",
			}}
		}
		_, err = tx.Exec(ctx, `
			update public.gr_goods_receipt_lines grl
			set base_unit_cost = coalesce(pol.unit_non_vat, 0),
			    unit_cost = coalesce(pol.unit_non_vat, 0)
			from public.po_purchase_order_lines pol
			where grl.id = $1 and pol.id = grl.purchase_order_line_id`, ln.ID)
		if err != nil {
			return err
		}
	}

	for _, ln := range lines {
		postsQty := ln.TrackInventory || ln.TrackLot || ln.TrackSerial
		if postsQty && ln.ItemID != nil && ln.ReceivedQty > 0 {
			if _, err = tx.Exec(ctx, `
				insert into public.inv_item_location_balances (tenant_id, item_id, location_id, qty_on_hand)
				values ($1, $2, $3, $4)
				on conflict (tenant_id, item_id, location_id)
				do update set qty_on_hand = inv_item_location_balances.qty_on_hand + excluded.qty_on_hand, updated_at = now()`,
				tenantID, *ln.ItemID, locationID, ln.BaseQty); err != nil {
				return err
			}
			if _, err = tx.Exec(ctx, `
				insert into public.inv_stock_movements (
				  tenant_id, item_id, location_id, qty_delta, movement_type, ref_type, ref_id, created_by_user_id
				) values ($1, $2, $3, $4, 'goods_receipt', 'goods_receipt', $5, $6)`,
				tenantID, *ln.ItemID, locationID, ln.BaseQty, grID, userID); err != nil {
				return err
			}
		}
		tag, err := tx.Exec(ctx, `
			update public.po_purchase_order_lines
			set received_qty = received_qty + $1
			where id = $2 and (qty - received_qty) >= $1 - 0.0001`,
			ln.ReceivedQty, ln.PurchaseOrderLineID)
		if err != nil || tag.RowsAffected() == 0 {
			return &PostValidationError{Fields: map[string]string{"received_qty": "Failed to update purchase order line quantity."}}
		}
	}

	var glLines []inventorygl.Line
	for _, ln := range lines {
		postsQty := ln.TrackInventory || ln.TrackLot || ln.TrackSerial
		if ln.ItemID == nil || !postsQty || ln.BaseQty <= 0 {
			continue
		}
		glLines = append(glLines, inventorygl.Line{
			ItemID: *ln.ItemID, Qty: ln.BaseQty, UnitCost: ln.UnitCost, TrackInventory: true,
		})
	}
	if _, err := inventorygl.PostReceiptTx(ctx, tx, tenantID, userID, receiptDate, "goods_receipt", grID, "Goods receipt post", glLines); err != nil {
		return fmt.Errorf("inventory GL receipt: %w", err)
	}

	var openLines int
	if err := tx.QueryRow(ctx, `
		select count(*) from public.po_purchase_order_lines
		where purchase_order_id = $1 and (qty - received_qty) > 0.0001`, purchaseOrderID).Scan(&openLines); err != nil {
		return err
	}
	newPOStatus := "received"
	if openLines > 0 {
		newPOStatus = "partially_received"
	}
	if _, err = tx.Exec(ctx, `update public.po_purchase_orders set status = $1, updated_at = now() where id = $2`, newPOStatus, purchaseOrderID); err != nil {
		return err
	}
	if _, err = tx.Exec(ctx, `update public.gr_goods_receipts set status = 'posted', updated_at = now() where id = $1`, grID); err != nil {
		return err
	}
	return nil
}