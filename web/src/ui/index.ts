/**
 * BluearmERP Simple-mode UI kit (SolidJS).
 * Import from `web/src/ui` in Simple views; side-effect CSS loads tokens, motion, and `.ba-simple` patterns.
 */
import "./tokens.css";
import "./motion.css";
import "./simple.css";

export { Icon, IconLabel, type IconProps, type IconSize, type IconAnimate } from "./Icon";
export type { IconName } from "./icons.generated";
export { Button, type ButtonProps, type ButtonVariant, type ButtonSize } from "./Button";
export { StatusPill, type StatusPillProps, type StatusTone } from "./StatusPill";
export { Badge, type BadgeProps } from "./Badge";
export { PageHeader, type PageHeaderProps } from "./PageHeader";
export { EmptyState, type EmptyStateProps } from "./EmptyState";
export { Skeleton, type SkeletonProps } from "./Skeleton";
export { Banner, type BannerProps, type BannerTone } from "./Banner";
export { KeyValue, type KeyValueProps, type KeyValueItem } from "./KeyValue";
export { LifecycleStatus, type LifecycleStatusProps, type LifecycleStep } from "./LifecycleStatus";
export { DocumentChain, type DocumentChainProps, type ChainDoc } from "./DocumentChain";
export { NextAction, type NextActionProps } from "./NextAction";
export { PostingPreview, type PostingPreviewProps, type PostingLine } from "./PostingPreview";
export { RelatedDocs, type RelatedDocsProps, type RelatedDocItem } from "./RelatedDocs";
export { ActivityLog, type ActivityLogProps, type ActivityItem } from "./ActivityLog";
export { GuidedTransaction, type GuidedTransactionProps } from "./GuidedTransaction";
export { ModuleHub, type ModuleHubProps } from "./ModuleHub";
export { StartTile, type StartTileProps } from "./StartTile";
export { KpiTile, type KpiTileProps } from "./KpiTile";
export { DataTable, type DataTableProps, type DataTableColumn } from "./DataTable";
export { SimpleGate, type SimpleGateProps } from "./SimpleGate";
export { SearchField, type SearchFieldProps } from "./SearchField";
export { FilterChip, type FilterChipProps } from "./FilterChip";
export { KpiCard, type KpiCardProps } from "./KpiCard";
export { SimpleT2List, type SimpleT2ListProps, type SimpleT2Col } from "./SimpleT2List";