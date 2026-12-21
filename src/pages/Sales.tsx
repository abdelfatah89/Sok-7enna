import {
  searchKey,
  S,
  money,
  customerById,
  invRem,
  invStatus,
  customerDebt,
  customerGross,
  totalCustomerDebt,
  totalCustomerCredit,
  totalGrossSales,
  todayInvoices,
  debtors,
} from "../core";
import { ico } from "../icons";
import { kpiCard, invoiceRow, Filter, FilterProps } from "./recordUi";

export function Sales({ state, search }: FilterProps) {
  const q = searchKey(state.query);
  const topBar = (
    <div className="toolbar">
      <div className="seg" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={state.view === "sales"}
          data-go="sales"
        >
          الفواتير ({S.invoices.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={state.view === "customers"}
          data-go="customers"
        >
          الزبائن ({S.customers.length})
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        <button className="btn ghost" type="button" data-open="pay">
          {ico("cash", 16)}تسجيل تحصيل
        </button>
        <button className="btn pri" type="button" data-open="sale">
          {ico("plus", 16)}فاتورة جديدة
        </button>
      </div>
    </div>
  );

  if (state.view === "customers") {
    const custs = S.customers.filter(
      (c) =>
        !q ||
        searchKey(c.id + " " + c.name + " " + (c.phone || "")).includes(q),
    );
    return (
      <>
        {topBar}
        <section className="grid grid-cols-2 md:grid-cols-3 gap-3 g3">
          {kpiCard(
            "إجمالي الزبائن",
            "users",
            "info",
            S.customers.length,
            "زبون",
            "حسابات مسجلة محلياً",
          )}
          {kpiCard(
            "إجمالي الديون",
            "receipt",
            "warn",
            money(totalCustomerDebt()),
            "د.م",
            `على ${debtors().length} زبائن`,
          )}
          {kpiCard(
            "أرصدة مسبقة (دائنة)",
            "wallet",
            "pos",
            money(totalCustomerCredit()),
            "د.م",
            "دفعات مقدمة غير مخصصة",
          )}
        </section>
        <section className="card">
          <div className="card-h">
            <div>
              <h2>حسابات الزبائن</h2>
              <p className="sub">انقر على أي زبون لعرض الفواتير والتحصيلات</p>
            </div>
            <Filter state={state} search={search} />
          </div>
          <div className="scroll">
            <table className="tbl">
              <thead>
                <tr>
                  <th>المرجع</th>
                  <th>الزبون</th>
                  <th>إجمالي المشتريات</th>
                  <th>الدين المتبقي</th>
                  <th>الرصيد / إجراء</th>
                </tr>
              </thead>
              <tbody>
                {custs.length ? (
                  custs.map((c) => {
                    const debt = customerDebt(c.id);
                    const gross = customerGross(c.id);
                    return (
                      <tr
                        key={c.id}
                        tabIndex={0}
                        className="clickable"
                        data-cust-detail={c.id}
                      >
                        <td>
                          <span className="code">{c.id}</span>
                        </td>
                        <td>
                          <div className="party">
                            <span
                              className={`av-soft ${debt > 0 ? "warn" : "pos"}`}
                            >
                              {c.name[0]}
                            </span>
                            <div>
                              <b>{c.name}</b>
                              <span dir="ltr">{c.phone || "—"}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="mobile-caption">المشتريات </span>
                          <span className="num">{money(gross)}</span>{" "}
                          <span className="cur">د.م</span>
                        </td>
                        <td className="amt">
                          <span className="mobile-caption">الدين </span>
                          <span
                            className="num"
                            style={{
                              color: `${debt > 0 ? "var(--warn)" : "var(--pos-ink)"}`,
                            }}
                          >
                            {money(debt)}
                          </span>{" "}
                          <span className="cur">د.م</span>
                        </td>
                        <td>
                          {c.credit > 0 ? (
                            <span className="pill pos">
                              رصيد +{money(c.credit)}
                            </span>
                          ) : debt > 0 ? (
                            <button
                              className="btn soft sm"
                              type="button"
                              data-collect-cust={c.id}
                            >
                              تحصيل
                            </button>
                          ) : (
                            <span className="pill neutral">خالص</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={5} className="empty">
                      لا يوجد زبون مطابق للبحث.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </>
    );
  }

  const list = S.invoices.filter((inv) => {
    const st = invStatus(inv);
    if (state.filter !== "all" && st !== state.filter) return false;
    if (!q) return true;
    const cust = customerById(inv.customerId).name;
    return searchKey(
      inv.id + " " + cust + " " + inv.lines.map((l) => l.shipId).join(" "),
    ).includes(q);
  });
  const filters = {
    all: "الكل",
    paid: "مدفوعة",
    partial: "جزئية",
    unpaid: "غير مدفوعة",
  };
  const totalUnpaidAmt = S.invoices.reduce((a, inv) => a + invRem(inv), 0);

  return (
    <>
      {topBar}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {kpiCard(
          "عدد الفواتير",
          "receipt",
          "info",
          S.invoices.length,
          "فاتورة",
          `اليوم: ${todayInvoices().length}`,
        )}
        {kpiCard(
          "المبيعات الإجمالية",
          "trendUp",
          "pos",
          money(totalGrossSales()),
          "د.م",
          "بالوزن الفعلي × السعر",
        )}
        {kpiCard(
          "المقبوض من الفواتير",
          "arrowIn",
          "pos",
          money(S.invoices.reduce((a, i) => a + (i.paid || 0), 0)),
          "د.م",
          "مبالغ مدفوعة فعلياً",
        )}
        {kpiCard(
          "المتبقي غير المدفوع",
          "clock",
          "warn",
          money(totalUnpaidAmt),
          "د.م",
          "يظهر ضمن ديون الزبائن",
        )}
      </section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="chips" role="group">
          {Object.entries(filters).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              className="chip"
              data-vf={k}
              aria-pressed={state.filter === k}
            >
              {lbl}
            </button>
          ))}
        </div>
        <Filter state={state} search={search} />
      </div>
      <section className="card">
        <div className="card-h">
          <div>
            <h2>سجل الفواتير</h2>
            <p className="sub">انقر على الفاتورة لعرض أسطر الشحنات والأوزان</p>
          </div>
        </div>
        <div className="scroll">
          <table className="tbl">
            <thead>
              <tr>
                <th>المرجع</th>
                <th>الزبون</th>
                <th>الكمية</th>
                <th>المبلغ</th>
                <th>الحالة</th>
              </tr>
            </thead>
            <tbody>
              {list.length ? (
                list.map(invoiceRow)
              ) : (
                <tr>
                  <td colSpan={5} className="empty">
                    لا توجد فواتير مطابقة.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
