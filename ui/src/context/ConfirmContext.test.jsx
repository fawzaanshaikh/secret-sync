import { useState } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { test, expect } from 'vitest';
import { ConfirmProvider, useConfirm } from './ConfirmContext.jsx';

function Trigger({ requirePassword = false }) {
  const confirm = useConfirm();
  const [result, setResult] = useState(null);
  async function run() {
    const r = await confirm({
      title: 'Delete project',
      message: 'Are you sure?',
      confirmLabel: 'Delete',
      danger: true,
      requirePassword,
    });
    setResult(String(r));
  }
  return (
    <>
      <button type="button" onClick={run}>
        Trigger
      </button>
      <div data-testid="result">{result}</div>
    </>
  );
}

test('resolves true when a plain confirmation is accepted', async () => {
  render(
    <ConfirmProvider>
      <Trigger />
    </ConfirmProvider>
  );

  fireEvent.click(screen.getByText('Trigger'));
  expect(screen.getByRole('alertdialog')).toHaveTextContent('Are you sure?');

  fireEvent.click(screen.getByText('Delete'));
  expect(await screen.findByText('true')).toBeInTheDocument();
});

test('resolves false when cancelled', async () => {
  render(
    <ConfirmProvider>
      <Trigger />
    </ConfirmProvider>
  );

  fireEvent.click(screen.getByText('Trigger'));
  fireEvent.click(screen.getByText('Cancel'));
  expect(await screen.findByText('false')).toBeInTheDocument();
});

test('requirePassword disables confirm until a password is entered, and resolves with it', async () => {
  render(
    <ConfirmProvider>
      <Trigger requirePassword />
    </ConfirmProvider>
  );

  fireEvent.click(screen.getByText('Trigger'));
  const confirmButton = screen.getByText('Delete');
  expect(confirmButton).toBeDisabled();

  fireEvent.change(screen.getByLabelText('Confirm your password'), { target: { value: 'secret123' } });
  expect(confirmButton).not.toBeDisabled();

  fireEvent.click(confirmButton);
  expect(await screen.findByText('secret123')).toBeInTheDocument();
});
