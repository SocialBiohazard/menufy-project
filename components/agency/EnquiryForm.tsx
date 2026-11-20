"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import type { AgencyCopy } from "@/lib/agency-copy";
import { CircleCheck } from "lucide-react";
import { submitMenuEnquiry } from "@/lib/actions/enquiry";
import { HoverBorderGradient } from "@/components/ui/hover-border-gradient";

export function EnquiryForm({ copy, privacyHref }: { copy: AgencyCopy; privacyHref: string }) {
  const [state, action, pending] = useActionState(submitMenuEnquiry, { status: "idle" });
  const [fields, setFields] = useState({ name: "", business: "", email: "", message: "" });
  const [consent, setConsent] = useState(false);

  if (state.status === "success") {
    return (
      <div className="agency-form agency-form-success" role="status">
        <CircleCheck aria-hidden="true" />
        <h3>{copy.accepted}</h3>
        <p>{copy.acceptedText}</p>
      </div>
    );
  }

  return (
    <form className="agency-form" action={action} aria-busy={pending}>
      <div className="agency-form-pair">
        <label>{copy.name}
          <input name="name" autoComplete="name" value={fields.name}
            onChange={(event) => setFields({ ...fields, name: event.target.value })} required minLength={2} maxLength={100} />
        </label>
        <label>{copy.business}
          <input name="business" autoComplete="organization" value={fields.business}
            onChange={(event) => setFields({ ...fields, business: event.target.value })} required minLength={2} maxLength={160} />
        </label>
      </div>
      <label>{copy.email}
        <input name="email" type="email" dir="ltr" autoComplete="email" value={fields.email}
          onChange={(event) => setFields({ ...fields, email: event.target.value })} required maxLength={254} />
      </label>
      <label>{copy.message} <span>({copy.optional})</span>
        <textarea name="message" rows={3} value={fields.message}
          onChange={(event) => setFields({ ...fields, message: event.target.value })} maxLength={1200} />
      </label>
      <input name="website" tabIndex={-1} autoComplete="off" hidden />
      <div className="agency-consent">
        <input id="enquiry-consent" name="consent" type="checkbox" checked={consent}
          onChange={(event) => setConsent(event.target.checked)} required />
        <label htmlFor="enquiry-consent">{copy.consent}
          <Link href={privacyHref} target="_blank" rel="noreferrer">{copy.privacy}</Link>
        </label>
      </div>
      {state.status === "error" && <p className="agency-form-error" role="alert">{copy[state.errorCode ?? "unavailable"]}</p>}
      <HoverBorderGradient type="submit" disabled={pending}>
        {pending ? copy.sending : copy.send}
      </HoverBorderGradient>
    </form>
  );
}
