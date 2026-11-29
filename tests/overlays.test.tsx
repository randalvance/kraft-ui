import { createRef, useState } from 'react';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Button, Menu, Popover, Select, Tooltip, TooltipProvider, type MenuEntry, type SelectOption } from '../src';

const wait = (ms: number) => act(() => new Promise(resolve => setTimeout(resolve, ms)));
const moveTo = (user: ReturnType<typeof userEvent.setup>, target: Element) => user.pointer([
  { target, coords: { clientX: 600, clientY: 600 } },
  { target, coords: { clientX: 900, clientY: 100 } },
]);

describe('Tooltip', () => {
  // Tooltips open at once for a moment after another closes, across tests too.
  beforeEach(() => wait(450));

  it('opens after its hover delay, describes its trigger, and closes when the pointer leaves', async () => {
    const user = userEvent.setup();
    render(<><Tooltip trigger={<button type="button">New session</button>} content="Start a new session" delayDuration={150} />
      <p>Elsewhere</p></>);
    const trigger = screen.getByRole('button', { name: 'New session' });
    await user.hover(trigger);
    await wait(60);
    expect(screen.queryByRole('tooltip')).toBeNull();
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Start a new session');
    expect(trigger).toHaveAccessibleDescription('Start a new session');
    await moveTo(user, screen.getByText('Elsewhere'));
    await waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull());
  });

  it('waits 400ms by default', async () => {
    const user = userEvent.setup();
    render(<Tooltip trigger={<button type="button">Search</button>} content="Find a session" />);
    await user.hover(screen.getByRole('button', { name: 'Search' }));
    await wait(250);
    expect(screen.queryByRole('tooltip')).toBeNull();
    expect(await screen.findByRole('tooltip', {}, { timeout: 1000 })).toHaveTextContent('Find a session');
  });

  it('opens at once on keyboard focus and closes on Escape with focus kept on the trigger', async () => {
    const user = userEvent.setup();
    render(<Tooltip trigger={<button type="button">New session</button>} content="Start a new session" delayDuration={2000} />);
    await user.tab();
    const trigger = screen.getByRole('button', { name: 'New session' });
    expect(trigger).toHaveFocus();
    expect(screen.getByRole('tooltip')).toHaveTextContent('Start a new session');
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull());
    expect(trigger).toHaveFocus();
  });

  it('closes when its trigger is pressed and keeps the trigger\'s own handlers and ref', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const ref = createRef<HTMLButtonElement>();
    render(<Tooltip trigger={<button ref={ref} type="button" onClick={onClick}>Archive</button>} content="Archive the proof" delayDuration={0} />);
    const trigger = screen.getByRole('button', { name: 'Archive' });
    expect(ref.current).toBe(trigger);
    await user.hover(trigger);
    await screen.findByRole('tooltip');
    await user.click(trigger);
    expect(onClick).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull());
  });

  it('supports controlled and initially open states', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const { rerender, unmount } = render(<Tooltip trigger={<button type="button">Export</button>} content="Download as CSV"
      open={false} onOpenChange={onOpenChange} delayDuration={0} />);
    await user.hover(screen.getByRole('button', { name: 'Export' }));
    await waitFor(() => expect(onOpenChange).toHaveBeenLastCalledWith(true));
    expect(screen.queryByRole('tooltip')).toBeNull();
    rerender(<Tooltip trigger={<button type="button">Export</button>} content="Download as CSV"
      open onOpenChange={onOpenChange} delayDuration={0} />);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Download as CSV');
    await user.keyboard('{Escape}');
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Download as CSV');
    unmount();
    render(<Tooltip trigger={<button type="button">Print</button>} content="Send to the printer" defaultOpen />);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Send to the printer');
  });

  it('renders inside its theme scope, or in a portal container, with its class names', () => {
    const container = document.createElement('div');
    document.body.append(container);
    const { rerender } = render(<div data-testid="scope"><Tooltip trigger={<button type="button">Pin</button>}
      content="Pin the proof" defaultOpen className="extra" /></div>);
    const tip = screen.getByRole('tooltip');
    expect(screen.getByTestId('scope')).toContainElement(tip);
    expect(tip.closest('.kraft-tooltip')).toHaveClass('extra');
    rerender(<div data-testid="scope"><Tooltip trigger={<button type="button">Pin</button>}
      content="Pin the proof" defaultOpen portalContainer={container} /></div>);
    expect(container).toContainElement(screen.getByRole('tooltip'));
    expect(screen.getByTestId('scope')).not.toContainElement(screen.getByRole('tooltip'));
    container.remove();
  });

  it('shares the provider delay and opens the next grouped tooltip at once', async () => {
    const user = userEvent.setup();
    render(<TooltipProvider delayDuration={150}>
      <Tooltip trigger={<button type="button">New</button>} content="Start a session" />
      <Tooltip trigger={<button type="button">Find</button>} content="Find a session" />
      <p>Between</p>
    </TooltipProvider>);
    await user.hover(screen.getByRole('button', { name: 'New' }));
    await wait(60);
    expect(screen.queryByRole('tooltip')).toBeNull();
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Start a session');
    await moveTo(user, screen.getByText('Between'));
    await user.hover(screen.getByRole('button', { name: 'Find' }));
    await wait(20);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Find a session');
    expect(screen.getAllByRole('tooltip')).toHaveLength(1);
  });

  it('lets a tooltip override the provider delay', async () => {
    const user = userEvent.setup();
    render(<TooltipProvider delayDuration={2000}>
      <Tooltip trigger={<button type="button">New</button>} content="Start a session" delayDuration={0} />
    </TooltipProvider>);
    await user.hover(screen.getByRole('button', { name: 'New' }));
    expect(await screen.findByRole('tooltip', {}, { timeout: 300 })).toHaveTextContent('Start a session');
  });
});

describe('Popover', () => {
  const popover = (props: Partial<Parameters<typeof Popover>[0]> = {}) => <>
    <Popover title="Context window" description="A little room remains" trigger={<Button>Show context</Button>} {...props}>
      <p>31% left</p>
      <button type="button">Refresh</button>
    </Popover>
    <button type="button">Outside</button>
  </>;

  it('opens a named, described nonmodal dialog and moves focus into it', async () => {
    render(popover());
    const trigger = screen.getByRole('button', { name: 'Show context' });
    expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(trigger);
    const dialog = screen.getByRole('dialog', { name: 'Context window' });
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(dialog).toHaveAccessibleDescription('A little room remains');
    expect(dialog).toHaveTextContent('31% left');
    expect(within(dialog).getByRole('button', { name: 'Close popover' })).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Outside' })).toBeVisible();
  });

  it('closes from its close button, Escape, and the trigger, returning focus to the trigger', async () => {
    const onOpenChange = vi.fn();
    render(popover({ onOpenChange, closeLabel: 'Done' }));
    const trigger = screen.getByRole('button', { name: 'Show context' });
    await userEvent.click(trigger);
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    await userEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(trigger).toHaveFocus();
    await userEvent.click(trigger);
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(trigger).toHaveFocus();
    await userEvent.click(trigger);
    await userEvent.click(trigger);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it('closes on an outside press and leaves focus where it moves without pulling it back', async () => {
    render(popover());
    const outside = screen.getByRole('button', { name: 'Outside' });
    await userEvent.click(screen.getByRole('button', { name: 'Show context' }));
    await userEvent.click(outside);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(outside).toHaveFocus();
    await userEvent.click(screen.getByRole('button', { name: 'Show context' }));
    act(() => outside.focus());
    expect(screen.getByRole('dialog', { name: 'Context window' })).toBeVisible();
    expect(outside).toHaveFocus();
  });

  it('wraps Tab and Shift+Tab inside the open popover', async () => {
    render(popover());
    await userEvent.click(screen.getByRole('button', { name: 'Show context' }));
    const dialog = screen.getByRole('dialog', { name: 'Context window' });
    await userEvent.tab();
    expect(within(dialog).getByRole('button', { name: 'Refresh' })).toHaveFocus();
    await userEvent.tab();
    expect(within(dialog).getByRole('button', { name: 'Close popover' })).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(within(dialog).getByRole('button', { name: 'Refresh' })).toHaveFocus();
    expect(dialog).toBeVisible();
  });

  it('supports controlled and initially open states', async () => {
    const onOpenChange = vi.fn();
    const { rerender, unmount } = render(popover({ open: false, onOpenChange }));
    await userEvent.click(screen.getByRole('button', { name: 'Show context' }));
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(screen.queryByRole('dialog')).toBeNull();
    rerender(popover({ open: true, onOpenChange }));
    expect(screen.getByRole('dialog', { name: 'Context window' })).toBeVisible();
    await userEvent.keyboard('{Escape}');
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(screen.getByRole('dialog', { name: 'Context window' })).toBeVisible();
    unmount();
    render(popover({ defaultOpen: true, title: 'Margins' }));
    expect(screen.getByRole('dialog', { name: 'Margins' })).toBeVisible();
  });

  it('renders inside its theme scope, or in a portal container, with its class names', () => {
    const container = document.createElement('div');
    document.body.append(container);
    const { rerender } = render(<div data-testid="scope">{popover({ defaultOpen: true, className: 'extra' })}</div>);
    const dialog = screen.getByRole('dialog');
    expect(screen.getByTestId('scope')).toContainElement(dialog);
    expect(dialog).toHaveClass('kraft-popover', 'extra');
    rerender(<div data-testid="scope">{popover({ defaultOpen: true, portalContainer: container })}</div>);
    expect(container).toContainElement(screen.getByRole('dialog'));
    container.remove();
  });
});

describe('Menu', () => {
  const items: MenuEntry[] = [
    { id: 'open', label: 'Open session', leading: <svg data-testid="leading" /> },
    { id: 'duplicate', label: 'Duplicate', trailing: '⌘D' },
    { id: 'share', label: 'Share', disabled: true },
    { separator: true, id: 'divider' },
    { id: 'rename', label: 'Rename' },
    { id: 'remove', label: 'Remove from list', destructive: true },
  ];
  const menu = (props: Partial<Parameters<typeof Menu>[0]> = {}) => <>
    <Menu label="Session actions" trigger={<Button>Actions</Button>} items={items} onAction={() => {}} {...props} />
    <button type="button">Outside</button>
  </>;

  it('opens a menu of actions named by its trigger from a click', async () => {
    render(menu({ className: 'extra' }));
    const trigger = screen.getByRole('button', { name: 'Actions' });
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(trigger);
    const list = screen.getByRole('menu', { name: 'Actions' });
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(list).toHaveClass('kraft-menu', 'extra');
    expect(within(list).getAllByRole('menuitem').map(item => item.textContent))
      .toEqual(['Open session', 'Duplicate⌘D', 'Share', 'Rename', 'Remove from list']);
    expect(within(list).getByRole('menuitem', { name: /^Duplicate/ })).toHaveClass('kraft-menu-item');
    expect(within(list).getByRole('menuitem', { name: 'Share' })).toHaveAttribute('aria-disabled', 'true');
    expect(within(list).getByRole('menuitem', { name: 'Remove from list' })).toHaveAttribute('data-destructive');
    expect(within(list).getByTestId('leading').closest('[aria-hidden="true"]')).not.toBeNull();
    expect(within(list).getByRole('separator')).toHaveClass('kraft-menu-separator');
    await waitFor(() => expect(list).toContainElement(document.activeElement as HTMLElement));
    expect(screen.getByRole('button', { name: 'Outside' })).toBeVisible();
  });

  it.each(['{Enter}', ' ', '{ArrowDown}'])('opens from the keyboard with %s on the first item', async key => {
    render(menu());
    screen.getByRole('button', { name: 'Actions' }).focus();
    await userEvent.keyboard(key);
    expect(screen.getByRole('menuitem', { name: 'Open session' })).toHaveFocus();
  });

  it('moves through items, disabled ones included, with arrows, Home, End, and typeahead without wrapping', async () => {
    render(menu());
    screen.getByRole('button', { name: 'Actions' }).focus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: /^Duplicate/ })).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Share' })).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Rename' })).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}{ArrowUp}');
    expect(screen.getByRole('menuitem', { name: /^Duplicate/ })).toHaveFocus();
    await userEvent.keyboard('{End}');
    expect(screen.getByRole('menuitem', { name: 'Remove from list' })).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Remove from list' })).toHaveFocus();
    await userEvent.keyboard('{Home}');
    expect(screen.getByRole('menuitem', { name: 'Open session' })).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}');
    expect(screen.getByRole('menuitem', { name: 'Open session' })).toHaveFocus();
    await userEvent.keyboard('r');
    expect(screen.getByRole('menuitem', { name: 'Rename' })).toHaveFocus();
  });

  it.each(['{Enter}', ' '])('runs the focused action with %s, closes, and returns focus', async key => {
    const onAction = vi.fn();
    render(menu({ onAction }));
    const trigger = screen.getByRole('button', { name: 'Actions' });
    trigger.focus();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    await userEvent.keyboard(key);
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onAction).toHaveBeenCalledWith('duplicate', items[1]);
    expect(screen.queryByRole('menu')).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it('runs a clicked action and ignores disabled items', async () => {
    const onAction = vi.fn();
    render(menu({ onAction }));
    const trigger = screen.getByRole('button', { name: 'Actions' });
    await userEvent.click(trigger);
    await userEvent.click(screen.getByRole('menuitem', { name: 'Share' }));
    expect(onAction).not.toHaveBeenCalled();
    expect(screen.getByRole('menu')).toBeVisible();
    await userEvent.click(screen.getByRole('menuitem', { name: 'Remove from list' }));
    expect(onAction).toHaveBeenCalledWith('remove', items[5]);
    expect(screen.queryByRole('menu')).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it('closes on Escape, the trigger, and an outside press without running an action', async () => {
    const onAction = vi.fn();
    const onOpenChange = vi.fn();
    render(menu({ onAction, onOpenChange }));
    const trigger = screen.getByRole('button', { name: 'Actions' });
    await userEvent.click(trigger);
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(trigger).toHaveFocus();
    await userEvent.click(trigger);
    await userEvent.click(trigger);
    expect(screen.queryByRole('menu')).toBeNull();
    await userEvent.click(trigger);
    await userEvent.click(screen.getByRole('button', { name: 'Outside' }));
    expect(screen.queryByRole('menu')).toBeNull();
    expect(onAction).not.toHaveBeenCalled();
  });

  it('supports controlled and initially open states', async () => {
    const onOpenChange = vi.fn();
    const { rerender, unmount } = render(menu({ open: false, onOpenChange }));
    await userEvent.click(screen.getByRole('button', { name: 'Actions' }));
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(screen.queryByRole('menu')).toBeNull();
    rerender(menu({ open: true, onOpenChange }));
    expect(screen.getByRole('menu', { name: 'Actions' })).toBeVisible();
    await userEvent.keyboard('{Escape}');
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(screen.getByRole('menu')).toBeVisible();
    unmount();
    render(menu({ defaultOpen: true, trigger: <Button>Proof actions</Button> }));
    expect(screen.getByRole('menu', { name: 'Proof actions' })).toBeVisible();
  });

  it('renders inside its theme scope, or in a portal container', () => {
    const container = document.createElement('div');
    document.body.append(container);
    const { rerender } = render(<div data-testid="scope">{menu({ defaultOpen: true })}</div>);
    expect(screen.getByTestId('scope')).toContainElement(screen.getByRole('menu'));
    rerender(<div data-testid="scope">{menu({ defaultOpen: true, portalContainer: container })}</div>);
    expect(container).toContainElement(screen.getByRole('menu'));
    container.remove();
  });
});

describe('Select', () => {
  const options: SelectOption[] = [
    { value: 'all', label: 'All workspaces' },
    { value: 'lighthouse', label: 'Lighthouse Web', description: 'Three sessions' },
    { value: 'retired', label: 'Retired workspace', disabled: true },
    { value: 'orbit', label: 'Orbit Billing', description: 'Thirteen sessions' },
  ];

  it('names and describes its trigger and shows the placeholder or the chosen label', async () => {
    const { rerender, unmount } = render(<Select label="Workspace" description="Where the session runs" options={options} />);
    const trigger = screen.getByRole('combobox', { name: 'Workspace' });
    expect(trigger).toHaveAccessibleDescription('Where the session runs');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveTextContent('Choose an option');
    await userEvent.click(screen.getByText('Workspace'));
    expect(screen.getByRole('listbox')).toBeVisible();
    await userEvent.keyboard('{Escape}');
    expect(trigger).toHaveFocus();
    rerender(<Select label="Workspace" options={options} placeholder="Pick one" hideLabel required />);
    expect(screen.getByRole('combobox', { name: 'Workspace' })).toHaveTextContent('Pick one');
    expect(screen.getByRole('combobox', { name: 'Workspace' })).toBeRequired();
    unmount();
    render(<Select label="Workspace" options={options} defaultValue="orbit" />);
    expect(screen.getByRole('combobox', { name: 'Workspace' })).toHaveTextContent('Orbit Billing');
  });

  it('chooses an option with the pointer and reports the value with its option', async () => {
    const onValueChange = vi.fn();
    render(<Select label="Workspace" options={options} defaultValue="all" onValueChange={onValueChange} />);
    const trigger = screen.getByRole('combobox', { name: 'Workspace' });
    await userEvent.click(trigger);
    const listbox = screen.getByRole('listbox');
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(within(listbox).getAllByRole('option').map(option => option.getAttribute('aria-selected')))
      .toEqual(['true', 'false', 'false', 'false']);
    expect(within(listbox).getByRole('option', { name: 'All workspaces' })).toHaveTextContent('✓');
    expect(within(listbox).getByRole('option', { name: 'Lighthouse Web' })).not.toHaveTextContent('✓');
    expect(within(listbox).getByRole('option', { name: 'Lighthouse Web' })).toHaveTextContent('Three sessions');
    expect(within(listbox).getByRole('option', { name: 'Retired workspace' })).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(within(listbox).getByRole('option', { name: 'Retired workspace' }));
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.click(within(listbox).getByRole('option', { name: 'Orbit Billing' }));
    expect(onValueChange).toHaveBeenCalledWith('orbit', options[3]);
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(trigger).toHaveTextContent('Orbit Billing');
    expect(trigger).toHaveFocus();
  });

  it.each(['{Enter}', ' ', '{ArrowDown}'])('opens from the keyboard with %s and chooses with arrows and Enter', async key => {
    const onValueChange = vi.fn();
    render(<Select label="Workspace" options={options} defaultValue="lighthouse" onValueChange={onValueChange} />);
    const trigger = screen.getByRole('combobox', { name: 'Workspace' });
    trigger.focus();
    await userEvent.keyboard(key);
    expect(screen.getByRole('listbox')).toBeVisible();
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(onValueChange).toHaveBeenCalledWith('orbit', options[3]);
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(trigger).toHaveTextContent('Orbit Billing');
    expect(trigger).toHaveFocus();
  });

  it('finds options by typing while open', async () => {
    const onValueChange = vi.fn();
    render(<Select label="Workspace" options={options} defaultValue="all" onValueChange={onValueChange} />);
    screen.getByRole('combobox', { name: 'Workspace' }).focus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard('o');
    await userEvent.keyboard('{Enter}');
    expect(onValueChange).toHaveBeenCalledWith('orbit', options[3]);
  });

  it('chooses an option by typing on the closed trigger', async () => {
    const onValueChange = vi.fn();
    render(<Select label="Workspace" options={options} defaultValue="all" onValueChange={onValueChange} />);
    const trigger = screen.getByRole('combobox', { name: 'Workspace' });
    trigger.focus();
    await userEvent.keyboard('o');
    expect(onValueChange).toHaveBeenCalledWith('orbit', options[3]);
    expect(trigger).toHaveTextContent('Orbit Billing');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('closes on Escape without changing the value and ignores choosing the current value', async () => {
    const onValueChange = vi.fn();
    render(<Select label="Workspace" options={options} defaultValue="all" onValueChange={onValueChange} />);
    const trigger = screen.getByRole('combobox', { name: 'Workspace' });
    await userEvent.click(trigger);
    await userEvent.keyboard('{ArrowDown}{Escape}');
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(trigger).toHaveTextContent('All workspaces');
    expect(trigger).toHaveFocus();
    await userEvent.click(trigger);
    await userEvent.click(screen.getByRole('option', { name: 'All workspaces' }));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('follows a controlled value', async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Select label="Workspace" options={options} value="all" onValueChange={onValueChange} />);
    const trigger = screen.getByRole('combobox', { name: 'Workspace' });
    await userEvent.click(trigger);
    await userEvent.click(screen.getByRole('option', { name: 'Orbit Billing' }));
    expect(onValueChange).toHaveBeenCalledWith('orbit', options[3]);
    expect(trigger).toHaveTextContent('All workspaces');
    rerender(<Select label="Workspace" options={options} value="lighthouse" onValueChange={onValueChange} />);
    expect(trigger).toHaveTextContent('Lighthouse Web');
  });

  it('submits its value by name and validates required', async () => {
    function Form() {
      const [disabled, setDisabled] = useState(false);
      return <form aria-label="Session">
        <Select label="Workspace" name="workspace" options={options} required disabled={disabled} />
        <button type="button" onClick={() => setDisabled(true)}>Lock</button>
      </form>;
    }
    render(<Form />);
    const form = screen.getByRole<HTMLFormElement>('form', { name: 'Session' });
    expect(new FormData(form).get('workspace')).toBe('');
    expect(form.checkValidity()).toBe(false);
    await userEvent.click(screen.getByRole('combobox', { name: 'Workspace' }));
    await userEvent.click(screen.getByRole('option', { name: 'Lighthouse Web' }));
    expect(new FormData(form).get('workspace')).toBe('lighthouse');
    expect(form.checkValidity()).toBe(true);
    await userEvent.click(screen.getByRole('button', { name: 'Lock' }));
    expect(screen.getByRole('combobox', { name: 'Workspace' })).toBeDisabled();
    expect(new FormData(form).has('workspace')).toBe(false);
  });

  it('restores its default value when its form resets', async () => {
    render(<form aria-label="Session"><Select label="Workspace" name="workspace" options={options} defaultValue="all" />
      <button type="reset">Reset</button></form>);
    const form = screen.getByRole<HTMLFormElement>('form', { name: 'Session' });
    await userEvent.click(screen.getByRole('combobox', { name: 'Workspace' }));
    await userEvent.click(screen.getByRole('option', { name: 'Orbit Billing' }));
    expect(new FormData(form).get('workspace')).toBe('orbit');
    await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(screen.getByRole('combobox', { name: 'Workspace' })).toHaveTextContent('All workspaces');
    expect(new FormData(form).get('workspace')).toBe('all');
  });

  it('stays closed while disabled', async () => {
    render(<Select label="Workspace" options={options} defaultValue="all" disabled />);
    const trigger = screen.getByRole('combobox', { name: 'Workspace' });
    expect(trigger).toBeDisabled();
    await userEvent.click(trigger);
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('keeps its wrapper props and renders inside its theme scope, or in a portal container', async () => {
    const container = document.createElement('div');
    document.body.append(container);
    const { rerender } = render(<div data-testid="scope"><Select label="Workspace" options={options} className="extra"
      style={{ width: 320 }} dir="rtl" /></div>);
    const root = screen.getByRole('combobox', { name: 'Workspace' }).closest('.kraft-select')!;
    expect(root).toHaveClass('extra');
    expect(root).toHaveAttribute('dir', 'rtl');
    expect(root).toHaveStyle({ width: '320px' });
    await userEvent.click(screen.getByRole('combobox', { name: 'Workspace' }));
    expect(screen.getByTestId('scope')).toContainElement(screen.getByRole('listbox'));
    await userEvent.keyboard('{Escape}');
    rerender(<div data-testid="scope"><Select label="Workspace" options={options} portalContainer={container} /></div>);
    await userEvent.click(screen.getByRole('combobox', { name: 'Workspace' }));
    expect(container).toContainElement(screen.getByRole('listbox'));
    container.remove();
  });

  it('renders its labelled trigger on the server', () => {
    const html = renderToString(<form><Select label="Workspace" description="Where the session runs" name="workspace" options={options} placeholder="Pick one" /></form>);
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const trigger = doc.querySelector('[role="combobox"]')!;
    expect(doc.querySelector('label')?.htmlFor).toBe(trigger.id);
    expect(doc.getElementById(trigger.getAttribute('aria-describedby')!)?.textContent).toBe('Where the session runs');
    expect(trigger.textContent).toBe('Pick one');
  });
});
