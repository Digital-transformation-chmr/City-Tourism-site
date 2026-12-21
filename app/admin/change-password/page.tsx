"use client";

import { useCallback, useEffect, useState } from "react";

type User = {
  name: string;
  email: string;
  active: boolean;
  firstLoginAt: string | null;
};

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/users", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Не вдалося завантажити користувачів");
      }

      setUsers(data.users ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Помилка завантаження"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  async function sendResetLink() {
    if (!selectedUser) return;

    setSending(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        "/api/admin/users/reset-password",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: selectedUser.email,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Не вдалося надіслати лист");
      }

      setMessage(
        `Посилання для скидання пароля надіслано на ${selectedUser.email}.`
      );
      setSelectedUser(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Помилка надсилання листа"
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="min-h-screen bg-[var(--paper-l)] text-[var(--ink)]">
      <div className="mx-auto max-w-[1440px] px-5 py-7 sm:px-8 lg:px-10">
        <header className="mb-7 border-b border-black/10 pb-6">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.15em] text-[var(--accent)]">
            Адміністративна панель
          </p>

          <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl lg:text-4xl">
            Користувачі
          </h1>

          <p className="mt-2 text-sm text-black/60 sm:text-base">
            Список облікових записів та керування відновленням паролів.
          </p>
        </header>

        {message && (
          <div className="mb-5 rounded-xl border border-green-500/30 bg-green-500/10 px-4 py-3 text-sm text-green-800">
            {message}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-800"
          >
            {error}
          </div>
        )}

        <section className="overflow-hidden rounded-2xl border border-black/10 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="flex flex-col gap-4 border-b border-black/10 bg-[var(--paper-l)]/50 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-bold text-[var(--ink)] sm:text-lg">
                Усі користувачі
              </h2>
              <p className="mt-0.5 text-xs tabular-nums text-black/55 sm:text-sm">
                Кількість: {users.length}
              </p>
            </div>

            <button
              type="button"
              onClick={() => void loadUsers()}
              disabled={loading}
              className="cursor-pointer rounded-xl border border-black/12 bg-white px-4 py-2.5 text-sm font-medium text-[var(--ink)] transition-colors hover:border-black/25 hover:bg-black/[0.02] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Оновити
            </button>
          </div>

          {loading ? (
            <p className="p-8 text-center text-sm text-black/55">
              Завантаження користувачів...
            </p>
          ) : users.length === 0 ? (
            <p className="p-8 text-center text-sm text-black/55">
              Користувачів поки немає.
            </p>
          ) : (
            <div className="divide-y divide-black/10">
              {users.map((user) => (
                <div
                  key={user.email}
                  className="flex flex-col gap-4 p-5 transition-colors hover:bg-[var(--paper-l)]/55 md:flex-row md:items-center md:justify-between"
                >
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-[var(--ink)] sm:text-base">
                      {user.name}
                    </h3>
                    <p className="mt-0.5 break-all text-sm text-black/60">
                      {user.email}
                    </p>

                    <p className="mt-1.5 text-xs tabular-nums text-black/50 sm:text-sm">
                      {user.firstLoginAt
                        ? `Остання інформація про перший вхід: ${new Date(
                            user.firstLoginAt
                          ).toLocaleDateString("uk-UA")}`
                        : "Ще не входив у систему"}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium ${
                        user.active
                          ? "border-green-500/30 bg-green-500/10 text-green-800"
                          : "border-black/10 bg-black/[0.04] text-black/60"
                      }`}
                    >
                      {user.active ? "Активний" : "Неактивний"}
                    </span>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedUser(user);
                        setError("");
                      }}
                      className="cursor-pointer rounded-xl border border-black/12 bg-white px-4 py-2 text-sm font-medium text-[var(--ink)] transition-colors hover:border-black/25 hover:bg-[var(--paper-l)]"
                    >
                      Скинути пароль
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {selectedUser && (
        <div
          className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !sending) {
              setSelectedUser(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-dialog-title"
            className="w-full max-w-md rounded-2xl border border-black/12 bg-white p-6 text-[var(--ink)] shadow-xl"
          >
            <h2
              id="reset-dialog-title"
              className="text-xl font-bold tracking-tight"
            >
              Скинути пароль?
            </h2>

            <p className="mt-3 text-sm leading-6 text-black/65">
              Надіслати на адресу{" "}
              <strong className="break-all text-[var(--ink)]">
                {selectedUser.email}
              </strong>{" "}
              лист із одноразовим посиланням для встановлення нового пароля?
            </p>

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                disabled={sending}
                onClick={() => setSelectedUser(null)}
                className="cursor-pointer rounded-xl border border-black/12 bg-[var(--paper-l)] px-4 py-2 text-sm font-medium text-black/75 transition hover:bg-black/[0.04] disabled:opacity-50"
              >
                Скасувати
              </button>

              <button
                type="button"
                disabled={sending}
                onClick={() => void sendResetLink()}
                className="cursor-pointer rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition hover:brightness-110 disabled:opacity-50"
              >
                {sending ? "Надсилання..." : "Підтвердити"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}