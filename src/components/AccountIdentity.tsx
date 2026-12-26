import type { Account } from "@/app/mis-planes/store";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";

export function AccountAvatar({
  account,
  className,
}: {
  account: Account;
  className: string;
}) {
  return (
    <Avatar
      key={account.avatarUrl ?? account.scope}
      aria-hidden
      className={className}
    >
      {account.avatarUrl && (
        <AvatarImage
          src={account.avatarUrl}
          alt=""
          referrerPolicy="no-referrer"
          className="object-cover"
        />
      )}
      <AvatarFallback className="bg-[var(--sea)] font-bold text-background">
        {account.email[0].toUpperCase()}
      </AvatarFallback>
    </Avatar>
  );
}

export function AccountIdentity({
  account,
  compact = false,
}: {
  account: Account;
  compact?: boolean;
}) {
  const name =
    account.displayName === account.email ? null : account.displayName;
  return (
    <div
      className={
        compact ? "flex items-center gap-3" : "flex items-center gap-4"
      }
    >
      <AccountAvatar
        account={account}
        className={
          compact
            ? "h-10 w-10 text-base"
            : "h-16 w-16 text-2xl ring-2 ring-accent ring-offset-2 ring-offset-background sm:h-20 sm:w-20"
        }
      />
      <div className="min-w-0 [overflow-wrap:anywhere]">
        {name && (
          <p
            dir="auto"
            className={
              compact
                ? "font-bold"
                : "text-xl font-bold leading-tight sm:text-2xl"
            }
          >
            {name}
          </p>
        )}
        <p
          className={
            name ? "mt-0.5 font-medium text-muted-foreground" : "font-semibold"
          }
        >
          <span
            className={compact && name ? "text-xs" : "text-sm sm:text-base"}
          >
            {account.email}
          </span>
        </p>
      </div>
    </div>
  );
}
