import { forwardRef, useId, type CSSProperties, type ReactElement, type ReactNode } from 'react';
import { Popover as PopoverRoot, PopoverClose, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from '@ui-sdk/react/popover';
import { Menu as MenuRoot, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@ui-sdk/react/menu';
import { Select as SelectRoot, SelectContent, SelectItem, SelectItemIndicator, SelectTrigger, SelectValue } from '@ui-sdk/react/select';
import type { Tone } from './primitives.js';

type Placement = { side?: 'top' | 'right' | 'bottom' | 'left'; align?: 'start' | 'center' | 'end' };

export type PopoverProps = Placement & {
  trigger: ReactElement;
  title: string;
  children: ReactNode;
  description?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  closeLabel?: string;
  /** Portal into a theme scope outside a clipping ancestor when needed. */
  portalContainer?: HTMLElement;
};

/** A nonmodal paper popup for small, structured content. */
export function Popover({ trigger, title, description, children, open, defaultOpen, onOpenChange,
  side = 'bottom', align = 'start', className, closeLabel = 'Close popover', portalContainer }: PopoverProps) {
  return <PopoverRoot open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange && (next => onOpenChange(next))} modal="trap-focus">
    <PopoverTrigger render={trigger} />
    <PopoverContent side={side} align={align} sideOffset={8} collisionPadding={12} container={portalContainer}
      className={className ? `kraft-popover ${className}` : 'kraft-popover'}>
      <div className="kraft-popover-header">
        <div><PopoverTitle className="kraft-popover-title">{title}</PopoverTitle>
          {description && <PopoverDescription className="kraft-popover-description">{description}</PopoverDescription>}</div>
        <PopoverClose className="kraft-overlay-close" aria-label={closeLabel}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </PopoverClose>
      </div>
      <div className="kraft-popover-body">{children}</div>
    </PopoverContent>
  </PopoverRoot>;
}

export type MenuAction = {
  id: string;
  label: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  disabled?: boolean;
  destructive?: boolean;
};
export type MenuEntry = MenuAction | { separator: true; id: string };

export type MenuProps = Placement & {
  trigger: ReactElement;
  label: string;
  items: readonly MenuEntry[];
  onAction: (id: string, item: MenuAction) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  portalContainer?: HTMLElement;
};

/** A keyboard navigable menu of actions, separate from value selection. */
export function Menu({ trigger, label, items, onAction, open, defaultOpen, onOpenChange,
  side = 'bottom', align = 'end', className, portalContainer }: MenuProps) {
  return <MenuRoot open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange && (next => onOpenChange(next))}
    modal={false} loop={false}>
    <MenuTrigger render={trigger} />
    <MenuContent side={side} align={align} sideOffset={6} collisionPadding={12} aria-label={label} container={portalContainer}
      className={className ? `kraft-menu ${className}` : 'kraft-menu'}>
      {items.map(item => 'separator' in item
        ? <MenuSeparator key={item.id} className="kraft-menu-separator" />
        : <MenuItem key={item.id} value={item.id} className="kraft-menu-item" disabled={item.disabled}
            destructive={item.destructive} onSelect={() => { onAction(item.id, item); }}>
            {item.leading != null && <span className="kraft-menu-leading" aria-hidden="true">{item.leading}</span>}
            <span className="kraft-menu-label">{item.label}</span>
            {item.trailing != null && <span className="kraft-menu-trailing">{item.trailing}</span>}
          </MenuItem>)}
    </MenuContent>
  </MenuRoot>;
}

export type SelectOption = {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
  leading?: ReactNode;
  /** Decorative color marker. Include any status meaning in the option's label. */
  statusDot?: Tone;
};

export type SelectProps = {
  label: string;
  options: readonly SelectOption[];
  variant?: 'default' | 'compact';
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, option: SelectOption | undefined) => void;
  name?: string;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  hideLabel?: boolean;
  description?: string;
  className?: string;
  style?: CSSProperties;
  dir?: 'ltr' | 'rtl';
  portalContainer?: HTMLElement;
};

function SelectOptionMarks({ option }: { option: SelectOption }) {
  return <>
    {option.leading != null && <span className="kraft-select-leading" aria-hidden="true">{option.leading}</span>}
    {option.statusDot && <span className="kraft-select-status-dot" data-tone={option.statusDot} aria-hidden="true" />}
  </>;
}

/** A single choice button and listbox with native form submission. */
export const Select = forwardRef<HTMLButtonElement, SelectProps>(function Select({
  label, options, variant = 'default', value, defaultValue, onValueChange, name, required, disabled,
  placeholder = 'Choose an option', hideLabel = false, description, className, style, dir, portalContainer,
}, ref) {
  const id = useId();
  const compact = variant === 'compact';
  const descriptionIds = [description && `${id}-description`, compact && `${id}-value`].filter(Boolean).join(' ');
  return <div className={className ? `kraft-select ${className}` : 'kraft-select'} style={style} dir={dir}>
    <SelectRoot items={[...options]} value={value === undefined ? undefined : value || null}
      defaultValue={value === undefined ? defaultValue || null : undefined}
      name={name} required={required} disabled={disabled} placeholder={placeholder} modal
      onValueChange={onValueChange && (next => onValueChange(next ?? '', options.find(option => option.value === next)))}>
      <label htmlFor={`${id}-trigger`} className={hideLabel ? 'kraft-visually-hidden' : 'kraft-select-label'}>{label}</label>
      {description && <span className="kraft-select-description" id={`${id}-description`}>{description}</span>}
      <SelectTrigger ref={ref} id={`${id}-trigger`} className="kraft-select-trigger" data-variant={variant}
        aria-describedby={descriptionIds || undefined}>
        {compact ? <SelectValue className="kraft-select-trigger-copy">{state => {
          const selected = options.find(option => option.value === state.value);
          return <>
            {selected && <SelectOptionMarks option={selected} />}
            <span className="kraft-select-trigger-value" id={`${id}-value`}>{selected?.label ?? placeholder}</span>
          </>;
        }}</SelectValue> : <SelectValue />}
        <span className="kraft-select-chevron" aria-hidden="true"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="m3 6 5 5 5-5" /></svg></span>
      </SelectTrigger>
      <SelectContent className="kraft-select-content" sideOffset={6} collisionPadding={12} container={portalContainer}>
        <div className="kraft-select-viewport">
          {options.map(option => <SelectItem key={option.value} value={option.value} label={option.label} aria-label={option.label}
            disabled={option.disabled} className="kraft-select-item">
            <span className="kraft-select-indicator"><SelectItemIndicator aria-hidden="true">✓</SelectItemIndicator></span>
            <SelectOptionMarks option={option} />
            <span className="kraft-select-copy"><span>{option.label}</span>
              {option.description && <span className="kraft-select-option-description">{option.description}</span>}
            </span>
          </SelectItem>)}
        </div>
      </SelectContent>
    </SelectRoot>
  </div>;
});
