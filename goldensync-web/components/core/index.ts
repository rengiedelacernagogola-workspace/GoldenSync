// WHAT: Barrel file — re-exports all @/components/core/* for one import path.
// HOW: Named exports only; no runtime logic.
// KEEP: Add an export block when you create a new core component.
// EDIT: Export lines here — implementation stays in each component file.
// RISK: Low — tree-shaking still applies per imported symbol.

/**
 * Core components barrel — Figma `02 Components` core set.
 */

export {
  Button,
  buttonVariants,
  type ButtonProps,
  type ButtonSize,
  type ButtonVariant,
} from "@/components/core/button";

export {
  Input,
  inputShellVariants,
  type InputProps,
  type InputSize,
} from "@/components/core/input";

export {
  FormField,
  type FormFieldProps,
} from "@/components/core/form-field";

export {
  Textarea,
  type TextareaProps,
} from "@/components/core/textarea";

export {
  Checkbox,
  type CheckboxProps,
} from "@/components/core/checkbox";

export {
  Badge,
  badgeVariants,
  type BadgeProps,
  type BadgeSize,
  type BadgeVariant,
} from "@/components/core/badge";

export {
  StatusChip,
  statusChipVariants,
  type StatusChipProps,
  type StatusChipStatus,
} from "@/components/core/status-chip";

export {
  ResultStatusBadge,
  RESULT_STATUS_VARIANT,
  type ResultStatus,
  type ResultStatusBadgeProps,
} from "@/components/core/result-status-badge";

export {
  Card,
  cardVariants,
  type CardProps,
  type CardVariant,
} from "@/components/core/card";

export { Table, type TableProps } from "@/components/core/table";

export {
  TableHeader,
  type TableHeaderProps,
} from "@/components/core/table-header";

export {
  TableRow,
  type TableRowProps,
  type TableRowState,
} from "@/components/core/table-row";

export {
  MobileRowCard,
  type MobileRowCardProps,
} from "@/components/core/mobile-row-card";

export { NavItem, type NavItemProps } from "@/components/core/nav-item";

export {
  SubjectSwitcher,
  type SubjectSwitcherProps,
} from "@/components/core/subject-switcher";

export {
  Sidebar,
  type SidebarActiveId,
  type SidebarProps,
  type SidebarVariant,
} from "@/components/core/sidebar";

export { Tab, type TabProps } from "@/components/core/tab";

export {
  Tabs,
  type AddSubjectTab,
  type TabsProps,
} from "@/components/core/tabs";

export {
  SegmentedControl,
  type SegmentOption,
  type SegmentedControlProps,
} from "@/components/core/segmented-control";

export { Backdrop, type BackdropProps } from "@/components/core/backdrop";

export { PageLoader } from "@/components/ui/peg-top-loader";

export {
  Modal,
  type ModalProps,
  type ModalVariant,
} from "@/components/core/modal";

export {
  Banner,
  type BannerProps,
  type BannerVariant,
} from "@/components/core/banner";

export {
  Toast,
  type ToastProps,
  type ToastVariant,
} from "@/components/core/toast";

export { Tooltip, type TooltipProps } from "@/components/core/tooltip";

export {
  Skeleton,
  type SkeletonProps,
  type SkeletonType,
} from "@/components/core/skeleton";

export {
  EmptyState,
  type EmptyStateProps,
} from "@/components/core/empty-state";

export {
  ErrorState,
  type ErrorStateProps,
} from "@/components/core/error-state";

export {
  Menu,
  Popover,
  type MenuProps,
} from "@/components/core/menu";

export {
  MenuItem,
  type MenuItemProps,
} from "@/components/core/menu-item";

export {
  ProgressBar,
  type ProgressBarProps,
  type ProgressBarSize,
} from "@/components/core/progress-bar";

export {
  Stepper,
  type StepperProps,
  type StepperStep,
  type StepState,
} from "@/components/core/stepper";

export {
  DropZone,
  type DropZoneProps,
  type DropZoneState,
} from "@/components/core/drop-zone";

export { Chip, type ChipProps } from "@/components/core/chip";

export {
  SegmentedRingProgress,
  type SegmentedRingProgressProps,
} from "@/components/core/segmented-ring-progress";

export {
  SubjectCard,
  type SubjectCardProps,
} from "@/components/core/subject-card";

export {
  SemesterPicker,
  type SemesterPickerProps,
} from "@/components/core/semester-picker";

export {
  OutcomeRow,
  type OutcomeRowProps,
  type OutcomeRowStatus,
} from "@/components/core/outcome-row";

export {
  ActivityRow,
  type ActivityRowProps,
  type ActivityRowState,
} from "@/components/core/activity-row";

export {
  WeekRow,
  WeekTableHeader,
  type WeekRowProps,
  type WeekRowStatus,
  type WeekTableHeaderProps,
} from "@/components/core/week-row";

export {
  ResultCard,
  type ResultCardProps,
  type ResultCardStatus,
  type WeakOutcome,
} from "@/components/core/result-card";

export {
  OutcomeMap,
  type OutcomeMapHighlight,
  type OutcomeMapLink,
  type OutcomeMapNode,
  type OutcomeMapProps,
} from "@/components/core/outcome-map";

export {
  FlaggedField,
  type FlaggedFieldProps,
} from "@/components/core/flagged-field";

export {
  PdfStepIndicator,
  type PdfStepIndicatorProps,
  type PdfStepState,
} from "@/components/core/pdf-step-indicator";

export { TopBar, type TopBarProps } from "@/components/core/top-bar";

export {
  NotificationsMenu,
  type NotificationsMenuProps,
} from "@/components/core/notifications-menu";

export {
  StreakBadge,
  type StreakBadgeProps,
} from "@/components/core/streak-badge";

export {
  ThemeToggle,
  type ThemeToggleProps,
} from "@/components/core/theme-toggle";

export { AppShell, type AppShellProps } from "@/components/core/app-shell";

export {
  MobileBottomDock,
  type MobileBottomDockProps,
} from "@/components/core/mobile-bottom-dock";

export {
  SubjectSwitcherPopover,
  type SubjectSwitcherItem,
  type SubjectSwitcherPopoverProps,
} from "@/components/core/subject-switcher-popover";

export {
  ToastHost,
  type ToastHostProps,
  type ToastItem,
} from "@/components/core/toast-host";
