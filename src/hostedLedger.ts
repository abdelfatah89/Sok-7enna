import { createClient } from "@supabase/supabase-js";
import { isBackup, setHostedLedger, type Ledger, type Line } from "./core";

declare const __SOK_SUPABASE_URL__: string;
declare const __SOK_SUPABASE_PUBLISHABLE_KEY__: string;

export const client = __SOK_SUPABASE_URL__
  ? createClient(__SOK_SUPABASE_URL__, __SOK_SUPABASE_PUBLISHABLE_KEY__, {
      auth: { detectSessionInUrl: false },
    })
  : null;

interface Posting {
  arrival: {
    date: string;
    carrierId: string;
    rows: { farmerId: string; bags: number }[];
  };
  sale: { date: string; customerId: string; paid: number; lines: Line[] };
  collection: {
    customerId: string;
    amount: number;
    method: string;
    note: string;
  };
  settlement: {
    shipId: string;
    amount: number;
    kind: "claim" | "handoff";
    note: string;
  };
  contact: {
    kind: "customers" | "farmers" | "carriers";
    name: string;
    info: string;
  };
  settings: { name: string; price: number };
}

export const paymentMethods: Record<string, string> = {
  نقدي: "cash",
  "تحويل بنكي": "bank_transfer",
  شيك: "cheque",
};

interface ShopScope {
  shopId: string;
  userId: string;
  pending: boolean;
  report: (message: string, recover?: () => void) => void;
}
let active: ShopScope | null = null;

export async function readLedger(
  shopId: string,
  signal?: AbortSignal,
): Promise<Ledger> {
  if (!client) throw Error("Supabase is unavailable");
  const request = client.rpc("read_ledger", { p_shop: shopId });
  const { data, error } = await (signal
    ? request.abortSignal(signal)
    : request);
  if (error || !isBackup(data)) throw Error("Could not read the shop ledger");
  const next = (rows: { id: string }[], prefix: string) =>
    rows.reduce((value, { id }) => {
      if (!id.startsWith(prefix)) return value;
      const code = id.slice(prefix.length);
      const number = Number(code);
      return /^\d+$/.test(code) && Number.isSafeInteger(number + 1)
        ? Math.max(value, number + 1)
        : value;
    }, 1);
  data.counters = {
    tr: next(data.trips, "TR-"),
    iv: next(data.invoices, "IV-"),
    rc: next(data.receipts, "RC-"),
    st: next(data.settlements, "ST-"),
    au: next(data.audit, "AU-"),
  };
  return data;
}

export function activateLedger(
  scope: Omit<ShopScope, "pending">,
  data: Ledger,
) {
  const selection = { ...scope, pending: false };
  active = selection;
  setHostedLedger(data);
  try {
    const saved = pendingRequest(selection);
    if (saved)
      selection.report("هناك عملية بانتظار تأكيد الحفظ.", () => {
        const { operation, payload } = JSON.parse(saved.body) as {
          operation: keyof Posting;
          payload: Posting[keyof Posting];
        };
        void postLedger(operation, payload, () =>
          selection.report("تم تأكيد حفظ العملية."),
        );
      });
  } catch {
    selection.report("تعذّر قراءة العملية المعلّقة في هذا المتصفح.");
  }
  return () => {
    if (active !== selection) return;
    active = null;
    setHostedLedger(null);
  };
}

export function isPosting() {
  return active?.pending ?? false;
}

function requestKey(scope: ShopScope) {
  return `sok:post:${scope.userId}:${scope.shopId}`;
}

function pendingRequest(
  scope: ShopScope,
): { body: string; request: string } | null {
  const saved = sessionStorage.getItem(requestKey(scope));
  return saved ? JSON.parse(saved) : null;
}

export async function postLedger<K extends keyof Posting>(
  operation: K,
  payload: Posting[K],
  complete: (code: string) => void,
) {
  const scope = active;
  if (!scope || !client || scope.pending) return;
  const key = requestKey(scope);
  const body = JSON.stringify({ operation, payload });
  scope.pending = true;
  scope.report("");
  try {
    const previous = pendingRequest(scope);
    const request = previous?.request ?? crypto.randomUUID();
    if (previous && previous.body !== body) {
      const saved = JSON.parse(previous.body) as {
        operation: keyof Posting;
        payload: Posting[keyof Posting];
      };
      scope.report("أكّد العملية المعلّقة قبل تسجيل عملية جديدة.", () => {
        void postLedger(saved.operation, saved.payload, () =>
          scope.report("تم تأكيد حفظ العملية."),
        );
      });
      return;
    }
    sessionStorage.setItem(key, JSON.stringify({ body, request }));
    const { data, error, status } = await client.rpc("post_ledger", {
      p_shop: scope.shopId,
      p_request: request,
      p_operation: operation,
      p_data: payload,
    });
    if (error) {
      if ([400, 401, 403, 404, 409, 422].includes(status)) {
        sessionStorage.removeItem(key);
        if (active === scope) {
          scope.report(
            "رفض الخادم العملية. تحقّق من القيم والمخزون أو المستحقات.",
          );
          setHostedLedger(
            await readLedger(scope.shopId),
            () => active === scope,
          );
        }
        return;
      }
      throw error;
    }
    const fresh = await readLedger(scope.shopId);
    sessionStorage.removeItem(key);
    if (active !== scope) return;
    setHostedLedger(fresh);
    complete(String(data));
  } catch {
    if (active === scope)
      scope.report("تعذّر تأكيد حفظ العملية.", () => {
        void postLedger(operation, payload, complete);
      });
  } finally {
    scope.pending = false;
  }
}
