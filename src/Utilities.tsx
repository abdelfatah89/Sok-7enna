import { postLedger } from "./hostedLedger";
import { useState } from "react";
import {
  S,
  normalize,
  searchKey,
  carrierById,
  farmerById,
  customerById,
  money,
  invTotal,
  localDay,
  isBackup,
  saveState,
  hostedLedger,
  createSeed,
  addAudit,
} from "./core";
import { Head, valid } from "./Forms";
import { ico } from "./icons";

export function Search() {
  const [input, setInput] = useState("");
  const query = searchKey(input);
  const matches: React.ReactNode[] = [];
  function add(
    kind: string,
    icon: string,
    label: string,
    id: string,
    info: string,
    action: Record<string, string>,
    extra = "",
  ) {
    if (!searchKey([id, label, info, extra].join(" ")).includes(query)) return;
    matches.push(
      <button className="task" key={kind + id} {...action}>
        <span className="ico info">{ico(icon)}</span>
        <span>
          <b>
            {kind} · {label}
          </b>
          <small>
            <bdi className="code">{id}</bdi> · {info}
          </small>
        </span>
        {ico("chevLeft")}
      </button>,
    );
  }
  if (query) {
    for (const c of S.customers)
      add("زبون", "users", c.name, c.id, c.phone || "حساب الزبون", {
        "data-cust-detail": c.id,
      });
    for (const s of S.ships) {
      const carrier = carrierById(s.carrierId);
      add(
        "شحنة",
        "sacks",
        farmerById(s.farmerId).name,
        s.id,
        carrier.name,
        { "data-ship-detail": s.id },
        [s.tripId, carrier.phone].join(" "),
      );
    }
    for (const t of S.trips)
      add("رحلة", "truck", carrierById(t.carrierId).name, t.id, t.date, {
        "data-trip-search": t.id,
      });
    for (const i of S.invoices)
      add(
        "فاتورة",
        "receipt",
        customerById(i.customerId).name,
        i.id,
        money(invTotal(i)) + " د.م",
        { "data-inv-detail": i.id },
      );
    for (const r of S.receipts)
      add(
        "تحصيل",
        "cash",
        customerById(r.customerId).name,
        r.id,
        money(r.amount) + " د.م",
        { "data-cust-detail": r.customerId },
      );
    for (const s of S.settlements)
      add(
        s.type === "claim" ? "مطالبة" : "تسليم",
        "truck",
        carrierById(s.carrierId).name,
        s.id,
        money(s.amount) + " د.م",
        { "data-ship-detail": s.shipId },
      );
  }
  return (
    <>
      <Head title="البحث في السجلات" icon="search" />
      <div className="dlg-body">
        <div className="f">
          <input
            type="search"
            aria-label="بحث"
            id="gsearch"
            value={input}
            placeholder="اسم، رقم هاتف أو مرجع…"
            autoComplete="off"
            onChange={(e) => setInput(e.target.value)}
          />
        </div>
        <div id="matches">
          {query ? (
            matches.length ? (
              matches
            ) : (
              <p className="empty">لا توجد نتائج مطابقة</p>
            )
          ) : (
            <p>ابحث عن زبون أو شحنة أو رحلة أو فاتورة أو حركة مالية.</p>
          )}
        </div>
      </div>
    </>
  );
}

type Notify = (message: string, warn?: boolean) => void;
export function Backup({ notify }: { notify: Notify }) {
  function download() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(S, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "sok-v12-backup-" + localDay() + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify("تم تنزيل النسخة الاحتياطية");
  }
  async function restore(file: File) {
    try {
      const data: unknown = JSON.parse(await file.text());
      if (!isBackup(data)) throw Error();
      if (
        !confirm(
          "سيتم استبدال بيانات هذا الجهاز بالنسخة المختارة. هل تريد المتابعة؟",
        )
      )
        return;
      saveState(data);
      notify("تم استرجاع النسخة الاحتياطية بنجاح");
    } catch {
      notify("ملف النسخة الاحتياطية غير صالح", true);
    }
  }
  return (
    <section className="card max-w-xl flex flex-col gap-4">
      <h2>{hostedLedger ? "بيانات المحل" : "بيانات هذا الجهاز"}</h2>
      <p>
        {S.ships.length} شحنات · {S.invoices.length} فواتير ·{" "}
        {S.receipts.length} تحصيلات
      </p>
      <div className="flex flex-wrap gap-3">
        <button id="exportBtn" className="btn pri" onClick={download}>
          {ico("download")}تنزيل نسخة احتياطية
        </button>
        {!hostedLedger && <button
          className="btn ghost"
          onClick={() => document.getElementById("importInput")?.click()}
        >
          {ico("upload")}استرجاع ملف JSON
        </button>}
        <input
          id="importInput"
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void restore(file);
            e.target.value = "";
          }}
        />
      </div>
      {!hostedLedger && <div className="notice info">
        {ico("shield")}احفظ نسخة قبل نقل التطبيق إلى جهاز أو مجلد آخر. استرجاع
        الملف يستبدل السجلات الحالية.
      </div>}
    </section>
  );
}
export function Settings({ notify }: { notify: Notify }) {
  const [name, setName] = useState(S.settings.shopName);
  const [price, setPrice] = useState(String(S.settings.defaultPrice));
  return (
    <section className="card max-w-xl">
      <form
        className="flex flex-col gap-4"
        id="settingsForm"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim() || !valid(price, 9999.99) || +price <= 0)
            return notify("أدخل اسمًا وسعرًا صحيحين", true);
          if (hostedLedger) {
            void postLedger("settings", { name: name.trim(), price: +price }, () => notify("تم حفظ الإعدادات"));
            return;
          }
          S.settings.shopName = name.trim();
          S.settings.defaultPrice = +price;
          addAudit(
            "تعديل إعدادات",
            "SETTINGS",
            "تحديث السعر الافتراضي إلى " + price + " د.م/كغ",
          );
          saveState();
          notify("تم حفظ الإعدادات");
        }}
      >
        <div className="f">
          <label htmlFor="setShop">اسم المحل</label>
          <input
            required
            maxLength={80}
            id="setShop"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="f">
          <label htmlFor="setPrice">السعر الافتراضي للكيلو (د.م)</label>
          <input
            required
            inputMode="decimal"
            id="setPrice"
            value={price}
            onChange={(e) => setPrice(normalize(e.target.value))}
          />
          <div className="help">يمكنك تعديل السعر لكل شحنة عند البيع.</div>
        </div>
        <div className="flex flex-wrap gap-3">
          <button className="btn pri">حفظ الإعدادات</button>
          {!hostedLedger && <button
            className="btn ghost"
            type="button"
            id="resetDemoBtn"
            onClick={() => {
              if (
                !confirm(
                  "هل تريد استرجاع بيانات العرض الافتراضية وحذف التعديلات الحالية؟",
                )
              )
                return;
              saveState(createSeed());
              setName(S.settings.shopName);
              setPrice(String(S.settings.defaultPrice));
              notify("تمت إعادة البيانات الافتراضية");
            }}
          >
            إعادة بيانات العرض الافتراضية
          </button>}
        </div>
      </form>
    </section>
  );
}
