import { Button } from "@ui-sdk/react/button";
import { toast } from "@ui-sdk/react/toast";

import { email, profiles } from "./content";
import { inlineLink, label } from "./section";

async function copyEmail() {
  try {
    await navigator.clipboard.writeText(email);
    toast.success("Email address copied", { id: "copy-email", description: email });
  } catch {
    toast.error("Couldn’t copy the address", {
      id: "copy-email",
      description: `Write to ${email}.`,
    });
  }
}

export function ContactList() {
  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-baseline gap-x-3">
        <a
          href={`mailto:${email}`}
          aria-label={`Email ${email}`}
          className={`${inlineLink} text-[clamp(1.25rem,5.8vw,1.625rem)] wrap-anywhere`}
        >
          {email}
        </a>
        <Button
          aria-label="Copy email address"
          onClick={copyEmail}
          className={`${label} p-2 transition-colors hover:text-accent data-pending:cursor-progress`}
        >
          Copy
        </Button>
      </div>
      <ul className="mt-2 flex gap-6 text-note">
        {profiles.map((profile) => (
          <li key={profile.name}>
            <a
              href={profile.href}
              target="_blank"
              rel="noopener"
              className={`${inlineLink} block py-1`}
            >
              {profile.name}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
