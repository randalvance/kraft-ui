import { createContext, useContext, type ReactElement, type ReactNode } from 'react';
import { Tooltip as TooltipRoot, TooltipContent, TooltipTrigger } from '@ui-sdk/react/tooltip';

const TooltipDelayContext = createContext(400);

export type TooltipProviderProps = {
  children: ReactNode;
  delayDuration?: number;
};

/** Shares the hover delay across a group of tooltips, such as an icon rail. */
export function TooltipProvider({ children, delayDuration = 400 }: TooltipProviderProps) {
  return <TooltipDelayContext.Provider value={delayDuration}>{children}</TooltipDelayContext.Provider>;
}

export type TooltipProps = {
  trigger: ReactElement;
  content: string;
  side?: 'top' | 'right' | 'bottom' | 'left';
  align?: 'start' | 'center' | 'end';
  delayDuration?: number;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  /** Portal into a theme scope outside a clipping ancestor when needed. */
  portalContainer?: HTMLElement;
};

/** A short paper label for a named control; content is noninteractive text. */
export function Tooltip({ trigger, content, side = 'top', align = 'center', delayDuration,
  open, defaultOpen, onOpenChange, className, portalContainer }: TooltipProps) {
  const groupDelay = useContext(TooltipDelayContext);
  return <TooltipRoot type="description" delay={delayDuration ?? groupDelay} open={open} defaultOpen={defaultOpen}
    onOpenChange={onOpenChange && (next => onOpenChange(next))}>
    <TooltipTrigger render={trigger} />
    <TooltipContent side={side} align={align} sideOffset={7} collisionPadding={10} container={portalContainer}
      className={className ? `kraft-tooltip ${className}` : 'kraft-tooltip'}>{content}</TooltipContent>
  </TooltipRoot>;
}
