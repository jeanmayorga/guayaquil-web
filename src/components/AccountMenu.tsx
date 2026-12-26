"use client";

import {
  CalendarCheck,
  ChevronDown,
  Heart,
  LogIn,
  LogOut,
  Settings,
} from "lucide-react";
import { useLogout } from "@/app/cuenta/logout";
import { usePlansState } from "@/app/mis-planes/store";
import { IntentLink as Link } from "./IntentLink";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";

const control =
  "sea inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-current text-sm font-bold hover:bg-accent sm:gap-2";
const action = "min-h-11 cursor-pointer gap-3 rounded-xl px-3 font-semibold";

export function AccountMenu() {
  const { account, ready, busy, error } = usePlansState();
  const { leave, leaving, error: logoutError } = useLogout();
  if (!account) {
    if (!ready && !error)
      return (
        <span
          aria-label="Consultando sesión"
          role="status"
          className="h-11 w-28 shrink-0 rounded-full bg-secondary sm:w-36"
        />
      );
    return (
      <Link href="/login" className={control + " px-3 sm:px-4"}>
        <LogIn
          size={17}
          aria-hidden
          className="hidden sm:block lg:max-xl:hidden"
        />
        Iniciar sesión
      </Link>
    );
  }
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        className={control + " pl-1.5 pr-2 sm:pr-3 data-[state=open]:bg-accent"}
      >
        <Avatar
          key={account.avatarUrl ?? account.scope}
          aria-hidden
          className="h-7 w-7"
        >
          {account.avatarUrl && (
            <AvatarImage
              src={account.avatarUrl}
              alt=""
              referrerPolicy="no-referrer"
              className="object-cover"
            />
          )}
          <AvatarFallback className="bg-[var(--sea)] text-background">
            {account.email[0].toUpperCase()}
          </AvatarFallback>
        </Avatar>
        Mi cuenta
        <ChevronDown size={15} aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={9}
        collisionPadding={12}
        className="w-[min(19rem,91vw)] rounded-2xl bg-card p-2 text-foreground shadow-lg"
      >
        <DropdownMenuLabel className="px-3 py-2">
          <span className="block text-xs font-medium text-muted-foreground">
            Sesión iniciada con
          </span>
          <span className="break-all">{account.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className={action}>
          <Link href="/cuenta">
            <Settings className="sea" aria-hidden />
            Administrar mi cuenta
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className={action}>
          <Link href="/mis-planes">
            <Heart className="sea" aria-hidden />
            Mis planes
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className={action}>
          <Link href="/publicar">
            <CalendarCheck className="sea" aria-hidden />
            Mis eventos
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className={
            action +
            " text-destructive focus:text-destructive dark:text-red-300 dark:focus:text-red-300"
          }
          disabled={busy || leaving}
          onSelect={(event) => {
            event.preventDefault();
            void leave();
          }}
        >
          <LogOut aria-hidden />{" "}
          {leaving ? "Cerrando sesión…" : "Cerrar sesión"}
        </DropdownMenuItem>
        {logoutError && (
          <p role="alert" className="px-3 py-2 text-sm text-destructive">
            {logoutError}
          </p>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
