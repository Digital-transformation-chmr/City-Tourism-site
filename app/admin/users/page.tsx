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

  // Скидання пароля
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [sending, setSending] = useState(false);
  const [resetUrl, setResetUrl] = useState("");
  const [resetCopied, setResetCopied] = useState(false);

  // Повідомлення
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Створення запрошення
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteUrl, setInviteUrl] = useState("");
  const [inviteExpiresAt, setInviteExpiresAt] = useState("");
  const [creatingInvite, setCreatingInvite] = useState(false);
  const [copied, setCopied] = useState(false);

  // Завантаження користувачів
  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/users", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Не вдалося завантажити користувачів"
        );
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

  // Створення запрошення адміністратора
  async function createInvite() {
    const email = inviteEmail.trim().toLowerCase();

    if (!email) {
      setError("Введіть email нового користувача");
      return;
    }

    setCreatingInvite(true);
    setError("");
    setMessage("");
    setInviteUrl("");
    setCopied(false);

    try {
      const response = await fetch("/api/admin/invite", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Не вдалося створити запрошення"
        );
      }

      if (!data.inviteUrl) {
        throw new Error("Сервер не повернув посилання запрошення");
      }

      const generatedUrl = new URL(
        data.inviteUrl,
        window.location.origin
      );

      // Підтримуємо як токен у параметрі ?token=..., так і в шляху.
      const tokenFromQuery = generatedUrl.searchParams.get("token");
      const tokenFromPath = generatedUrl.pathname
        .split("/")
        .filter(Boolean)
        .pop();

      const token = tokenFromQuery || tokenFromPath;

      if (
        !token ||
        token === "accept-invite" ||
        token === "invite"
      ) {
        throw new Error("Не вдалося отримати токен запрошення");
      }

      const registrationUrl = new URL(
        `/invite/${encodeURIComponent(token)}`,
        window.location.origin
      );

      setInviteUrl(registrationUrl.toString());
      setInviteExpiresAt(
        data.expiresAt ? new Date(data.expiresAt).toISOString() : ""
      );

      setMessage(`Запрошення для ${email} створено.`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Помилка створення запрошення"
      );
    } finally {
      setCreatingInvite(false);
    }
  }

  // Копіювання посилання запрошення
  async function copyInviteUrl() {
    if (!inviteUrl) return;

    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setError("");
    } catch {
      setError(
        "Не вдалося скопіювати посилання. Виділіть його та скопіюйте вручну."
      );
    }
  }

  // Закриття модального вікна запрошення
  function closeInviteModal() {
    if (creatingInvite) return;

    setShowInviteModal(false);
    setInviteEmail("");
    setInviteUrl("");
    setInviteExpiresAt("");
    setCopied(false);
  }

  // Відкриття вікна скидання пароля
  function openResetModal(user: User) {
    setSelectedUser(user);
    setResetUrl("");
    setResetCopied(false);
    setError("");
    setMessage("");
  }

  // Закриття вікна скидання пароля
  function closeResetModal() {
    if (sending) return;

    setSelectedUser(null);
    setResetUrl("");
    setResetCopied(false);
  }

  // Створення посилання для скидання пароля
  async function sendResetLink() {
    if (!selectedUser) return;

    setSending(true);
    setError("");
    setMessage("");
    setResetUrl("");
    setResetCopied(false);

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
            returnUrl: true,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Не вдалося створити посилання"
        );
      }

      if (!data.resetUrl) {
        throw new Error(
          "API не повернув посилання для скидання пароля"
        );
      }

      setResetUrl(data.resetUrl);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Помилка створення посилання"
      );
    } finally {
      setSending(false);
    }
  }

  // Копіювання посилання скидання пароля
  async function copyResetUrl() {
    if (!resetUrl) return;

    try {
      await navigator.clipboard.writeText(resetUrl);
      setResetCopied(true);
      setError("");
    } catch {
      setError(
        "Не вдалося скопіювати посилання. Виділіть його та скопіюйте вручну."
      );
    }
  }

  return (
    <main className="min-h-screen bg-[var(--paper-l)] text-[var(--ink)]">
      <div className="mx-auto max-w-[1440px] px-5 py-7 sm:px-8 lg:px-10">
        {/* Заголовок */}
        <header className="mb-7 border-b border-black/10 pb-6">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.15em] text-[var(--accent)]">
            Адміністративна панель
          </p>

          <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl lg:text-4xl">
            Користувачі
          </h1>

          <p className="mt-2 text-sm text-black/60 sm:text-base">
            Список облікових записів та керування доступом.
          </p>
        </header>

        {/* Повідомлення про успіх */}
        {message && (
          <div className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-green-500/30 bg-green-500/10 px-4 py-3 text-sm text-green-800">
            <p>{message}</p>

            <button
              type="button"
              onClick={() => setMessage("")}
              className="shrink-0 cursor-pointer rounded-lg px-1.5 text-lg leading-none text-green-800/75 transition hover:bg-green-500/10 hover:text-green-950"
              aria-label="Закрити повідомлення"
            >
              ×
            </button>
          </div>
        )}

        {/* Повідомлення про помилку */}
        {error && (
          <div
            role="alert"
            className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-800"
          >
            <p>{error}</p>

            <button
              type="button"
              onClick={() => setError("")}
              className="shrink-0 cursor-pointer rounded-lg px-1.5 text-lg leading-none text-red-800/75 transition hover:bg-red-500/10 hover:text-red-950"
              aria-label="Закрити повідомлення про помилку"
            >
              ×
            </button>
          </div>
        )}

        {/* Список користувачів */}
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

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setMessage("");
                  setInviteEmail("");
                  setInviteUrl("");
                  setInviteExpiresAt("");
                  setCopied(false);
                  setShowInviteModal(true);
                }}
                className="cursor-pointer rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition hover:brightness-110"
              >
                + Додати користувача
              </button>

              <button
                type="button"
                onClick={() => void loadUsers()}
                disabled={loading}
                className="cursor-pointer rounded-xl border border-black/12 bg-white px-4 py-2.5 text-sm font-medium text-[var(--ink)] transition-colors hover:border-black/25 hover:bg-black/[0.02] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? "Оновлення..." : "Оновити"}
              </button>
            </div>
          </div>

          {loading ? (
            <p className="p-8 text-center text-sm text-black/55">
              Завантаження користувачів...
            </p>
          ) : users.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-semibold text-[var(--ink)]">
                Користувачів поки немає
              </p>

              <p className="mt-1.5 text-sm text-black/55">
                Натисніть «Додати користувача», щоб створити запрошення.
              </p>
            </div>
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
                        ? `Останній вхід: ${new Date(user.firstLoginAt).toLocaleString("uk-UA", {
                            day: "2-digit",
                            month: "2-digit",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}`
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
                      onClick={() => openResetModal(user)}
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

      {/* Модальне вікно створення запрошення */}
      {showInviteModal && (
        <div
          className="fixed inset-0 z-[10000] flex items-center justify-center overflow-y-auto bg-black/45 p-4 backdrop-blur-[2px]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeInviteModal();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="invite-dialog-title"
            className="my-auto w-full max-w-lg rounded-2xl border border-black/12 bg-white p-6 text-[var(--ink)] shadow-xl sm:p-7"
          >
            <div className="flex items-start justify-between gap-4 border-b border-black/10 pb-4">
              <div>
                <h2
                  id="invite-dialog-title"
                  className="text-xl font-bold tracking-tight"
                >
                  Додати користувача
                </h2>

                <p className="mt-1.5 text-sm leading-6 text-black/60">
                  Введіть email нового адміністратора. Посилання діятиме
                  протягом 4 днів.
                </p>
              </div>

              <button
                type="button"
                onClick={closeInviteModal}
                disabled={creatingInvite}
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-black/10 bg-[var(--paper-l)] text-lg leading-none text-black/60 transition hover:bg-black/[0.04] hover:text-[var(--ink)] disabled:opacity-50"
                aria-label="Закрити"
              >
                ×
              </button>
            </div>

            <div className="mt-5">
              <label
                htmlFor="invite-email"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em] text-black/55"
              >
                Email користувача
              </label>

              <input
                id="invite-email"
                type="email"
                autoComplete="email"
                required
                value={inviteEmail}
                onChange={(event) => setInviteEmail(event.target.value)}
                disabled={creatingInvite || Boolean(inviteUrl)}
                placeholder="name@example.com"
                className="w-full rounded-xl border border-black/12 bg-[var(--paper-l)]/70 px-4 py-2.5 text-sm text-[var(--ink)] outline-none transition-colors placeholder:text-black/40 focus:border-[var(--accent)] focus:bg-white disabled:bg-black/[0.04]"
              />
            </div>

            {!inviteUrl ? (
              <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeInviteModal}
                  disabled={creatingInvite}
                  className="cursor-pointer rounded-xl border border-black/12 bg-[var(--paper-l)] px-4 py-2.5 text-sm font-medium text-black/75 transition hover:bg-black/[0.04] disabled:opacity-50"
                >
                  Скасувати
                </button>

                <button
                  type="button"
                  onClick={() => void createInvite()}
                  disabled={creatingInvite || !inviteEmail.trim()}
                  className="cursor-pointer rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {creatingInvite
                    ? "Створення..."
                    : "Створити запрошення"}
                </button>
              </div>
            ) : (
              <div className="mt-5">
                <div className="rounded-xl border border-green-500/30 bg-green-500/[0.07] p-4">
                  <p className="text-sm font-semibold text-green-800">
                    Запрошення створено
                  </p>

                  <p className="mt-1 text-sm leading-5 text-black/65">
                    Скопіюйте посилання та надішліть його користувачу.
                    Обліковий запис буде створено після реєстрації.
                  </p>
                </div>

                <label
                  htmlFor="invite-url"
                  className="mb-1.5 mt-4 block text-xs font-semibold uppercase tracking-[0.1em] text-black/55"
                >
                  Посилання для реєстрації
                </label>

                <textarea
                  id="invite-url"
                  readOnly
                  rows={4}
                  value={inviteUrl}
                  onFocus={(event) => event.currentTarget.select()}
                  className="w-full resize-y break-all rounded-xl border border-black/12 bg-[var(--paper-l)]/70 p-3 text-sm leading-6 text-[var(--ink)] outline-none"
                />

                {inviteExpiresAt && (
                  <p className="mt-2 text-xs tabular-nums text-black/50">
                    Дійсне до:{" "}
                    {new Date(inviteExpiresAt).toLocaleString("uk-UA")}
                  </p>
                )}

                <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={closeInviteModal}
                    className="cursor-pointer rounded-xl border border-black/12 bg-[var(--paper-l)] px-4 py-2.5 text-sm font-medium text-black/75 transition hover:bg-black/[0.04]"
                  >
                    Готово
                  </button>

                  <button
                    type="button"
                    onClick={() => void copyInviteUrl()}
                    className="cursor-pointer rounded-xl bg-[var(--ink)] px-5 py-2.5 text-sm font-medium text-white transition hover:opacity-90"
                  >
                    {copied
                      ? "Скопійовано ✓"
                      : "Скопіювати посилання"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Модальне вікно скидання пароля */}
      {selectedUser && (
        <div
          className="fixed inset-0 z-[10000] flex items-center justify-center overflow-y-auto bg-black/45 p-4 backdrop-blur-[2px]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !sending) {
              closeResetModal();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-dialog-title"
            className="my-auto w-full max-w-lg rounded-2xl border border-black/12 bg-white p-6 text-[var(--ink)] shadow-xl sm:p-7"
          >
            <div className="flex items-start justify-between gap-4 border-b border-black/10 pb-4">
              <div>
                <h2
                  id="reset-dialog-title"
                  className="text-xl font-bold tracking-tight"
                >
                  {resetUrl
                    ? "Посилання для скидання пароля"
                    : "Скинути пароль?"}
                </h2>

                <p className="mt-2 text-sm leading-6 text-black/65">
                  Користувач:{" "}
                  <strong className="break-all text-[var(--ink)]">
                    {selectedUser.email}
                  </strong>
                </p>
              </div>

              <button
                type="button"
                disabled={sending}
                onClick={closeResetModal}
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-black/10 bg-[var(--paper-l)] text-lg leading-none text-black/60 transition hover:bg-black/[0.04] hover:text-[var(--ink)] disabled:opacity-50"
                aria-label="Закрити"
              >
                ×
              </button>
            </div>

            {!resetUrl ? (
              <>
                <p className="mt-4 text-sm leading-6 text-black/60">
                  Створити одноразове посилання для встановлення нового
                  пароля. Після створення його можна буде скопіювати та
                  передати користувачу вручну.
                </p>

                <div className="mt-6 flex justify-end gap-2.5">
                  <button
                    type="button"
                    disabled={sending}
                    onClick={closeResetModal}
                    className="cursor-pointer rounded-xl border border-black/12 bg-[var(--paper-l)] px-4 py-2.5 text-sm font-medium text-black/75 transition hover:bg-black/[0.04] disabled:opacity-50"
                  >
                    Скасувати
                  </button>

                  <button
                    type="button"
                    disabled={sending}
                    onClick={() => void sendResetLink()}
                    className="cursor-pointer rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition hover:brightness-110 disabled:opacity-50"
                  >
                    {sending ? "Створення..." : "Створити посилання"}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="mt-5 rounded-xl border border-green-500/30 bg-green-500/[0.07] p-4">
                  <p className="text-sm font-semibold text-green-800">
                    Посилання отримано
                  </p>

                  <p className="mt-1 text-sm leading-5 text-black/65">
                    Скопіюй посилання та передай його користувачу.
                  </p>
                </div>

                <label
                  htmlFor="reset-url"
                  className="mb-1.5 mt-4 block text-xs font-semibold uppercase tracking-[0.1em] text-black/55"
                >
                  Посилання для скидання пароля
                </label>

                <textarea
                  id="reset-url"
                  readOnly
                  rows={4}
                  value={resetUrl}
                  onFocus={(event) => event.currentTarget.select()}
                  className="w-full resize-y break-all rounded-xl border border-black/12 bg-[var(--paper-l)]/70 p-3 text-sm leading-6 text-[var(--ink)] outline-none"
                />

                <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={closeResetModal}
                    className="cursor-pointer rounded-xl border border-black/12 bg-[var(--paper-l)] px-4 py-2.5 text-sm font-medium text-black/75 transition hover:bg-black/[0.04]"
                  >
                    Готово
                  </button>

                  <button
                    type="button"
                    onClick={() => void copyResetUrl()}
                    className="cursor-pointer rounded-xl bg-[var(--ink)] px-5 py-2.5 text-sm font-medium text-white transition hover:opacity-90"
                  >
                    {resetCopied
                      ? "Скопійовано ✓"
                      : "Скопіювати посилання"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </main>
  );
}