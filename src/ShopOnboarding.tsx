import { Account } from "./Account";
import { ico } from "./icons";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Dialog, Head } from "./Forms";
import { client } from "./hostedLedger";

type RequestStatus = "pending" | "approved" | "declined";
type MyRequest = { shop_name: string; status: RequestStatus };
type OwnerRequest = { user_id: string; email: string | null };

async function shopAction<T>(
  action: string,
  options: { p_shop?: string; p_value?: string; p_user?: string } = {},
): Promise<T> {
  const { data, error } = await client!.rpc("shop_onboarding", {
    p_action: action,
    ...options,
  });
  if (error) throw error;
  return data as T;
}

const statusText: Record<RequestStatus, string> = {
  pending: "بانتظار موافقة المالك",
  approved: "تمت الموافقة",
  declined: "رُفض الطلب",
};

export function ShopOnboarding({
  refresh,
}: {
  refresh: (shopId?: string) => void;
}) {
  const [open, setOpen] = useState(true);
  const [requests, setRequests] = useState<MyRequest[]>([]);
  const [check, setCheck] = useState(0);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const createId = useRef<string>(null);

  useEffect(() => {
    let active = true;
    void shopAction<MyRequest[]>("my_requests")
      .then((rows) => {
        if (active) setRequests(rows);
      })
      .catch(() => {
        if (active) setMessage("تعذّر تحميل حالة طلبات الانضمام.");
      });
    return () => {
      active = false;
    };
  }, [check]);

  async function submit(
    event: FormEvent<HTMLFormElement>,
    action: "create" | "use_code",
  ) {
    event.preventDefault();
    if (pending) return;
    const value = String(new FormData(event.currentTarget).get("value")).trim();
    setPending(true);
    setMessage("");
    try {
      if (action === "create" && !createId.current)
        createId.current = crypto.randomUUID();
      const result = await shopAction<{
        shop_id?: string;
        status?: RequestStatus;
      }>(action, {
        p_value: value,
        ...(createId.current && action === "create"
          ? { p_shop: createId.current }
          : {}),
      });
      if (result.shop_id) {
        setOpen(false);
        refresh(result.shop_id);
      } else {
        setRequests(await shopAction<MyRequest[]>("my_requests"));
        if (result.status && result.status !== "pending")
          setMessage(statusText[result.status]);
      }
    } catch {
      setMessage(
        action === "create"
          ? "تعذّر إنشاء المحل. حاول مرة أخرى."
          : "تعذّر استخدام الرمز. تحقّق من الرمز وصلاحيته وحاول مجددًا.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <Account
      title="مرحبًا بك في سوق"
      subtitle="أنشئ محلًا جديدًا أو انضم إلى محل موجود."
    >
      {!open ? (
        <button className="btn pri mt-5" onClick={() => setOpen(true)}>
          إعداد المحل
        </button>
      ) : (
        <section
          id="dShopOnboarding"
          role="dialog"
          aria-label="مرحبًا بك في سوق"
          className="shop-setup"
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false);
          }}
        >
          <button
            className="ib setup-close"
            aria-label="إغلاق"
            onClick={() => setOpen(false)}
          >
            {ico("x")}
          </button>
          <form onSubmit={(event) => void submit(event, "create")}>
            <div className="f">
              <label htmlFor="newShop">اسم المحل الجديد</label>
              <div className="account-input">
                {ico("store")}
                <input
                  id="newShop"
                  name="value"
                  required
                  maxLength={80}
                  placeholder="مثال: حناء تافيلالت"
                />
              </div>
            </div>
            <button className="btn pri" disabled={pending}>
              أنشئ محلك{ico("left")}
            </button>
          </form>
          <div className="setup-divider">أو</div>
          <form onSubmit={(event) => void submit(event, "use_code")}>
            <div className="f">
              <label htmlFor="joinCode">رمز دعوة أو طلب انضمام</label>
              <input
                id="joinCode"
                name="value"
                dir="ltr"
                required
                autoComplete="off"
                aria-describedby="joinHelp"
              />
              <p className="help" id="joinHelp">
                يمنحك رمز الدعوة دخولًا فوريًا. أما رمز الطلب فيحتاج إلى موافقة
                المالك.
              </p>
            </div>
            <button className="btn soft" disabled={pending}>
              استخدم الرمز
            </button>
          </form>
          {requests.length > 0 && (
            <ul className="request-status">
              {requests.map(({ shop_name, status }, index) => (
                <li key={index}>
                  <b>{shop_name}</b>
                  <span
                    className={
                      "pill " +
                      { pending: "warn", approved: "pos", declined: "neg" }[
                        status
                      ]
                    }
                  >
                    {statusText[status]}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {message && (
            <p role="status" className="notice info">
              {message}
            </p>
          )}
          <button
            className="link-btn check-requests"
            disabled={pending}
            onClick={() => {
              setCheck((current) => current + 1);
              refresh();
            }}
          >
            {ico("refresh", 16)}تحقّق من الموافقة
          </button>
        </section>
      )}
    </Account>
  );
}

export function ShopAccess({
  shop,
  close,
}: {
  shop: string;
  close: () => void;
}) {
  const [requests, setRequests] = useState<OwnerRequest[]>([]);
  const [codeKind, setCodeKind] = useState("");
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let active = true;
    void shopAction<OwnerRequest[]>("review", { p_shop: shop })
      .then((rows) => {
        if (active) setRequests(rows);
      })
      .catch(() => {
        if (active) setMessage("تعذّر تحميل الطلبات.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [shop]);

  async function manage(
    action: "generate" | "approve" | "decline" | "review",
    value?: string,
  ) {
    if (pending) return;
    setPending(true);
    setMessage("");
    try {
      if (action === "generate") {
        const result = await shopAction<{ code: string }>(action, {
          p_shop: shop,
          p_value: value,
        });
        setCodeKind(value ?? "");
        setCopied(false);
        setCode(result.code);
      } else {
        if (action !== "review")
          await shopAction(action, { p_shop: shop, p_user: value });
        setRequests(
          await shopAction<OwnerRequest[]>("review", { p_shop: shop }),
        );
      }
    } catch {
      setMessage("تعذّر تنفيذ العملية. حاول مجددًا.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog id="dShopAccess" close={close}>
      <Head
        title="الوصول إلى المحل"
        icon="users"
        subtitle="اختر كيف ينضم شخص جديد إلى محلك."
      />
      <div className="dlg-body">
        <div className="access-actions">
          <button
            className="btn pri"
            disabled={pending}
            onClick={() => void manage("generate", "invite")}
          >
            {ico("plus")}إنشاء دعوة لمرة واحدة
          </button>
          <button
            className="btn soft"
            disabled={pending}
            onClick={() => void manage("generate", "request")}
          >
            {ico("users")}إنشاء رمز لطلبات الانضمام
          </button>
        </div>
        {code && (
          <div className="access-code">
            <label htmlFor="generated-code">
              {codeKind === "invite"
                ? "دعوة لدخول المحل مباشرة"
                : "رمز طلب يحتاج إلى موافقتك"}
            </label>
            <textarea
              id="generated-code"
              rows={2}
              dir="ltr"
              readOnly
              value={code}
              onFocus={(e) => e.target.select()}
            />
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span>شارك الرمز خلال ٧ أيام</span>
              <button
                className="btn ghost sm"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(code);
                    setCopied(true);
                  } catch {
                    document
                      .querySelector<HTMLTextAreaElement>("#generated-code")
                      ?.select();
                    setMessage("حدّدنا الرمز لك. استخدم أمر النسخ في جهازك.");
                  }
                }}
              >
                {ico(copied ? "check" : "copy")}
                {copied ? "تم النسخ" : "نسخ الرمز"}
              </button>
            </div>
          </div>
        )}
        <div className="access-heading flex items-center justify-between gap-2">
          <h3>طلبات الانضمام</h3>
          <button
            className="link-btn"
            disabled={pending || loading}
            onClick={() => void manage("review")}
          >
            {ico("refresh", 16)}تحديث
          </button>
        </div>
        {loading ? (
          <p role="status">جارٍ تحميل الطلبات…</p>
        ) : (
          !message &&
          requests.length === 0 && (
            <p className="access-empty">لا توجد طلبات معلّقة.</p>
          )
        )}
        {requests.map(({ user_id, email }) => (
          <div
            key={user_id}
            className="request-line flex flex-wrap gap-2 items-center"
          >
            <b dir="ltr">{email ?? user_id}</b>
            <button
              className="btn pos sm"
              disabled={pending}
              onClick={() => void manage("approve", user_id)}
            >
              موافقة
            </button>
            <button
              className="btn danger sm"
              disabled={pending}
              onClick={() => void manage("decline", user_id)}
            >
              رفض
            </button>
          </div>
        ))}
        {message && (
          <p className="notice warn" role="alert">
            {message}
          </p>
        )}
      </div>
    </Dialog>
  );
}
