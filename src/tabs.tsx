import { forwardRef, useCallback, useEffect, useId, useRef, useState, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { Tabs as TabsRoot, TabsList, TabsPanel, TabsTab } from '@ui-sdk/react/tabs';
import { Tooltip, TooltipProvider } from './tooltip.js';

export type TabItem = {
  id: string;
  label: string;
  content?: ReactNode;
  /** DOM IDs for linking the tab and panel. Supply both for an external panel. */
  tabId?: string;
  panelId?: string;
  /** Hides the visible label when a leading icon is supplied and uses it as a tooltip. */
  iconOnly?: boolean;
  description?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  disabled?: boolean;
};

export type TabsProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  /** Names the tab list. Item IDs must be unique and stable. */
  'aria-label': string;
  items: readonly TabItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string, item: TabItem) => void;
  /** Use manual activation when showing a pane may take noticeable time. */
  activationMode?: 'automatic' | 'manual';
  orientation?: 'horizontal' | 'vertical';
  /** Use bare panes inside another sheet, or supply your own external panes. */
  panel?: 'paper' | 'bare' | 'external';
  /** Lets built-in panes use the available height and scroll independently of the strip. */
  fill?: boolean;
};

type ScrollEdges = 'start' | 'end' | 'both';

/** A paper tab strip and its panes, with one tab stop and linked ARIA relationships. */
export const Tabs = forwardRef<HTMLDivElement, TabsProps>(function Tabs({
  items, value, defaultValue, onValueChange, activationMode = 'automatic', orientation = 'horizontal',
  panel = 'paper', fill = false, className, 'aria-label': ariaLabel, ...props
}, ref) {
  const [scrollEdges, setScrollEdges] = useState<ScrollEdges>();
  const [tooltipHost, setTooltipHost] = useState<HTMLDivElement | null>(null);
  const prefix = useId();
  const scrollRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const enabledId = (id: string | undefined) => (items.find(item => item.id === id && !item.disabled) ?? items.find(item => !item.disabled))?.id ?? null;
  const tabs = items.map((item, index) => ({
    item,
    tabId: item.tabId ?? `${prefix}-tab-${index}`,
    panelId: item.panelId ?? (panel === 'external' ? undefined : `${prefix}-panel-${index}`),
    descriptionId: item.description ? `${prefix}-description-${index}` : undefined,
    iconOnly: item.iconOnly && item.leading != null,
  }));

  const updateScrollEdges = useCallback(() => {
    const scroll = scrollRef.current;
    if (!scroll) return;
    const vertical = orientation === 'vertical';
    const offset = vertical ? scroll.scrollTop : Math.abs(scroll.scrollLeft);
    const range = vertical ? scroll.scrollHeight - scroll.clientHeight : scroll.scrollWidth - scroll.clientWidth;
    const moreAtStart = range > 1 && offset > 1;
    const moreAtEnd = range - offset > 1;
    setScrollEdges(moreAtStart ? (moreAtEnd ? 'both' : 'start') : moreAtEnd ? 'end' : undefined);
  }, [orientation]);

  useEffect(() => {
    const scroll = scrollRef.current;
    const list = listRef.current;
    if (!scroll || !list) return;
    updateScrollEdges();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(updateScrollEdges);
    observer.observe(scroll);
    observer.observe(list);
    return () => observer.disconnect();
  }, [updateScrollEdges]);

  return <TabsRoot {...props} ref={ref} className={className ? `kraft-tabs ${className}` : 'kraft-tabs'}
    orientation={orientation} activation={activationMode}
    value={value === undefined ? undefined : enabledId(value)} defaultValue={value === undefined ? enabledId(defaultValue) : undefined}
    onValueChange={onValueChange && (next => {
      const item = items.find(candidate => candidate.id === next);
      if (item) onValueChange(item.id, item);
    })}
    data-panel={panel} data-fill={fill && panel !== 'external' ? true : undefined}>
    <div className="kraft-tab-strip" ref={tabs.some(tab => tab.iconOnly) ? setTooltipHost : undefined}
      data-scroll-start={scrollEdges === 'start' || scrollEdges === 'both' || undefined}
      data-scroll-end={scrollEdges === 'end' || scrollEdges === 'both' || undefined}>
      <div className="kraft-tab-scroll" ref={scrollRef} tabIndex={-1} onScroll={updateScrollEdges}>
        <TabsList ref={listRef} aria-label={ariaLabel} className="kraft-tab-list">
          <TooltipProvider>
            {tabs.map(({ item, tabId, panelId, descriptionId, iconOnly }) => {
              const tab = <TabsTab key={item.id} value={item.id} id={tabId} aria-controls={panelId} aria-describedby={descriptionId}
                disabled={item.disabled} className="kraft-tab" data-icon-only={iconOnly || undefined}>
                {item.leading != null && <span className="kraft-tab-leading" aria-hidden="true">{item.leading}</span>}
                <span className="kraft-tab-copy">
                  <span className={iconOnly ? 'kraft-visually-hidden' : 'kraft-tab-label'}>{item.label}</span>
                  {descriptionId && <span id={descriptionId} className="kraft-tab-description" aria-hidden="true">{item.description}</span>}
                </span>
                {item.trailing != null && <> <span className="kraft-tab-trailing">{item.trailing}</span></>}
              </TabsTab>;
              return iconOnly ? <Tooltip key={item.id} trigger={tab} content={item.label} portalContainer={tooltipHost ?? undefined} /> : tab;
            })}
          </TooltipProvider>
        </TabsList>
      </div>
    </div>
    {panel !== 'external' && tabs.map(({ item, panelId }) => <TabsPanel key={item.id} value={item.id} id={panelId} keepMounted
      className="kraft-tab-panel">{item.content}</TabsPanel>)}
  </TabsRoot>;
});
