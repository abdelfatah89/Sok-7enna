import { paymentMethods, postLedger } from "./hostedLedger";
import {
  createContext,
  useContext,
  useState,
  useLayoutEffect,
  useRef,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { ico } from "./icons";
import {
  S,
  normalize,
  localDay,
  saveState,
  hostedLedger,
  addAudit,
  nowTime,
  activeShips,
  shipById,
  readyShips,
  farmerById,
  carrierById,
  customerById,
  customerDebt,
  shipRemBags,
  shipGrossSales,
  shipDueRemaining,
  shipHandoffs,
  shipClaims,
  lineValue,
  invRem,
  money,
  rounded,
} from "./core";

export const SaveFeedback = createContext<ReactNode>(null);

type ActionProps = {
  id: string;
  done: (message: string, next?: string) => void;
};
export function Dialog({
  id,
  children,
  close,
}: {
  id: string;
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    const title = dialog.querySelector("h2");
    if (title) {
      title.id = id + "Title";
      dialog.setAttribute("aria-labelledby", title.id);
    }
    dialog.showModal();
    dialog.querySelector<HTMLElement>("#newName,#gsearch")?.focus();
    return () => dialog.close();
  }, []);
  return createPortal(
    <dialog
      id={id}
      className={["dSale", "dTrip", "dDetail"].includes(id) ? "wide" : ""}
      ref={ref}
      onCancel={(event) => {
        event.preventDefault();
        event.stopPropagation();
        close();
      }}
      onClick={(e) => {
        const target = e.target as HTMLElement;
        if (
          target.closest("[data-close]") ||
          (target === ref.current && !target.querySelector("form"))
        ) {
          e.stopPropagation();
          close();
        }
      }}
    >
      {children}
    </dialog>,
    document.body,
  );
}
export function Head({
  title,
  icon,
  subtitle,
}: {
  title: string;
  icon: string;
  subtitle?: string;
}) {
  return (
    <div className="dlg-hd">
      <div>
        <h2 className="action-title">
          {ico(icon, 22)}
          {title}
        </h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <button type="button" className="ib" data-close aria-label="إغلاق">
        {ico("x", 18)}
      </button>
    </div>
  );
}
function Submit({
  id,
  children,
  error,
  disabled,
  tone = "pos",
}: {
  id: string;
  children: ReactNode;
  error?: string;
  disabled?: boolean;
  tone?: string;
}) {
  const feedback = useContext(SaveFeedback);
  return (
    <div className="dlg-ft">
      {feedback}
      {error && (
        <div className="err" role="alert">
          {error}
        </div>
      )}
      <button type="button" className="btn ghost" data-close>
        إلغاء
      </button>
      <button
        type="submit"
        className={"btn " + tone}
        id={id}
        disabled={!!error || disabled}
      >
        {children}
      </button>
    </div>
  );
}
export const valid = (v: string, max = 9999999.99) =>
  /^\d+(?:\.\d{1,2})?$/.test(v) && +v <= max;
const bagCount = (v: string) => /^\d{1,5}$/.test(v) && +v > 0;
const numericError = "أدخل مبلغًا صحيحًا بمنزلتين عشريتين على الأكثر.";
const valueOf = (v: string) => (Number.isFinite(+v) ? +v : 0);
function Amount({
  id,
  label,
  value,
  change,
  field,
  trip,
  optional = false,
}: {
  id?: string;
  label: string;
  value: string;
  change: (v: string) => void;
  field?: string;
  trip?: boolean;
  optional?: boolean;
}) {
  const bags = field === "bags";
  return (
    <input
      type="text"
      id={id}
      aria-label={label}
      data-lf={trip ? undefined : field}
      data-tf={trip ? field : undefined}
      inputMode={bags ? "numeric" : "decimal"}
      required={!optional}
      placeholder={bags ? "0" : "0.00"}
      value={value}
      onChange={(e) => change(normalize(e.target.value))}
    />
  );
}
const parties = {
  farmers: ["فلاح", "F"],
  customers: ["زبون", "CU-"],
  carriers: ["ناقل", "C"],
};
function Picker({
  kind,
  id,
  value,
  change,
}: {
  kind: keyof typeof parties;
  id: string;
  value: string;
  change: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [label, prefix] = parties[kind];
  const farmer = kind === "farmers";
  const title = "تسجيل " + label + " جديد";
  const empty = S[kind].length === 0;
  return (
    <div className="f">
      <label htmlFor={id}>ال{label}</label>
      <div className={empty ? "empty-picker" : "person-picker"}>
        <select
          hidden={empty}
          disabled={empty}
          id={empty ? undefined : id}
          value={value ?? ""}
          data-tf={farmer ? "farmerId" : undefined}
          required
          onChange={(e) => change(e.target.value)}
        >
          {!value && (
            <option value="" disabled>
              اختر ال{label}
            </option>
          )}
          {S[kind].map((p) => (
            <option value={p.id} key={p.id}>
              {p.name} · {p.origin || p.id}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="btn soft"
          id={empty ? id : undefined}
          data-create={kind}
          aria-label={title}
          title={title}
          onClick={() => {
            setOpen(true);
            setError("");
          }}
        >
          {ico("plus")}
          {empty && title}
        </button>
      </div>
      {open && (
        <Dialog id="dPerson" close={() => setOpen(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              e.stopPropagation();
              const fields = new FormData(e.currentTarget);
              const name = String(fields.get("name")).trim(),
                info = String(fields.get("info")).trim();
              if (
                !name ||
                S[kind].some(
                  (p) =>
                    p.name === name && (p.origin || p.phone || "") === info,
                )
              )
                return setError(
                  name
                    ? "هذا الاسم مسجّل بنفس البيانات. اختره من القائمة."
                    : "أدخل الاسم.",
                );
              if (hostedLedger) {
                void postLedger("contact", { kind, name, info }, (code) => {
                  change(code);
                  setOpen(false);
                });
                return;
              }
              const number =
                S[kind].reduce(
                  (n, p) => Math.max(n, Number(p.id.slice(prefix.length)) || 0),
                  0,
                ) + 1;
              const newId = prefix + String(number).padStart(2, "0");
              if (kind === "customers")
                S.customers.push({ id: newId, name, phone: info, credit: 0 });
              else
                S[kind].push({
                  id: newId,
                  name,
                  ...(farmer ? { origin: info } : { phone: info }),
                });
              addAudit("تسجيل " + label, newId, name);
              saveState();
              change(newId);
              setOpen(false);
            }}
          >
            <Head title={title} icon="plus" />
            <div className="dlg-body">
              <div className="f">
                <label htmlFor="newName">الاسم الكامل</label>
                <input id="newName" name="name" required maxLength={60} />
              </div>
              <div className="f">
                <label htmlFor="newInfo">
                  {farmer ? "المنطقة" : "رقم الهاتف"} (اختياري)
                </label>
                <input
                  type={farmer ? "text" : "tel"}
                  name="info"
                  id="newInfo"
                  maxLength={40}
                />
              </div>
              {error && (
                <div className="err" role="alert">
                  {error}
                </div>
              )}
            </div>
            <Submit tone="pri" id="newSubmit">
              حفظ واختيار {label}
            </Submit>
          </form>
        </Dialog>
      )}
    </div>
  );
}
function useFocusAddedRow(count: number, selector: string) {
  const previous = useRef(count);
  useLayoutEffect(() => {
    if (count > previous.current)
      document.querySelector<HTMLElement>(selector)?.focus();
    previous.current = count;
  }, [count, selector]);
}
function DateField({ id, label }: { id: string; label: string }) {
  return (
    <div className="f">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="date"
        name="date"
        required
        defaultValue={localDay()}
      />
    </div>
  );
}
function RowHead({
  i,
  remove,
  total,
}: {
  i: number;
  remove?: (() => void) | false;
  total?: number;
}) {
  return (
    <div className="line-card-hd">
      <span>
        {ico("sacks", 24)} الشحنة {i + 1}
      </span>
      {total !== undefined && <b>{money(total)} د.م</b>}
      {remove && (
        <button
          type="button"
          className="rm-btn"
          onClick={remove}
          aria-label="حذف السطر"
        >
          {ico("trash", 14)}
        </button>
      )}
    </div>
  );
}
function Summary({
  label,
  value,
  id,
  total = false,
}: {
  label: string;
  value: number;
  id: string;
  total?: boolean;
}) {
  return (
    <div className={"sum-row" + (total ? " total" : "")}>
      <span>{label}</span>
      <span>
        <bdi className="num" id={id}>
          {money(value)}
        </bdi>{" "}
        د.م
      </span>
    </div>
  );
}
export function Sale({ id, done }: ActionProps) {
  const stock = activeShips();
  const newLine = (shipId: string) => ({
    shipId,
    bags: "",
    kg: "",
    price: String(S.settings.defaultPrice),
  });
  const [rows, setRows] = useState([newLine(id || stock[0]?.id)]);
  useFocusAddedRow(rows.length, "#saleLinesWrap .line-card:last-child select");
  const [customerId, customer] = useState(S.customers[0]?.id);
  const [cash, setCash] = useState("");
  const [full, setFull] = useState(false);
  const lines = rows.map((row) => ({
    shipId: row.shipId,
    bags: valueOf(row.bags),
    kg: valueOf(row.kg),
    price: valueOf(row.price),
  }));
  const total = rounded(lines.reduce((n, l) => n + lineValue(l), 0));
  const paid = full ? total : valueOf(cash);
  const unused = stock.find((s) => rows.every((r) => r.shipId !== s.id));
  let error = "";
  for (const [i, r] of rows.entries()) {
    if (rows.findIndex((row) => row.shipId === r.shipId) !== i)
      error = "الشحنة مكررة. اجمع أكياسها ووزنها في سطر واحد.";
    else if (r.bags && !bagCount(r.bags))
      error = "أدخل عدد أكياس صحيحًا من 1 إلى 99999.";
    else if (+r.bags > shipRemBags(shipById(r.shipId)!))
      error = "عدد الأكياس يتجاوز المتاح في الشحنة " + (i + 1) + ".";
    else if (
      (r.kg && (!valid(r.kg, 99999) || +r.kg <= 0)) ||
      (r.price && (!valid(r.price, 9999.99) || +r.price <= 0)) ||
      (r.kg && r.price && !lineValue(lines[i]))
    )
      error = "أدخل وزنًا وثمنًا أكبر من صفر، بمنزلتين عشريتين على الأكثر.";
    if (error) break;
  }
  if (!error && !full && cash && !valid(cash)) error = numericError;
  if (!error && paid > total) error = "المبلغ المدفوع أكبر من إجمالي الفاتورة.";
  const disabled =
    rows.some((row) => !row.bags || !row.kg || !row.price) || !customerId;
  return (
    <form
      id="saleForm"
      onSubmit={(e) => {
        e.preventDefault();
        if (disabled || error) return;
        if (hostedLedger) {
          const date = String(new FormData(e.currentTarget).get("date"));
          void postLedger("sale", { customerId, date, paid, lines }, (code) =>
            done("تم تسجيل الفاتورة " + code),
          );
          return;
        }
        const id = "IV-" + S.counters.iv++,
          date = String(new FormData(e.currentTarget).get("date")),
          time = nowTime();
        if (paid)
          S.receipts.unshift({
            id: "RC-" + S.counters.rc++,
            date,
            time,
            customerId,
            amount: paid,
            method: "نقدي",
            note: "عند البيع · " + id,
          });
        S.invoices.unshift({ id, date, time, customerId, paid, lines });
        lines.forEach((l) => (shipById(l.shipId)!.sold += l.bags));
        addAudit(
          "فاتورة بيع",
          id,
          "فاتورة لـ " +
            customerById(customerId).name +
            " بقيمة " +
            money(total) +
            " د.م",
        );
        done(
          "تم تسجيل الفاتورة " +
            id +
            (lines.some((l) => !shipRemBags(shipById(l.shipId)!))
              ? " · شحنة جاهزة للتسوية"
              : ""),
        );
      }}
    >
      <Head
        title="فاتورة جديدة"
        subtitle="أدخل الوزن الفعلي لكل شحنة لحساب المبلغ."
        icon="receipt"
      />
      <div className="dlg-body">
        <div className="row2">
          <Picker
            id="slCust"
            kind="customers"
            value={customerId}
            change={customer}
          />
          <DateField id="slDate" label="تاريخ الفاتورة" />
        </div>
        <div id="saleLinesWrap" className="entry-list">
          {rows.map((row, i) => {
            const update = (field: keyof typeof row, v: string) =>
              setRows(rows.map((r, j) => (i === j ? { ...r, [field]: v } : r)));
            return (
              <div className="line-card" key={i}>
                <RowHead
                  i={i}
                  total={lineValue(lines[i])}
                  remove={
                    rows.length > 1 &&
                    (() => setRows(rows.filter((_, j) => i !== j)))
                  }
                />
                <div className="f">
                  <select
                    aria-label="الشحنة"
                    data-lf="shipId"
                    value={row.shipId}
                    onChange={(e) => update("shipId", e.target.value)}
                  >
                    {stock.map((s) => (
                      <option value={s.id} key={s.id}>
                        {farmerById(s.farmerId).name} · {s.id}
                      </option>
                    ))}
                  </select>
                  <div className="ship-reference">
                    <bdi className="code">{row.shipId}</bdi>
                    <span>المتاح {shipRemBags(shipById(row.shipId)!)} كيس</span>
                  </div>
                </div>
                <div className="row3">
                  {(["bags", "kg", "price"] as const).map((field, k) => {
                    const label = [
                      "عدد الأكياس",
                      "الوزن (كغ)",
                      "ثمن الكيلو (د.م)",
                    ][k];
                    return (
                      <div className="f" key={field}>
                        <label htmlFor={field + i}>{label}</label>
                        <Amount
                          id={field + i}
                          label={label}
                          field={field}
                          value={row[field]}
                          change={(v) => update(field, v)}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
        <button
          type="button"
          className="add-entry"
          id="addSaleLine"
          disabled={!unused}
          onClick={() => unused && setRows([...rows, newLine(unused.id)])}
        >
          {ico("plus", 18)}إضافة شحنة أخرى
        </button>
        <div className="row2 items-end">
          <div className="f">
            <label htmlFor="slPaid">المقبوض نقدًا (د.م)</label>
            <Amount
              id="slPaid"
              label="المقبوض نقدًا"
              optional
              value={full ? String(total) : cash}
              change={(v) => {
                setCash(v);
                setFull(false);
              }}
            />
          </div>
          <label className="chk min-h-11">
            <input
              type="checkbox"
              id="slFull"
              checked={full}
              onChange={(e) => setFull(e.target.checked)}
            />{" "}
            استلمت المبلغ كاملًا
          </label>
        </div>
        <div className="sum-box">
          <div className="sum-row">
            <span>الأكياس والوزن</span>
            <span id="slQtySum">
              {lines.reduce((n, l) => n + l.bags, 0)} كيس ·{" "}
              {money(lines.reduce((n, l) => n + l.kg, 0))} كغ
            </span>
          </div>
          <Summary label="إجمالي الفاتورة" value={total} id="slTotSum" total />
          <Summary
            label="المتبقي على الزبون"
            value={Math.max(0, total - paid)}
            id="slDebtSum"
          />
        </div>
      </div>
      <Submit id="slSubmit" disabled={disabled} error={error}>
        حفظ الفاتورة · <bdi>{money(total)}</bdi> د.م
      </Submit>
    </form>
  );
}
export function Trip({
  done,
  standalone = false,
}: ActionProps & { standalone?: boolean }) {
  const [carrierId, carrier] = useState(S.carriers[0]?.id);
  const [rows, setRows] = useState([{ farmerId: S.farmers[0]?.id, bags: "" }]);
  useFocusAddedRow(rows.length, "#tripRowsWrap .line-card:last-child select");
  const unused = S.farmers.find((f) => rows.every((r) => r.farmerId !== f.id));
  const sum = rows.reduce((n, r) => n + valueOf(r.bags), 0);
  const error =
    new Set(rows.map((r) => r.farmerId)).size !== rows.length
      ? "الفلاح مكرر في الرحلة. اجمع أكياسه في شحنة واحدة."
      : rows.some((r) => r.bags && !bagCount(r.bags))
        ? "أدخل عدد أكياس صحيحًا من 1 إلى 99999."
        : "";
  const disabled = rows.some((r) => !r.bags || !r.farmerId) || !carrierId;
  return (
    <form
      id="tripForm"
      onSubmit={(e) => {
        e.preventDefault();
        if (error || disabled) return;
        if (hostedLedger) {
          const date = String(new FormData(e.currentTarget).get("date"));
          void postLedger(
            "arrival",
            {
              date,
              carrierId,
              rows: rows.map(({ farmerId, bags }) => ({
                farmerId,
                bags: +bags,
              })),
            },
            (code) => done("تم تسجيل الرحلة " + code, "shipments"),
          );
          return;
        }
        const tripId = "TR-" + S.counters.tr++,
          date = String(new FormData(e.currentTarget).get("date"));
        const shipIds = rows.map(({ farmerId, bags }) => {
          const base = `SH-${date.replaceAll("-", "").slice(2)}-${carrierId}-${farmerId}`;
          let id = base,
            suffix = 2;
          while (shipById(id)) id = base + "-" + suffix++;
          S.ships.unshift({
            id,
            tripId,
            date,
            farmerId,
            carrierId,
            recv: +bags,
            sold: 0,
          });
          return id;
        });
        S.trips.unshift({ id: tripId, date, carrierId, shipIds });
        addAudit(
          "وصول رحلة",
          tripId,
          `استلام ${sum} كيس مع ${carrierById(carrierId).name}`,
        );
        done("تم تسجيل الرحلة " + tripId, "shipments");
      }}
    >
      {standalone ? (
        <div className="arrival-hint">
          {ico("truck", 22)}سجّل شحنة مستقلة لكل فلاح في الرحلة.
        </div>
      ) : (
        <Head
          title="وصول رحلة"
          icon="truck"
          subtitle="لكل فلاح شحنة مستقلة في هذه الرحلة."
        />
      )}
      <div className="dlg-body">
        <div className="row2">
          <DateField id="trDate" label="تاريخ الوصول" />
          <Picker
            id="trCarrier"
            kind="carriers"
            value={carrierId}
            change={carrier}
          />
        </div>
        <div id="tripRowsWrap" className="entry-list">
          {rows.map((row, i) => {
            const update = (field: keyof typeof row, value: string) =>
              setRows(
                rows.map((r, j) => (i === j ? { ...r, [field]: value } : r)),
              );
            const step = (n: number) => (
              <button
                className="btn soft"
                type="button"
                data-step={n}
                aria-label={n < 0 ? "إنقاص كيس" : "إضافة كيس"}
                onClick={() =>
                  update(
                    "bags",
                    String(Math.min(99999, Math.max(1, valueOf(row.bags) + n))),
                  )
                }
              >
                {ico(n < 0 ? "minus" : "plus")}
              </button>
            );
            return (
              <div className="line-card" key={i}>
                <RowHead
                  i={i}
                  remove={
                    rows.length > 1 &&
                    (() => setRows(rows.filter((_, j) => i !== j)))
                  }
                />
                <div className="row2">
                  <Picker
                    kind="farmers"
                    id={"farmer" + i}
                    value={row.farmerId}
                    change={(v) => update("farmerId", v)}
                  />
                  <div className="f">
                    <label htmlFor={"received" + i}>عدد الأكياس المستلمة</label>
                    <div className="stepper">
                      {step(-1)}
                      <Amount
                        id={"received" + i}
                        field="bags"
                        label="عدد الأكياس"
                        trip
                        value={row.bags}
                        change={(v) => update("bags", v)}
                      />
                      {step(1)}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <button
          type="button"
          id="addTripRow"
          className="add-entry"
          disabled={rows.some((r) => !r.farmerId)}
          onClick={() =>
            setRows([...rows, { farmerId: unused?.id ?? "", bags: "" }])
          }
        >
          {ico("plus", 18)}إضافة فلاح آخر
        </button>
        <div className="sum-box">
          <div className="sum-row total">
            <span>إجمالي الأكياس المستلمة</span>
            <span>
              <span className="num" id="trSumBags">
                {sum}
              </span>{" "}
              كيس
            </span>
          </div>
          <div className="sum-row">
            <span>عدد الشحنات الجديدة</span>
            <span className="num">{rows.length}</span>
          </div>
        </div>
      </div>
      <Submit id="trSubmit" error={error} disabled={disabled}>
        تأكيد وصول الرحلة
      </Submit>
    </form>
  );
}

export function Payment({ id, done }: ActionProps) {
  const sorted = [...S.customers].sort(
    (a, b) => customerDebt(b.id) - customerDebt(a.id),
  );
  const [customerId, setCustomer] = useState(id || sorted[0]?.id);
  const debt = customerDebt(customerId);
  const [cash, setCash] = useState(String(rounded(debt) || ""));
  const amount = valueOf(cash);
  const error = cash && (!valid(cash) || amount <= 0) ? numericError : "";
  return (
    <form
      id="payForm"
      onSubmit={(e) => {
        e.preventDefault();
        if (error || !amount || !customerId) return;
        const fields = new FormData(e.currentTarget);
        if (hostedLedger) {
          void postLedger(
            "collection",
            {
              customerId,
              amount,
              method: paymentMethods[String(fields.get("method"))],
              note: String(fields.get("note")).trim(),
            },
            (code) => done("تم تسجيل التحصيل " + code),
          );
          return;
        }
        let rem = amount;
        const unpaid = S.invoices
          .filter((i) => i.customerId === customerId && invRem(i) > 0)
          .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
        for (const inv of unpaid) {
          if (!rem) break;
          const take = Math.min(rem, invRem(inv));
          inv.paid = rounded(inv.paid + take);
          rem = rounded(rem - take);
        }
        const customer = customerById(customerId);
        if (rem > 0) customer.credit = rounded(customer.credit + rem);
        const id = "RC-" + S.counters.rc++;
        S.receipts.unshift({
          id,
          date: localDay(),
          time: nowTime(),
          customerId,
          amount,
          method: String(fields.get("method")),
          note:
            String(fields.get("note")).trim() ||
            (rem ? "يشمل رصيداً مسبقاً" : "سداد على الحساب"),
        });
        addAudit(
          "تحصيل",
          id,
          `تحصيل ${money(amount)} د.م من ${customer.name}` +
            (rem ? " · رصيد مسبق " + money(rem) + " د.م" : ""),
        );
        done(`تم تسجيل التحصيل ${id} بمبلغ ${money(amount)} د.م`);
      }}
    >
      <Head
        icon="cash"
        title="تسجيل تحصيل"
        subtitle="نسدّد أقدم الفواتير أولًا ونحفظ الباقي رصيدًا للزبون."
      />
      <div className="dlg-body">
        <div className="f">
          <label htmlFor="pyCust">الزبون</label>
          <select
            id="pyCust"
            value={customerId}
            onChange={(e) => {
              setCustomer(e.target.value);
              setCash(String(rounded(customerDebt(e.target.value)) || ""));
            }}
          >
            {sorted.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} · الدين {money(customerDebt(c.id))} د.م
              </option>
            ))}
          </select>
        </div>
        <div className="row2">
          <div className="f">
            <label htmlFor="pyAmt">المبلغ المقبوض (د.م)</label>
            <Amount
              id="pyAmt"
              label="المبلغ المقبوض"
              value={cash}
              change={setCash}
            />
          </div>
          <div className="f">
            <label htmlFor="pyMethod">الطريقة</label>
            <select id="pyMethod" name="method">
              <option>نقدي</option>
              <option>تحويل بنكي</option>
              <option>شيك</option>
            </select>
          </div>
        </div>
        <div className="f">
          <label htmlFor="pyNote">ملاحظة (اختياري)</label>
          <input id="pyNote" name="note" placeholder="مثال: دفعة على الحساب" />
        </div>
        <div className="sum-box">
          <Summary label="الدين الحالي" value={debt} id="pyCurDebt" />
          <Summary
            label="مخصص لسداد الفواتير"
            value={Math.min(amount, debt)}
            id="pyAlloc"
          />
          <Summary
            label="رصيد مسبق جديد"
            value={Math.max(0, amount - debt)}
            id="pyCredit"
            total
          />
        </div>
      </div>
      <Submit id="pySubmit" error={error} disabled={!amount || !customerId}>
        تأكيد التحصيل
      </Submit>
    </form>
  );
}

export function Settlement({
  id,
  done,
  claim = false,
}: ActionProps & { claim?: boolean }) {
  const ships = claim ? S.ships : readyShips();
  const [shipId, choose] = useState(id || ships[0]?.id);
  const due = rounded(shipDueRemaining(shipId));
  const [cash, setCash] = useState(claim ? "" : String(due));
  const [note, setNote] = useState(claim ? "" : "تسليم مستحقات الشحنة");
  const amount = valueOf(cash);
  const error =
    cash && (!valid(cash) || amount <= 0)
      ? numericError
      : !claim && amount > due
        ? "المبلغ أكبر من المستحق. الحد الأقصى " + money(due) + " د.م"
        : "";
  const disabled = !amount || !shipId || (claim && !note.trim());
  const prefix = claim ? "cl" : "st";
  return (
    <form
      id={claim ? "claimForm" : "setForm"}
      onSubmit={(e) => {
        e.preventDefault();
        if (disabled || error) return;
        if (hostedLedger) {
          void postLedger(
            "settlement",
            {
              shipId,
              amount,
              kind: claim ? "claim" : "handoff",
              note: note.trim(),
            },
            (code) =>
              done(
                (claim
                  ? "تم تسجيل المطالبة غير النقدية "
                  : "تم تسجيل التسليم ") + code,
              ),
          );
          return;
        }
        const id = "ST-" + S.counters.st++;
        const carrierId = shipById(shipId)!.carrierId;
        S.settlements.unshift({
          id,
          date: localDay(),
          time: nowTime(),
          shipId,
          carrierId,
          amount,
          type: claim ? "claim" : "handoff",
          note: note.trim(),
        });
        addAudit(
          claim ? "مطالبة غير نقدية" : "تسليم لناقل",
          id,
          `${money(amount)} د.م · ${carrierById(carrierId).name} · ${shipId} · ${note.trim()}`,
        );
        done(
          (claim ? "تم تسجيل المطالبة غير النقدية " : "تم تسجيل التسليم ") +
            id +
            " · " +
            money(amount) +
            " د.م",
        );
      }}
    >
      <Head
        icon={claim ? "alert" : "handshake"}
        title={claim ? "تسجيل مطالبة غير نقدية" : "تسوية ناقل"}
        subtitle={
          claim
            ? "تُخصم المطالبة من مستحقات الناقل."
            : "بعد بيع كل الأكياس، يمكنك التسليم ولو قبل التحصيل."
        }
      />
      <div className="dlg-body">
        {claim && (
          <div className="notice warn">
            {ico("alert", 16)}لا تضيف المطالبة أي مبلغ إلى النقد المقبوض بالمحل.
          </div>
        )}
        <div className="f">
          <label htmlFor={prefix + "Ship"}>
            {claim ? "الشحنة المرتبطة" : "الشحنة الجاهزة للتسوية"}
          </label>
          <select
            id={prefix + "Ship"}
            value={shipId}
            onChange={(e) => {
              choose(e.target.value);
              if (!claim)
                setCash(String(rounded(shipDueRemaining(e.target.value))));
            }}
          >
            {ships.map((s) => (
              <option key={s.id} value={s.id}>
                {carrierById(s.carrierId).name} · {farmerById(s.farmerId).name}{" "}
                ({s.id})
              </option>
            ))}
          </select>
          <div className="ship-reference">
            <bdi className="code">{shipId}</bdi> المستحق {money(due)} د.م
          </div>
        </div>
        <div className="f">
          <label htmlFor={prefix + "Amt"}>
            {claim ? "قيمة المطالبة" : "المبلغ المسلّم نقدًا الآن"} (د.م)
          </label>
          <Amount
            id={prefix + "Amt"}
            label="المبلغ"
            value={cash}
            change={setCash}
          />
        </div>
        <div className="f">
          <label htmlFor={prefix + "Note"}>
            {claim ? "سبب المطالبة" : "ملاحظة"}
          </label>
          <input
            id={prefix + "Note"}
            required={claim}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
        {!claim && (
          <div className="sum-box">
            <Summary
              id="stGross"
              label="إجمالي مبيعات الشحنة"
              value={shipGrossSales(shipId)}
            />
            <Summary
              id="stPrev"
              label="التسليمات والمطالبات السابقة"
              value={shipHandoffs(shipId) + shipClaims(shipId)}
            />
            <Summary
              id="stAfter"
              label="المتبقي بعد التسليم"
              value={Math.max(0, due - amount)}
              total
            />
          </div>
        )}
      </div>
      <Submit
        id={prefix + "Submit"}
        error={error}
        disabled={disabled}
        tone={claim ? "danger" : "pri"}
      >
        {claim ? "تسجيل المطالبة غير النقدية" : "تأكيد التسليم"}
      </Submit>
    </form>
  );
}
