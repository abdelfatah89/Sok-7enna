import {
  rounded,
  lineValue,
  S,
  money,
  carrierById,
  farmerById,
  customerById,
  shipById,
  invTotal,
  invRem,
  shipRemBags,
  shipGrossSales,
  shipHandoffs,
  shipClaims,
  shipDueRemaining,
  shipStatus,
  shipLinesLedger,
  customerDebt,
  customerGross,
  customerPaid,
  readyShips,
} from "../core";
import { ico } from "../icons";
import { invStatusPill, shipStatusPill, invoiceRow } from "./recordUi";

export function ShipDetail(sid: string) {
  const s = shipById(sid);
  if (!s) return;
  const f = farmerById(s.farmerId),
    c = carrierById(s.carrierId);
  const st = shipStatus(s);
  const lines = shipLinesLedger(sid);
  const gross = shipGrossSales(sid),
    handoff = shipHandoffs(sid),
    claims = shipClaims(sid),
    due = shipDueRemaining(sid);
  return (
    <>
      <div className="dlg-hd">
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span className="ico jute">{ico("sacks", 22)}</span>
          <div>
            <h2>
              {f.name} · {f.origin}
            </h2>
            <span className="code">{s.id}</span>
          </div>
        </div>
        <button type="button" className="ib" data-close="" aria-label="إغلاق">
          {ico("x", 18)}
        </button>
      </div>
      <div className="dlg-body">
        <div
          style={{
            display: "flex",
            gap: "8px",
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >
          {shipStatusPill(st)}
          <span className="pill neutral">الرحلة: {s.tripId}</span>
          <span className="pill neutral">الناقل: {c.name}</span>
          <span className="pill neutral">{s.date}</span>
        </div>
        <div className="kv-grid">
          <div className="kv">
            <span>المستلم</span>
            <b className="num">{s.recv} كيس</b>
          </div>
          <div className="kv">
            <span>المباع</span>
            <b className="num">{s.sold} كيس</b>
          </div>
          <div className="kv">
            <span>المتبقي</span>
            <b className="num pos">{shipRemBags(s)} كيس</b>
          </div>
          <div className="kv">
            <span>إجمالي المبيعات</span>
            <b className="num">{money(gross)} د.م</b>
          </div>
          <div className="kv">
            <span>التسليمات</span>
            <b className="num">{money(handoff)} د.م</b>
          </div>
          <div className="kv">
            <span>المطالبات (غير نقدي)</span>
            <b className="num warn">{money(claims)} د.م</b>
          </div>
        </div>
        <div>
          <h3 style={{ fontSize: "14px", marginBottom: "8px" }}>
            سجل مبيعات هذه الشحنة فقط ({lines.length})
          </h3>
          <div className="scroll">
            <table className="tbl">
              <thead>
                <tr>
                  <th>الفاتورة</th>
                  <th>الزبون</th>
                  <th>الأكياس والوزن</th>
                  <th>المبلغ</th>
                  <th>الحالة</th>
                </tr>
              </thead>
              <tbody>
                {lines.length ? (
                  lines.map((l) => (
                    <tr key={l.invId}>
                      <td>
                        <span className="code">{l.invId}</span>
                      </td>
                      <td>
                        <b>{l.customer}</b>
                        <span
                          style={{
                            display: "block",
                            fontSize: "11.5px",
                            color: "var(--ink-3)",
                          }}
                        >
                          {l.date}
                        </span>
                      </td>
                      <td>
                        <span className="num">{l.bags}</span> كيس ·{" "}
                        <span className="num">{l.kg}</span> كغ ×{" "}
                        <span className="num">{l.price}</span>
                      </td>
                      <td className="amt">
                        <span className="num">{money(l.total)}</span>{" "}
                        <span className="cur">د.م</span>
                      </td>
                      <td>{invStatusPill(l.status)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="empty">
                      لم يُبع من هذه الشحنة بعد
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <div className="dlg-ft">
        <button type="button" className="btn ghost" data-close="">
          إغلاق
        </button>
        {st === "active" ? (
          <button
            type="button"
            className="btn pri"
            data-sell-ship={s.id}
            data-close-first=""
          >
            بيع من هذه الشحنة
          </button>
        ) : (
          ""
        )}
        {st === "ready" ? (
          <button
            type="button"
            className="btn pri"
            data-settle-ship={s.id}
            data-close-first=""
          >
            تسوية ({money(due)} د.م)
          </button>
        ) : (
          ""
        )}
      </div>
    </>
  );
}

export function InvoiceDetail(invId: string) {
  const inv = S.invoices.find((i) => i.id === invId);
  if (!inv) return;
  const cust = customerById(inv.customerId);
  const tot = invTotal(inv),
    rem = invRem(inv);
  return (
    <>
      <div className="dlg-hd">
        <div>
          <h2>
            تفاصيل الفاتورة{" "}
            <span className="code" style={{ fontSize: "14px" }}>
              {inv.id}
            </span>
          </h2>
          <p>
            {cust.name} · {inv.date} · {inv.time}
          </p>
        </div>
        <button type="button" className="ib" data-close="" aria-label="إغلاق">
          {ico("x", 18)}
        </button>
      </div>
      <div className="dlg-body">
        <div className="kv-grid">
          <div className="kv">
            <span>الإجمالي</span>
            <b className="num">{money(tot)} د.م</b>
          </div>
          <div className="kv">
            <span>المدفوع فعلياً</span>
            <b className="num pos">{money(inv.paid || 0)} د.م</b>
          </div>
          <div className="kv">
            <span>المتبقي دين</span>
            <b className={`num ${rem > 0 ? "warn" : ""}`}>{money(rem)} د.م</b>
          </div>
        </div>
        <div>
          <h3 style={{ fontSize: "14px", marginBottom: "8px" }}>
            أسطر الفاتورة ({inv.lines.length})
          </h3>
          <div className="scroll">
            <table className="tbl">
              <thead>
                <tr>
                  <th>الشحنة</th>
                  <th>الفلاح</th>
                  <th>الأكياس</th>
                  <th>الوزن × السعر</th>
                  <th>المجموع</th>
                </tr>
              </thead>
              <tbody>
                {inv.lines.map((l) => {
                  const s = shipById(l.shipId);
                  const f = s ? farmerById(s.farmerId).name : "—";
                  return (
                    <tr key={l.shipId}>
                      <td>
                        <span className="code">{l.shipId}</span>
                      </td>
                      <td>{f}</td>
                      <td className="num">{l.bags} كيس</td>
                      <td className="num">
                        {l.kg} كغ × {l.price}
                      </td>
                      <td className="amt">
                        <span className="num">{money(lineValue(l))}</span>{" "}
                        <span className="cur">د.م</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <div className="dlg-ft">
        <button type="button" className="btn ghost" data-close="">
          إغلاق
        </button>
        {rem > 0 ? (
          <button
            type="button"
            className="btn pri"
            data-collect-cust={inv.customerId}
            data-close-first=""
          >
            تسجيل تحصيل
          </button>
        ) : (
          ""
        )}
      </div>
    </>
  );
}

export function CustomerDetail(cid: string) {
  const c = customerById(cid);
  if (!c) return;
  const invs = S.invoices.filter((i) => i.customerId === cid);
  const rcs = S.receipts.filter((r) => r.customerId === cid);
  const debt = rounded(customerDebt(cid));
  return (
    <>
      <div className="dlg-hd">
        <div>
          <h2>{c.name}</h2>
          <span className="code">
            {c.id} · {c.phone || ""}
          </span>
        </div>
        <button type="button" className="ib" data-close="" aria-label="إغلاق">
          {ico("x", 18)}
        </button>
      </div>
      <div className="dlg-body">
        <div className="kv-grid">
          <div className="kv">
            <span>إجمالي المشتريات</span>
            <b className="num">{money(customerGross(cid))} د.م</b>
          </div>
          <div className="kv">
            <span>المدفوع فعلياً</span>
            <b className="num pos">{money(customerPaid(cid))} د.م</b>
          </div>
          <div className="kv">
            <span>الدين المتبقي</span>
            <b className={`num ${debt > 0 ? "warn" : ""}`}>{money(debt)} د.م</b>
          </div>
          <div className="kv">
            <span>رصيد مسبق</span>
            <b className="num pos">{money(c.credit || 0)} د.م</b>
          </div>
        </div>
        <div>
          <h3 style={{ fontSize: "14px", marginBottom: "8px" }}>
            الفواتير ({invs.length})
          </h3>
          <div className="scroll">
            <table className="tbl">
              <thead>
                <tr>
                  <th>المرجع</th>
                  <th>التاريخ</th>
                  <th>الكمية</th>
                  <th>المبلغ</th>
                  <th>الحالة</th>
                </tr>
              </thead>
              <tbody>
                {invs.length ? (
                  invs.map(invoiceRow)
                ) : (
                  <tr>
                    <td colSpan={5} className="empty">
                      لا توجد فواتير
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
        {rcs.length ? (
          <div>
            <h3 style={{ fontSize: "14px", marginBottom: "8px" }}>
              التحصيلات المسجلة ({rcs.length})
            </h3>
            {rcs.map((r) => (
              <div key={r.id} className="list-row">
                <span className="ico pos">{ico("arrowIn", 15)}</span>
                <div className="grow">
                  <b>
                    {r.id} · {r.method}
                  </b>
                  <span className="s">
                    {r.date} · {r.note || ""}
                  </span>
                </div>
                <b className="num" style={{ color: "var(--pos-ink)" }}>
                  +{money(r.amount)} د.م
                </b>
              </div>
            ))}
          </div>
        ) : (
          ""
        )}
      </div>
      <div className="dlg-ft">
        <button type="button" className="btn ghost" data-close="">
          إغلاق
        </button>
        <button
          type="button"
          className="btn pri"
          data-collect-cust={c.id}
          data-close-first=""
        >
          تسجيل تحصيل
        </button>
      </div>
    </>
  );
}

export function AlertsDialog() {
  const ready = readyShips();
  return (
    <>
      <div className="dlg-hd">
        <div>
          <h2>التنبيهات</h2>
          <p>شحنات بيعت بالكامل وتنتظر تسوية الناقل</p>
        </div>
        <button type="button" className="ib" data-close="" aria-label="إغلاق">
          {ico("x", 18)}
        </button>
      </div>
      <div className="dlg-body">
        {ready.length ? (
          ready.map((s) => (
            <div key={s.id} className="alert-item">
              <span className="ico pos">{ico("checkCircle", 18)}</span>
              <div style={{ flex: "1" }}>
                <b>
                  {carrierById(s.carrierId).name} ·{" "}
                  {farmerById(s.farmerId).name}
                </b>
                <p>
                  <span className="code">{s.id}</span> · المستحق المتبقي:{" "}
                  <b className="num">{money(shipDueRemaining(s.id))} د.م</b>
                </p>
                <button
                  className="btn pri sm"
                  type="button"
                  data-settle-ship={s.id}
                  data-close-first=""
                >
                  تسوية الآن
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="empty">لا توجد تنبيهات معلقة حالياً.</div>
        )}
      </div>
    </>
  );
}
