import {
  Invoice,
  localDay,
  S,
  money,
  customerById,
  invTotal,
  invKg,
  invBags,
  invStatus,
} from "../core";
import { ico } from "../icons";

export type ViewState = { view: string; query: string; filter: string };
export function kpiCard(
  label: string,
  iconName: string,
  tone: string,
  value: number | string,
  unit: string,
  sub: string,
) {
  return (
    <article className="card kpi">
      <div className="kpi-top">
        <span>{label}</span>
        <span className={`ico ${tone}`}>{ico(iconName)}</span>
      </div>
      <div className="kpi-v">
        <span className="num">{value}</span>
        {unit ? <span className="cur">{unit}</span> : ""}
      </div>
      <div className="kpi-s">{sub}</div>
    </article>
  );
}

export function invStatusPill(st: string) {
  if (st === "paid") return <span className="pill pos">مدفوعة</span>;
  if (st === "partial") return <span className="pill warn">مدفوعة جزئيًا</span>;
  return <span className="pill neg">غير مدفوعة</span>;
}
export function shipStatusPill(st: string) {
  if (st === "settled") return <span className="pill info">مسوّاة</span>;
  if (st === "ready") return <span className="pill pos">جاهزة للتسوية</span>;
  return <span className="pill warn">قيد البيع</span>;
}

export function invoiceRow(inv: Invoice) {
  const cust = customerById(inv.customerId);
  const st = invStatus(inv);
  const total = invTotal(inv);
  const kg = invKg(inv);
  const bags = invBags(inv);
  return (
    <tr
      key={inv.id}
      tabIndex={0}
      className="clickable"
      data-inv-detail={inv.id}
    >
      <td>
        <span className="code">{inv.id}</span>
      </td>
      <td>
        <div className="party">
          <span
            aria-hidden="true"
            className={`initials tone-${S.customers.indexOf(cust) % 4}`}
          >
            {cust.name
              .trim()
              .split(/\s+/)
              .slice(0, 2)
              .map((part) => part[0])
              .join(" ")}
          </span>
          <div>
            <b>{cust.name}</b>
            <span>
              {inv.lines.length > 1 ? inv.lines.length + " شحنات · " : ""}
              {inv.date === localDay() ? "اليوم " + inv.time : inv.date}
            </span>
          </div>
        </div>
      </td>
      <td>
        <span className="num">{bags}</span> كيس ·{" "}
        <span className="num">{money(kg)}</span> كغ
      </td>
      <td className="amt">
        <span className="num">{money(total)}</span>{" "}
        <span className="cur">د.م</span>
      </td>
      <td>{invStatusPill(st)}</td>
    </tr>
  );
}
export type FilterProps = { state: ViewState; search: (query: string) => void };
export function Filter({
  state,
  search,
}: {
  state: ViewState;
  search: (query: string) => void;
}) {
  const label = (
    {
      sales: "ابحث برقم الفاتورة أو اسم الزبون",
      customers: "ابحث بالاسم أو الهاتف",
      trips: "ابحث عن رحلة أو ناقل",
      shipments: "ابحث عن شحنة أو فلاح أو ناقل",
    } as Record<string, string>
  )[state.view];
  return (
    <label className="f quick-search relative flex items-center w-full sm:max-w-xs">
      {ico("search", 17)}
      <input
        type="search"
        autoComplete="off"
        aria-label={label}
        placeholder={label}
        value={state.query}
        onChange={(e) => search(e.target.value)}
      />
    </label>
  );
}
