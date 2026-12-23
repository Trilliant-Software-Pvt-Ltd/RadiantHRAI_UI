import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/shared/components/feedback/ToastProvider';
import { useToast } from '@/shared/components/feedback/ToastContext';

function Controls({ onAction }) {
  const { showToast, updateToast } = useToast();
  const savedId = useRef();
  return (
    <>
      <button onClick={() => showToast({ type: 'success', title: 'Saved' })}>Save</button>
      <button onClick={() => (savedId.current = showToast({ type: 'success', title: 'First' }))}>
        Start
      </button>
      <button onClick={() => updateToast(savedId.current, { title: 'Updated' })}>Update</button>
      <button
        onClick={() =>
          showToast({
            type: 'information',
            title: 'Removed',
            action: { label: 'Undo', onClick: onAction },
          })
        }
      >
        Remove
      </button>
      <button onClick={() => showToast({ type: 'error', title: 'Failed' })}>Fail</button>
      <button
        onClick={() => {
          const id = showToast({ type: 'loading', title: 'Working' });
          updateToast(id, { type: 'success', title: 'Done' });
        }}
      >
        Finish
      </button>
    </>
  );
}

describe('toast notifications', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('auto-dismisses success after five seconds, but not errors', () => {
    vi.useFakeTimers();
    render(
      <ToastProvider>
        <Controls />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByText('Save'));
    fireEvent.click(screen.getByText('Fail'));
    expect(screen.getByRole('alert')).toHaveTextContent('Failed');
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.queryByText('Saved')).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Failed');
  });

  it('pauses on focus, restarts the action timer, and invokes the action', () => {
    vi.useFakeTimers();
    const onAction = vi.fn();
    render(
      <ToastProvider>
        <Controls onAction={onAction} />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByText('Remove'));
    const toast = screen.getByRole('status');
    const undo = within(toast).getByRole('button', { name: 'Undo' });
    fireEvent.focus(undo);
    act(() => vi.advanceTimersByTime(9000));
    expect(toast).toBeInTheDocument();
    fireEvent.blur(undo);
    act(() => vi.advanceTimersByTime(7999));
    expect(toast).toBeInTheDocument();
    fireEvent.click(undo);
    expect(onAction).toHaveBeenCalledOnce();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('queues notifications rather than removing persistent errors', () => {
    render(
      <ToastProvider>
        <Controls />
      </ToastProvider>,
    );
    for (let index = 0; index < 3; index += 1) fireEvent.click(screen.getByText('Fail'));
    fireEvent.click(screen.getByText('Save'));
    expect(screen.queryByText('Saved')).not.toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'Dismiss Failed' })[0]);
    expect(screen.getByText('Saved')).toBeInTheDocument();
    expect(screen.getAllByRole('alert')).toHaveLength(2);
  });

  it('updates a loading notification after completion', () => {
    render(
      <ToastProvider>
        <Controls />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByText('Finish'));
    expect(screen.getByRole('status')).toHaveTextContent('Done');
    expect(screen.queryByText('Working')).not.toBeInTheDocument();
  });

  it('restarts the timer when an existing success notification is updated', () => {
    vi.useFakeTimers();
    render(
      <ToastProvider>
        <Controls />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByText('Start'));
    act(() => vi.advanceTimersByTime(4000));
    fireEvent.click(screen.getByText('Update'));
    act(() => vi.advanceTimersByTime(4999));
    expect(screen.getByText('Updated')).toBeVisible();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByText('Updated')).not.toBeInTheDocument();
  });

  it('stays paused while either hover or focus remains', () => {
    vi.useFakeTimers();
    render(
      <ToastProvider>
        <Controls />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByText('Save'));
    const toast = screen.getByRole('status');
    const close = within(toast).getByRole('button', { name: 'Dismiss Saved' });
    fireEvent.mouseEnter(toast);
    fireEvent.focus(close);
    fireEvent.mouseLeave(toast);
    act(() => vi.advanceTimersByTime(6000));
    expect(toast).toBeVisible();
    fireEvent.blur(close);
    act(() => vi.advanceTimersByTime(5000));
    expect(toast).not.toBeInTheDocument();
  });
});
