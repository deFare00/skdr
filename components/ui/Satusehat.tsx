'use client'

import type { ReactNode } from 'react'
import {
  Accordion as TtdkAccordion,
  Alert as TtdkAlert,
  Avatar as TtdkAvatar,
  Badge as TtdkBadge,
  Banner as TtdkBanner,
  Breadcrumb as TtdkBreadcrumb,
  Button as _TtdkButton,
  Calendar as TtdkCalendar,
  Card as _TtdkCard,
  Checkbox as TtdkCheckbox,
  Chip as TtdkChip,
  Dropdown as TtdkDropdown,
  Flex as TtdkFlex,
  FlexItem as TtdkFlexItem,
  Grid as TtdkGrid,
  GridItem as TtdkGridItem,
  Input as TtdkInput,
  InputNumber as TtdkInputNumber,
  Modal as TtdkModal,
  Pagination as TtdkPagination,
  Popover as TtdkPopover,
  Radio as TtdkRadio,
  Selectbox as TtdkSelectbox,
  Sonner as TtdkSonner,
  Toaster as TtdkToaster,
  toast as ttdkToast,
  Table as TtdkTable,
  DataTable as TtdkDataTable,
  TableHeader as TtdkTableHeader,
  TableBody as TtdkTableBody,
  TableFooter as TtdkTableFooter,
  TableRow as TtdkTableRow,
  TableHead as TtdkTableHead,
  TableCell as _TtdkTableCell,
  TableCaption as TtdkTableCaption,
  TableEmpty as TtdkTableEmpty,
  Tabs as TtdkTabs,
  Text as TtdkText,
  Textarea as TtdkTextarea,
  Tooltip as TtdkTooltip,
} from '@ttdk-design-system/library-react/web'
import type { ComponentProps } from 'react'
import BottomSheet from '@ttdk-design-system/library-react/webview/bottomsheet/bottomsheet'

export type TtdkButtonProps = ComponentProps<typeof _TtdkButton> & {
  iconLeft?: ReactNode
  iconRight?: ReactNode
  id?: string
  title?: string
  role?: string
  'aria-label'?: string
  'aria-selected'?: boolean
  'aria-checked'?: boolean
  'aria-expanded'?: boolean
  'aria-pressed'?: boolean
  'aria-controls'?: string
  'aria-busy'?: boolean
  'data-testid'?: string
}

export function TtdkButton({
  iconLeft,
  iconRight,
  id,
  title,
  role,
  'aria-label': ariaLabel,
  'aria-selected': ariaSelected,
  'aria-checked': ariaChecked,
  'aria-expanded': ariaExpanded,
  'aria-pressed': ariaPressed,
  'aria-controls': ariaControls,
  'aria-busy': ariaBusy,
  'data-testid': dataTestId,
  children,
  ...props
}: TtdkButtonProps) {
  const inner =
    iconLeft || iconRight ? (
      <span className="inline-flex items-center justify-center gap-1.5">
        {iconLeft}
        {children}
        {iconRight}
      </span>
    ) : (
      children
    )
  const btn = <_TtdkButton {...props}>{inner}</_TtdkButton>
  if (
    id ||
    title ||
    role ||
    ariaLabel ||
    ariaSelected !== undefined ||
    ariaChecked !== undefined ||
    ariaExpanded !== undefined ||
    ariaPressed !== undefined ||
    ariaControls ||
    ariaBusy !== undefined ||
    dataTestId
  ) {
    return (
      <span
        id={id}
        title={title}
        role={role}
        aria-label={ariaLabel}
        aria-selected={ariaSelected}
        aria-checked={ariaChecked}
        aria-expanded={ariaExpanded}
        aria-pressed={ariaPressed}
        aria-controls={ariaControls}
        aria-busy={ariaBusy}
        data-testid={dataTestId}
        className={props.block ? 'block w-full' : 'inline-flex'}
      >
        {btn}
      </span>
    )
  }
  return btn
}

export type TtdkCardProps = ComponentProps<typeof _TtdkCard> & {
  padding?: 'none' | 'sm' | 'md' | 'lg'
}

export function TtdkCard({ padding, size, ...props }: TtdkCardProps) {
  return <_TtdkCard size={size ?? (padding && padding !== 'none' ? padding : undefined)} {...props} />
}

export type TtdkTableCellProps = ComponentProps<typeof _TtdkTableCell> & {
  title?: string
}

export function TtdkTableCell({ title, children, ...props }: TtdkTableCellProps) {
  return <_TtdkTableCell {...props}>{title ? <span title={title}>{children}</span> : children}</_TtdkTableCell>
}

export {
  TtdkAccordion,
  TtdkAlert,
  TtdkAvatar,
  TtdkBadge,
  TtdkBanner,
  TtdkBreadcrumb,
  TtdkCalendar,
  TtdkCheckbox,
  TtdkChip,
  TtdkDropdown,
  TtdkFlex,
  TtdkFlexItem,
  TtdkGrid,
  TtdkGridItem,
  TtdkInput,
  TtdkInputNumber,
  TtdkModal,
  TtdkPagination,
  TtdkPopover,
  TtdkRadio,
  TtdkSelectbox,
  TtdkSonner,
  TtdkToaster,
  ttdkToast,
  TtdkTable,
  TtdkDataTable,
  TtdkTableHeader,
  TtdkTableBody,
  TtdkTableFooter,
  TtdkTableRow,
  TtdkTableHead,
  TtdkTableCaption,
  TtdkTableEmpty,
  TtdkTableHeader as TableHeader,
  TtdkTableBody as TableBody,
  TtdkTableFooter as TableFooter,
  TtdkTableRow as TableRow,
  TtdkTableHead as TableHead,
  TtdkTableCell as TableCell,
  TtdkTableCaption as TableCaption,
  TtdkTableEmpty as TableEmpty,
  TtdkTabs,
  TtdkText,
  TtdkTextarea,
  TtdkTooltip,
  BottomSheet as TtdkBottomSheet,
}

export type SatusehatTone = 'primary' | 'success' | 'info' | 'warning' | 'danger' | 'neutral'

export function SatusehatBadge({
  tone = 'primary',
  appearance = 'soft',
  size = 'sm',
  rounded = 'full',
  dot = false,
  className = '',
  children,
}: {
  tone?: SatusehatTone
  appearance?: 'soft' | 'solid' | 'outline'
  size?: 'sm' | 'md' | 'lg'
  rounded?: 'none' | 'sm' | 'md' | 'lg' | 'full'
  dot?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <TtdkBadge
      variant={tone}
      appearance={appearance}
      size={size}
      rounded={rounded}
      dot={dot}
      className={className}
    >
      {children}
    </TtdkBadge>
  )
}

export function SatusehatEmpty({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <TtdkCard
      variant="flat"
      rounded="md"
      size="lg"
      className="border border-dashed border-[var(--ttdk-stroke-divider)] bg-[var(--ttdk-bg-base-secondary)] text-center"
    >
      <div className="mx-auto flex max-w-md flex-col items-center gap-2 py-6">
        {icon && (
          <div className="mb-1 flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--ttdk-bg-card)] text-[var(--ttdk-text-icon-secondary)] shadow-xs">
            {icon}
          </div>
        )}
        <TtdkText as="p" size="sm" weight="bold" style={{ color: 'var(--ttdk-text-icon-primary)' }}>
          {title}
        </TtdkText>
        {description && (
          <TtdkText as="p" size="xs" weight="normal" style={{ color: 'var(--ttdk-text-icon-secondary)' }}>
            {description}
          </TtdkText>
        )}
        {action && <div className="mt-2">{action}</div>}
      </div>
    </TtdkCard>
  )
}
