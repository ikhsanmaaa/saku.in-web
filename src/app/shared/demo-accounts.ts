import { ConfirmDialogRow } from '@/shared/ui/confirm-dialog/confirm-dialog.component';

/**
 * Satu-satunya sumber daftar akun demo (hasil `sql/local-seed.sql`).
 * Dipakai modal di login (username + password), transfer (pilih penerima), dan
 * register/profile (menghindari username kembar saat testing).
 */
export const DEMO_PASSWORD = 'Password123';

export const DEMO_USERNAMES = ['alice', 'budi', 'citra'] as const;

export const DEMO_FIRST_USERNAME = DEMO_USERNAMES[0];

/** Username saja — untuk input yang butuh identitas tujuan. */
export const DEMO_USERNAME_ROWS: readonly ConfirmDialogRow[] = [
  { label: 'USER · saldo 310.000', value: 'alice', mono: true },
  { label: 'USER · saldo 400.000', value: 'budi', mono: true },
  { label: 'ADMIN · saldo 50.000', value: 'citra', mono: true, highlight: true },
];

/** Username + password — khusus halaman login. */
export const DEMO_LOGIN_ROWS: readonly ConfirmDialogRow[] = DEMO_USERNAME_ROWS.map((row) => ({
  ...row,
  value: `${row.value} / ${DEMO_PASSWORD}`,
}));
