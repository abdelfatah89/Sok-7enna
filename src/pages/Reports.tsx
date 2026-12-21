import {
  S,
  money,
  carrierById,
  farmerById,
  shipRemBags,
  shipGrossSales,
  shipStatus,
  totalCustomerDebt,
  totalGrossSales,
  totalActualCollections,
  totalCarrierHandoffs,
  totalCarrierClaims,
} from "../core";
import { shipStatusPill } from "./recordUi";

export function Reports() {
  const back = (
    <div className="toolbar">
      <button type="button" className="btn ghost sm" data-go="more">
        العودة إلى المزيد
      </button>
    </div>
  );

  const netCash = totalActualCollections() - totalCarrierHandoffs();
  return (
    <>
      {back}
      <section className="card">
        <div className="card-h">
          <div>
            <h2>ملخص النقد المسجل</h2>
            <p className="sub">
              فصل واضح بين النقد الفعلي والمطالبات غير النقدية والديون
            </p>
          </div>
        </div>
        <div className="kv-grid">
          <div className="kv">
            <span>المبيعات الإجمالية</span>
            <b className="num">{money(totalGrossSales())} د.م</b>
          </div>
          <div className="kv">
            <span>التحصيلات الفعلية</span>
            <b className="num pos">{money(totalActualCollections())} د.م</b>
          </div>
          <div className="kv">
            <span>التسليمات للناقلين</span>
            <b className="num">{money(totalCarrierHandoffs())} د.م</b>
          </div>
          <div className="kv">
            <span>صافي النقد المسجل</span>
            <b className={`num ${netCash >= 0 ? "pos" : "warn"}`}>
              {money(netCash)} د.م
            </b>
          </div>
          <div className="kv">
            <span>ديون الزبائن</span>
            <b className="num warn">{money(totalCustomerDebt())} د.م</b>
          </div>
          <div className="kv">
            <span>مطالبات غير نقدية</span>
            <b className="num">{money(totalCarrierClaims())} د.م</b>
          </div>
        </div>
      </section>
      <section className="card">
        <div className="card-h">
          <h2>كشف الشحنات المختصر</h2>
        </div>
        <div className="scroll">
          <table className="tbl">
            <thead>
              <tr>
                <th>الشحنة</th>
                <th>الفلاح والناقل</th>
                <th>الأكياس (م/م/ب)</th>
                <th>المبيعات</th>
                <th>الحالة</th>
              </tr>
            </thead>
            <tbody>
              {S.ships.map((s) => (
                <tr
                  key={s.id}
                  tabIndex={0}
                  className="clickable"
                  data-ship-detail={s.id}
                >
                  <td>
                    <span className="code">{s.id}</span>
                  </td>
                  <td>
                    <b>{farmerById(s.farmerId).name}</b>
                    <span
                      style={{
                        display: "block",
                        fontSize: "12px",
                        color: "var(--ink-3)",
                      }}
                    >
                      {carrierById(s.carrierId).name}
                    </span>
                  </td>
                  <td className="num">
                    {s.recv} / {s.sold} / {shipRemBags(s)}
                  </td>
                  <td className="amt">
                    <span className="num">{money(shipGrossSales(s.id))}</span>{" "}
                    <span className="cur">د.م</span>
                  </td>
                  <td>{shipStatusPill(shipStatus(s))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
