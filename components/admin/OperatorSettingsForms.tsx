"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import {
  changeOperatorPassword, manageOperator, redeemOperatorPasswordLink,
  revokeOtherOperatorSessions, type OperatorSettingsResult,
} from "@/lib/actions/operator-settings";
import { usePanelI18n } from "@/components/shared/PanelI18nProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function PasswordField({ name, label, current = false }: { name: string; label: string; current?: boolean }) {
  const { t } = usePanelI18n();
  return (
    <label className="grid gap-2 text-sm font-medium">
      {t(label)}
      <Input name={name} type="password" autoComplete={current ? "current-password" : "new-password"}
        required minLength={current ? 1 : 10} maxLength={128} />
    </label>
  );
}

function NewPasswordFields() {
  return (
    <>
      <PasswordField name="newPassword" label="New password" />
      <PasswordField name="confirmPassword" label="Confirm new password" />
    </>
  );
}

function Status({ state }: { state: OperatorSettingsResult }) {
  const { t } = usePanelI18n();
  const [copiedLink, setCopiedLink] = useState<string>();
  return (
    <>
      {state.error && <p className="break-words text-sm text-destructive" role="alert">{t(state.error)}</p>}
      {state.message && <p className="break-words text-sm font-medium text-primary" role="status">{t(state.message)}</p>}
      {state.link && (
        <div className="space-y-2 rounded-md border bg-muted/50 p-3">
          <p className="text-sm">{t("Share this single-use link privately. It expires in 30 minutes.")}</p>
          <div className="flex flex-wrap items-center gap-3">
            <Link className="text-sm underline" href={state.link} target="_blank" rel="noreferrer">{t("Open link")}</Link>
            <Button type="button" size="sm" variant="outline" onClick={async () => {
              if (!state.link) return;
              const url = new URL(state.link, window.location.origin).href;
              try {
                await navigator.clipboard.writeText(url);
                setCopiedLink(state.link);
              } catch {
                // The ordinary link is available when clipboard permissions are disabled.
              }
            }}>{t(copiedLink === state.link ? "Copied" : "Copy link")}</Button>
          </div>
        </div>
      )}
    </>
  );
}

export function OperatorPasswordForm() {
  const { t } = usePanelI18n();
  const [state, action, pending] = useActionState(changeOperatorPassword, {});
  return (
    <form action={action} className="grid max-w-xl gap-4">
      <PasswordField name="currentPassword" label="Current password" current />
      <NewPasswordFields />
      <Status state={state} />
      <Button type="submit" className="justify-self-start" disabled={pending}>{t("Change password")}</Button>
    </form>
  );
}

export function OperatorSessionsForm({ otherSessions }: { otherSessions: number }) {
  const { t } = usePanelI18n();
  const [state, action, pending] = useActionState(revokeOtherOperatorSessions, {});
  return (
    <form action={action} className="space-y-3">
      <p className="text-sm text-muted-foreground">{t("Other active sessions")} <strong>{otherSessions}</strong></p>
      <Status state={state} />
      <Button type="submit" variant="outline" disabled={pending || otherSessions === 0}>{t("Sign out other sessions")}</Button>
    </form>
  );
}

export function StaffAccessForm({ email, active, pendingSetup = false }: { email?: string; active?: boolean; pendingSetup?: boolean }) {
  const { t } = usePanelI18n();
  const [state, action, pending] = useActionState(manageOperator, {});
  return (
    <form action={action} className="grid max-w-xl gap-3">
      {email ? <input type="hidden" name="email" value={email} /> : (
        <label className="grid gap-2 text-sm font-medium">
          {t("Staff email")}
          <Input type="email" autoComplete="off" name="email" required maxLength={254} />
        </label>
      )}
      <PasswordField name="currentPassword" label="Your current password" current />
      <Status state={state} />
      <div className="flex flex-wrap gap-2">
        {!email ? (
          <Button type="submit" name="operation" value="invite" disabled={pending}>{t("Create setup link")}</Button>
        ) : active ? (
          <>
            <Button type="submit" name="operation" value="reset" variant="outline" disabled={pending}>
              {t(pendingSetup ? "Reissue setup link" : "Create recovery link")}
            </Button>
            <Button type="submit" name="operation" value="suspend" variant="destructive" disabled={pending}>{t("Suspend access")}</Button>
          </>
        ) : (
          <Button type="submit" name="operation" value="restore" variant="outline" disabled={pending}>{t("Restore access")}</Button>
        )}
      </div>
    </form>
  );
}

export function OperatorResetForm({ token }: { token: string }) {
  const { t } = usePanelI18n();
  const [state, action, pending] = useActionState(redeemOperatorPasswordLink, {});
  return (
    <form action={action} className="grid gap-4">
      <Status state={state} />
      {state.message ? (
        <Button nativeButton={false} render={<Link href="/login" />}>{t("Sign in")}</Button>
      ) : (
        <>
          <input type="hidden" name="token" value={token} />
          <NewPasswordFields />
          <Button type="submit" disabled={pending}>{t("Save password")}</Button>
        </>
      )}
    </form>
  );
}
