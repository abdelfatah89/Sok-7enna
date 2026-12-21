export interface Party {
  id: string;
  name: string;
  phone?: string;
  origin?: string;
}
export interface Shipment {
  id: string;
  date: string;
  tripId: string;
  carrierId: string;
  farmerId: string;
  recv: number;
  sold: number;
}
export interface Line {
  shipId: string;
  kg: number;
  bags: number;
  price: number;
}
export interface Invoice {
  id: string;
  customerId: string;
  date: string;
  time: string;
  lines: Line[];
  paid: number;
}
export interface Receipt {
  id: string;
  customerId: string;
  date: string;
  time: string;
  amount: number;
  method: string;
  note: string;
}
export interface Ledger {
  settings: { shopName: string; defaultPrice: number; theme: string };
  farmers: Party[];
  carriers: Party[];
  customers: (Party & { credit: number })[];
  ships: Shipment[];
  trips: { id: string; date: string; carrierId: string; shipIds: string[] }[];
  invoices: Invoice[];
  receipts: Receipt[];
  settlements: {
    id: string;
    date: string;
    time: string;
    shipId: string;
    carrierId: string;
    amount: number;
    type: "claim" | "handoff";
    note: string;
  }[];
  audit: {
    id: string;
    date: string;
    time: string;
    action: string;
    ref: string;
    detail: string;
  }[];
  counters: { tr: number; iv: number; rc: number; st: number; au: number };
}
/* ============ INITIAL SEED DATA & PERSISTENCE ============ */
export let hostedLedger = false;
const shopCalendar = new Intl.DateTimeFormat("en", { timeZone: "Africa/Casablanca", year: "numeric", month: "2-digit", day: "2-digit" });
export const STORE_KEY = "sok_v12_modern_state_v1";
export function localDay(offset = 0) {
  if (hostedLedger) {
    const parts = shopCalendar.formatToParts(new Date());
    const number = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value);
    return new Date(Date.UTC(number("year"), number("month") - 1, number("day") + offset)).toISOString().slice(0, 10);
  }
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export const formatDay = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(date + "T12:00:00").toLocaleDateString("ar-MA-u-nu-latn", options);

export const rounded = (n: number) => Math.round(n * 100) / 100;
export const lineValue = (l: Pick<Line, "kg" | "price">) =>
  Math.round((Math.round(l.kg * 1000) * Math.round(l.price * 100)) / 1000) /
  100;

export function createSeed(): Ledger {
  // Relative dates apply only on first use or explicit reset.
  const ships = (
    [
      [0, "C01", "F04", 80],
      [-1, "C02", "F09", 60],
      [-2, "C01", "F15", 50],
      [-3, "C02", "F02", 40],
      [-5, "C03", "F12", 50],
      [-6, "C01", "F07", 45],
      [-7, "C03", "F05", 35],
    ] as [number, string, string, number][]
  ).map(([offset, carrierId, farmerId, recv], i) => {
    const date = localDay(offset);
    const id =
      "SH-" +
      date.replaceAll("-", "").slice(2) +
      "-" +
      carrierId +
      "-" +
      farmerId;
    return {
      id,
      tripId: "TR-" + (14 - i),
      date,
      farmerId,
      carrierId,
      recv,
      sold: 0,
    };
  });
  const trips = ships.map((s) => ({
    id: s.tripId,
    date: s.date,
    carrierId: s.carrierId,
    shipIds: [s.id],
  }));
  const invoices: Invoice[] = [],
    receipts: Receipt[] = [];
  function sale(
    days: number,
    time: string,
    customerId: string,
    paid: number,
    ...items: [number, number, number, number][]
  ) {
    const id = "IV-" + (40 - invoices.length),
      date = localDay(-days);
    const lines = items.map(([index, bags, kg, price]) => {
      ships[index].sold += bags;
      return { shipId: ships[index].id, bags, kg, price };
    });
    invoices.push({ id, date, time, customerId, paid, lines });
    if (paid)
      receipts.push({
        id: "RC-" + (56 - receipts.length),
        date,
        time,
        customerId,
        amount: paid,
        method: "نقدي",
        note: "عند البيع · " + id,
      });
  }
  sale(0, "16:20", "CU-10", 0, [3, 4, 44, 75]);
  sale(0, "12:45", "CU-14", 6150, [1, 8, 82, 75]);
  sale(0, "09:30", "CU-08", 6200, [0, 12, 120, 72]);
  sale(1, "17:10", "CU-09", 3500, [2, 10, 95, 70]);
  sale(1, "11:30", "CU-12", 3800, [1, 9, 90, 70]);
  sale(2, "15:00", "CU-11", 9200, [4, 18, 185, 72], [2, 10, 102, 72]);
  sale(3, "11:30", "CU-12", 4800, [3, 12, 120, 70]);
  sale(4, "14:15", "CU-13", 11000, [4, 24, 240, 68]);
  sale(5, "10:00", "CU-08", 4600, [5, 6, 60, 68], [4, 8, 80, 66]);
  sale(6, "09:15", "CU-09", 7200, [5, 16, 155, 70]);
  sale(7, "16:30", "CU-09", 5000, [5, 23, 230, 70], [6, 35, 350, 66]);
  receipts.push({
    id: "RC-46",
    date: localDay(-1),
    time: "16:40",
    customerId: "CU-14",
    amount: 850,
    method: "نقدي",
    note: "رصيد مسبق",
  });
  return {
    settings: {
      shopName: "محل الحناء الرئيسي",
      defaultPrice: 72,
      theme: "light",
    },
    carriers: [
      { id: "C01", name: "محمد السوسي", phone: "06 61 24 88 10" },
      { id: "C02", name: "يوسف الحمزاوي", phone: "06 63 11 45 92" },
      { id: "C03", name: "كريم العمراني", phone: "06 70 55 31 04" },
    ],
    farmers: [
      { id: "F02", name: "عمر الغازي", origin: "تازارين" },
      { id: "F04", name: "إدريس العلوي", origin: "تازارين" },
      { id: "F05", name: "الحسين أوبلا", origin: "زاكورة" },
      { id: "F07", name: "فاطمة الزهراء", origin: "أرفود" },
      { id: "F09", name: "لحسن أيت علي", origin: "أرفود" },
      { id: "F12", name: "مبارك بنعلي", origin: "ورزازات" },
      { id: "F15", name: "عائشة بن موسى", origin: "زاكورة" },
    ],
    customers: [
      {
        id: "CU-08",
        name: "عبد الله التازي",
        phone: "06 62 10 90 11",
        credit: 0,
      },
      {
        id: "CU-09",
        name: "سعيد المراكشي",
        phone: "06 65 42 18 70",
        credit: 0,
      },
      { id: "CU-10", name: "ياسين الفاسي", phone: "06 68 33 05 44", credit: 0 },
      {
        id: "CU-11",
        name: "نادية البكاري",
        phone: "06 61 77 20 15",
        credit: 0,
      },
      { id: "CU-12", name: "رشيد الحداد", phone: "06 71 08 62 39", credit: 0 },
      { id: "CU-13", name: "حسن الإدريسي", phone: "06 66 51 94 28", credit: 0 },
      {
        id: "CU-14",
        name: "هند الكتاني",
        phone: "06 64 12 87 53",
        credit: 850,
      },
    ],
    trips,
    ships,
    invoices,
    receipts,
    settlements: [
      {
        id: "ST-9",
        date: localDay(-1),
        time: "18:00",
        shipId: ships[6].id,
        carrierId: "C03",
        amount: 23100,
        type: "handoff",
        note: "تسليم كامل",
      },
      {
        id: "ST-8",
        date: localDay(-1),
        time: "13:20",
        shipId: ships[4].id,
        carrierId: "C03",
        amount: 18000,
        type: "handoff",
        note: "تسليم جزئي",
      },
      {
        id: "ST-7",
        date: localDay(-2),
        time: "10:15",
        shipId: ships[5].id,
        carrierId: "C01",
        amount: 620,
        type: "claim",
        note: "مطالبة غير نقدية",
      },
    ],
    audit: invoices.map((inv, i) => ({
      id: "AU-" + (104 - i),
      date: inv.date,
      time: inv.time,
      action: "فاتورة بيع",
      ref: inv.id,
      detail: "تسجيل فاتورة بيع",
    })),
    counters: { tr: 15, iv: 41, rc: 57, st: 10, au: 105 },
  };
}

export function isBackup(input: unknown): input is Ledger {
  if (!input || typeof input !== "object") return false;
  const data = input as Ledger;
  const sections = [
    "ships",
    "trips",
    "invoices",
    "carriers",
    "farmers",
    "customers",
    "audit",
    "settlements",
    "receipts",
  ] as const;
  const text = (v: unknown) => typeof v === "string";
  const quantity = (v: number) => Number.isFinite(v) && v >= 0;
  const amountRow = (row: Receipt | Ledger["settlements"][number]) =>
    text(row.date) && text(row.time) && quantity(row.amount) && text(row.note);
  const setting = data.settings;
  if (
    !setting ||
    !text(setting.shopName) ||
    !quantity(setting.defaultPrice) ||
    !["light", "dark"].includes(setting.theme)
  )
    return false;
  if (
    !data.counters ||
    !(["tr", "iv", "rc", "st", "au"] as const).every(
      (k) => Number.isSafeInteger(data.counters[k]) && data.counters[k] > 0,
    )
  )
    return false;
  for (const key of sections) {
    const rows = data[key];
    if (
      !Array.isArray(rows) ||
      !rows.every(
        (row) => typeof row?.id === "string" && /^[A-Za-z0-9-]+$/.test(row.id),
      )
    )
      return false;
    if (new Set(rows.map((row) => row.id)).size !== rows.length) return false;
  }
  return (
    [...data.customers, ...data.farmers, ...data.carriers].every(
      (c) => text(c.name) && text(c.phone ?? "") && text(c.origin ?? ""),
    ) &&
    data.customers.every((c) => quantity(c.credit)) &&
    data.ships.every(
      (s) =>
        text(s.date) &&
        text(s.carrierId) &&
        text(s.farmerId) &&
        text(s.tripId) &&
        Number.isSafeInteger(s.recv) &&
        Number.isSafeInteger(s.sold) &&
        s.recv >= s.sold &&
        s.sold >= 0,
    ) &&
    data.trips.every(
      (t) =>
        text(t.date) &&
        text(t.carrierId) &&
        Array.isArray(t.shipIds) &&
        t.shipIds.every(text),
    ) &&
    data.invoices.every(
      (inv) =>
        text(inv.date) &&
        text(inv.time) &&
        text(inv.customerId) &&
        quantity(inv.paid) &&
        Array.isArray(inv.lines) &&
        inv.lines.every(
          (line) =>
            line &&
            text(line.shipId) &&
            quantity(line.bags) &&
            quantity(line.kg) &&
            quantity(line.price),
        ),
    ) &&
    data.receipts.every(
      (r) => amountRow(r) && text(r.method) && text(r.customerId),
    ) &&
    data.settlements.every(
      (r) =>
        amountRow(r) &&
        text(r.shipId) &&
        text(r.carrierId) &&
        ["handoff", "claim"].includes(r.type),
    ) &&
    data.audit.every((r) =>
      [r.action, r.ref, r.detail, r.date, r.time].every(text),
    )
  );
}
let storageBlocked = false;
export let S = loadState();
function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (isBackup(parsed)) return parsed;
      storageBlocked = true;
    }
  } catch (_) {
    storageBlocked = true;
  }
  return createSeed();
}
let revision = 0;
const listeners = new Set<() => void>();
export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export function getRevision() {
  return revision;
}
export let storageError = false;
function publishState() {
  revision++;
  listeners.forEach((listener) => listener());
}

export function setHostedLedger(next: Ledger | null, accept = () => true) {
  if (!accept()) return;
  hostedLedger = next !== null;
  storageError = false;
  if (next) {
    next.settings.theme = "light";
    try {
      if (localStorage.getItem("sok:theme") === "dark") next.settings.theme = "dark";
    } catch {}
    S = next;
  } else {
    S = loadState();
  }
  publishState();
}

export function saveState(next: Ledger = S) {
  if (hostedLedger) {
    try { localStorage.setItem("sok:theme", S.settings.theme); } catch {}
    publishState();
    return;
  }
  if (next !== S) storageBlocked = false;
  S = next;
  try {
    if (storageBlocked) throw new Error();
    localStorage.setItem(STORE_KEY, JSON.stringify(S));
    storageError = false;
  } catch {
    storageError = true;
  }
  publishState();
}
export function nowTime() {
  const d = new Date();
  return (
    String(d.getHours()).padStart(2, "0") +
    ":" +
    String(d.getMinutes()).padStart(2, "0")
  );
}
export function addAudit(action: string, ref: string, detail: string) {
  S.audit.unshift({
    id: "AU-" + S.counters.au++,
    date: localDay(),
    time: nowTime(),
    action,
    ref,
    detail,
  });
}

/* ============ HELPERS & BUSINESS CALCULATIONS ============ */
export const normalize = (v: string) =>
  v
    .replace(/[٠-٩۰-۹]/g, (d) => String(d.charCodeAt(0) % 16))
    .replace(/[,،٫]/g, ".");
export const searchKey = (v: string) =>
  normalize(v).toLowerCase().replace(/\s/g, "").replace(/[إأآ]/g, "ا");
export const money = (n: number) =>
  Number(n || 0).toLocaleString("en-US", { maximumFractionDigits: 2 });

export const carrierById = (id: string) =>
  S.carriers.find((c) => c.id === id) || { id, name: id };
export const farmerById = (id: string) =>
  S.farmers.find((f) => f.id === id) || { id, name: id, origin: "" };
export const customerById = (id: string) =>
  S.customers.find((c) => c.id === id) || { id, name: id, credit: 0 };
export const shipById = (id: string) => S.ships.find((s) => s.id === id);

export const invTotal = (inv: Invoice) =>
  inv.lines.reduce((a, l) => a + lineValue(l), 0);
export const invKg = (inv: Invoice) =>
  inv.lines.reduce((a, l) => a + Number(l.kg), 0);
export const invBags = (inv: Invoice) =>
  inv.lines.reduce((a, l) => a + Number(l.bags), 0);
export const invRem = (inv: Invoice) =>
  Math.max(0, rounded(invTotal(inv) - (Number(inv.paid) || 0)));
export const invStatus = (inv: Invoice) => {
  const rem = invRem(inv);
  if (rem <= 0) return "paid";
  if ((Number(inv.paid) || 0) > 0) return "partial";
  return "unpaid";
};

export const shipRemBags = (s: Shipment) => Math.max(0, s.recv - s.sold);
export const shipGrossSales = (sid: string) =>
  S.invoices.reduce(
    (sum, inv) =>
      sum +
      inv.lines
        .filter((l) => l.shipId === sid)
        .reduce((a, l) => a + lineValue(l), 0),
    0,
  );
export const shipHandoffs = (sid: string) =>
  S.settlements
    .filter((x) => x.shipId === sid && x.type === "handoff")
    .reduce((a, x) => a + x.amount, 0);
export const shipClaims = (sid: string) =>
  S.settlements
    .filter((x) => x.shipId === sid && x.type === "claim")
    .reduce((a, x) => a + x.amount, 0);
export const shipDueRemaining = (sid: string) =>
  Math.max(
    0,
    rounded(shipGrossSales(sid) - shipHandoffs(sid) - shipClaims(sid)),
  );
export const shipStatus = (s: Shipment) => {
  if (shipRemBags(s) > 0) return "active";
  if (shipDueRemaining(s.id) <= 0) return "settled";
  return "ready";
};
export const shipLinesLedger = (sid: string) => {
  const out: {
    invId: string;
    date: string;
    time: string;
    customer: string;
    bags: number;
    kg: number;
    price: number;
    total: number;
    status: string;
  }[] = [];
  S.invoices.forEach((inv) => {
    inv.lines.forEach((l) => {
      if (l.shipId === sid) {
        out.push({
          invId: inv.id,
          date: inv.date,
          time: inv.time,
          customer: customerById(inv.customerId).name,
          bags: l.bags,
          kg: l.kg,
          price: l.price,
          total: lineValue(l),
          status: invStatus(inv),
        });
      }
    });
  });
  return out;
};

export const customerDebt = (cid: string) =>
  S.invoices
    .filter((inv) => inv.customerId === cid)
    .reduce((a, inv) => a + invRem(inv), 0);
export const customerGross = (cid: string) =>
  S.invoices
    .filter((inv) => inv.customerId === cid)
    .reduce((a, inv) => a + invTotal(inv), 0);
export const customerPaid = (cid: string) =>
  S.invoices
    .filter((inv) => inv.customerId === cid)
    .reduce((a, inv) => a + (Number(inv.paid) || 0), 0);

export const totalBagsLeft = () =>
  S.ships.reduce((a, s) => a + shipRemBags(s), 0);
export const activeShips = () =>
  S.ships.filter((s) => shipStatus(s) === "active");
export const readyShips = () =>
  S.ships.filter((s) => shipStatus(s) === "ready");
export const totalPendingSettle = () =>
  readyShips().reduce((a, s) => a + shipDueRemaining(s.id), 0);
export const totalCustomerDebt = () =>
  S.customers.reduce((a, c) => a + customerDebt(c.id), 0);
export const totalCustomerCredit = () =>
  S.customers.reduce((a, c) => a + (c.credit || 0), 0);
export const totalGrossSales = () =>
  S.invoices.reduce((a, inv) => a + invTotal(inv), 0);
export const totalActualCollections = () =>
  S.invoices.reduce((a, inv) => a + (inv.paid || 0), 0) + totalCustomerCredit();
export const totalCarrierHandoffs = () =>
  S.settlements
    .filter((x) => x.type === "handoff")
    .reduce((a, x) => a + x.amount, 0);
export const totalCarrierClaims = () =>
  S.settlements
    .filter((x) => x.type === "claim")
    .reduce((a, x) => a + x.amount, 0);
export const totalAdvancedBeforeCollection = () => {
  // For each shipment, if handoffs exceed collected portion of its invoices, report advance
  let adv = 0;
  S.ships.forEach((s) => {
    const gross = shipGrossSales(s.id);
    if (!gross) return;
    let collectedForShip = 0;
    S.invoices.forEach((inv) => {
      const itot = invTotal(inv);
      if (!itot) return;
      const ratio = Math.min(1, (inv.paid || 0) / itot);
      inv.lines
        .filter((l) => l.shipId === s.id)
        .forEach((l) => {
          collectedForShip += lineValue(l) * ratio;
        });
    });
    const handoff = shipHandoffs(s.id);
    if (handoff > collectedForShip) adv += handoff - collectedForShip;
  });
  return rounded(adv);
};

export const todayInvoices = () =>
  S.invoices.filter((inv) => inv.date === localDay());
export const todaySalesTotal = () =>
  todayInvoices().reduce((a, inv) => a + invTotal(inv), 0);
export const todayKgTotal = () =>
  todayInvoices().reduce((a, inv) => a + invKg(inv), 0);
export const todayReceiptsTotal = () =>
  S.receipts
    .filter((r) => r.date === localDay())
    .reduce((a, r) => a + r.amount, 0);

export const debtors = () =>
  S.customers
    .map((c) => ({ ...c, debt: customerDebt(c.id) }))
    .filter((c) => c.debt > 0)
    .sort((a, b) => b.debt - a.debt);
