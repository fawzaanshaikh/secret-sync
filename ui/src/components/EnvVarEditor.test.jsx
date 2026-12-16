import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi, test, expect, beforeEach } from 'vitest';
import { EnvVarEditor } from './EnvVarEditor.jsx';
import { ToastProvider } from '../context/ToastContext.jsx';
import { api } from '../api/client.js';

vi.mock('../api/client.js', () => ({
  api: {
    listEnvVars: vi.fn(),
    submitEnvChanges: vi.fn(),
  },
  setErrorHandler: vi.fn(),
}));

const unprotectedBranch = { id: 1, name: 'feature/x', is_protected: 0, required_approvals: 1 };
const protectedBranch = { id: 2, name: 'main', is_protected: 1, required_approvals: 1 };

function renderEditor(props) {
  return render(
    <ToastProvider>
      <EnvVarEditor {...props} />
    </ToastProvider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

test('values are masked by default and reveal on click', async () => {
  api.listEnvVars.mockResolvedValue([{ key: 'API_KEY', value: 'secret123' }]);
  renderEditor({ projectId: '1', branch: unprotectedBranch, canWrite: true });

  await waitFor(() => expect(screen.getByDisplayValue('secret123')).toHaveAttribute('type', 'password'));

  fireEvent.click(screen.getByText('Reveal'));
  expect(screen.getByDisplayValue('secret123')).toHaveAttribute('type', 'text');
});

test('save button stays disabled until a change is made', async () => {
  api.listEnvVars.mockResolvedValue([{ key: 'API_KEY', value: 'secret123' }]);
  renderEditor({ projectId: '1', branch: unprotectedBranch, canWrite: true });

  await waitFor(() => screen.getByText('Save changes'));
  expect(screen.getByText('Save changes')).toBeDisabled();

  fireEvent.change(screen.getByDisplayValue('secret123'), { target: { value: 'newvalue' } });
  expect(screen.getByText('Save changes')).not.toBeDisabled();
});

test('unprotected branch applies changes directly', async () => {
  api.listEnvVars.mockResolvedValue([{ key: 'API_KEY', value: 'old' }]);
  api.submitEnvChanges.mockResolvedValue([{ key: 'API_KEY', value: 'new' }]);
  renderEditor({ projectId: '1', branch: unprotectedBranch, canWrite: true });

  await waitFor(() => screen.getByDisplayValue('old'));
  fireEvent.change(screen.getByDisplayValue('old'), { target: { value: 'new' } });
  fireEvent.click(screen.getByText('Save changes'));

  await waitFor(() => expect(api.submitEnvChanges).toHaveBeenCalledWith('1', 1, [
    { key: 'API_KEY', action: 'update', newValue: 'new' },
  ]));
  await waitFor(() => screen.getByText('Changes applied.'));
});

test('protected branch shows proposal confirmation instead of applying directly', async () => {
  api.listEnvVars.mockResolvedValue([]);
  api.submitEnvChanges.mockResolvedValue({ proposal: { id: 7 } });
  renderEditor({ projectId: '1', branch: protectedBranch, canWrite: true });

  await waitFor(() => screen.getByPlaceholderText('KEY'));
  fireEvent.change(screen.getByPlaceholderText('KEY'), { target: { value: 'NEW_KEY' } });
  fireEvent.change(screen.getByPlaceholderText('value'), { target: { value: 'val' } });
  fireEvent.click(screen.getByText('Add'));
  fireEvent.click(screen.getByText('Submit for review'));

  await waitFor(() => screen.getByText(/Proposal #7 submitted, awaiting review\./));
});

test('importing a .env file stages new and updated vars as pending edits', async () => {
  api.listEnvVars.mockResolvedValue([{ key: 'EXISTING', value: 'old' }]);
  renderEditor({ projectId: '1', branch: unprotectedBranch, canWrite: true });

  await waitFor(() => screen.getByDisplayValue('old'));

  const file = new File(
    ['# comment\nEXISTING=updated\nNEW_VAR="hello world"\n\nMALFORMED_LINE_NO_EQUALS'],
    'vars.env',
    { type: 'text/plain' }
  );
  fireEvent.change(screen.getByTestId('import-file-input'), { target: { files: [file] } });

  await waitFor(() => screen.getByDisplayValue('updated'));
  expect(screen.getByDisplayValue('hello world')).toBeInTheDocument();
  await waitFor(() => screen.getByText(/Imported 2 vars from vars\.env/));
  expect(screen.getByText('Save changes')).not.toBeDisabled();
});

test('importing a .csv file requires key and value header columns', async () => {
  api.listEnvVars.mockResolvedValue([]);
  renderEditor({ projectId: '1', branch: unprotectedBranch, canWrite: true });

  await waitFor(() => screen.getByPlaceholderText('KEY'));

  const file = new File(['key,value\nDB_HOST,localhost\nDB_PORT,5432'], 'vars.csv', { type: 'text/csv' });
  fireEvent.change(screen.getByTestId('import-file-input'), { target: { files: [file] } });

  await waitFor(() => screen.getByDisplayValue('localhost'));
  expect(screen.getByDisplayValue('5432')).toBeInTheDocument();
  await waitFor(() => screen.getByText(/Imported 2 vars from vars\.csv/));
});

test('a CSV missing key/value headers shows an error toast and imports nothing', async () => {
  api.listEnvVars.mockResolvedValue([]);
  renderEditor({ projectId: '1', branch: unprotectedBranch, canWrite: true });

  await waitFor(() => screen.getByPlaceholderText('KEY'));

  const file = new File(['name,env\nfoo,bar'], 'bad.csv', { type: 'text/csv' });
  fireEvent.change(screen.getByTestId('import-file-input'), { target: { files: [file] } });

  await waitFor(() => screen.getByText(/must have a header row with "key" and "value" columns/));
  expect(screen.getByText('Save changes')).toBeDisabled();
});
