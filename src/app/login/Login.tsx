"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { weeklyReturn } from "@/lib/weekly/return";
import { usePlansState } from "../mis-planes/store";
import { Access } from "../publicar/Access";

export function Login() {
  const { account, ready, error } = usePlansState();
  const router = useRouter();
  const search = useSearchParams();
  useEffect(() => {
    if (account) router.replace(weeklyReturn() || "/cuenta");
  }, [account, router]);
  if (account || (!ready && !error))
    return <p role="status">Consultando tu sesión…</p>;
  return <Access key={search.toString()} />;
}
