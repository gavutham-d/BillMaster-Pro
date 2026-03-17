import { useState, useEffect, createContext, useContext, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";

// ─── API ─────────────────────────────────────────────────────────────────────
const API = axios.create({
  baseURL: import.meta.env?.VITE_API_URL || "http://localhost:5000",
});
API.interceptors.request.use((cfg) => {
  const token = localStorage.getItem("bm_token");
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});
API.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("bm_token");
      window.location.reload();
    }
    return Promise.reject(err);
  }
);

// ─── i18n ─────────────────────────────────────────────────────────────────────
const T = {
  en: {
    appName: "BillMaster Pro", login: "Sign In", logout: "Logout",
    email: "Email", password: "Password", loading: "Loading…",
    dashboard: "Dashboard", inventory: "Inventory", customers: "Customers",
    billing: "Billing", reports: "Reports", settings: "Settings",
    save: "Save", cancel: "Cancel", delete: "Delete", edit: "Edit",
    add: "Add", search: "Search…", actions: "Actions", close: "Close",
    name: "Name", phone: "Phone", address: "Address", status: "Status",
    date: "Date", amount: "Amount", total: "Total", subtotal: "Subtotal",
    tax: "Tax", discount: "Discount", qty: "Qty", unit: "Unit", price: "Price",
    paid: "Paid", unpaid: "Unpaid", partial: "Partial",
    todaySales: "Today's Sales", weeklySales: "Weekly Sales",
    monthlySales: "Monthly Sales", totalProfit: "Total Profit",
    totalInvoices: "Total Invoices", stockValue: "Stock Value",
    lowStock: "Low Stock", expiringSoon: "Expiring Soon",
    addProduct: "Add Product", editProduct: "Edit Product",
    productName: "Product Name", category: "Category",
    purchasePrice: "Purchase Price", sellingPrice: "Selling Price",
    stock: "Stock", barcode: "Barcode", expiryDate: "Expiry Date",
    gstRate: "GST Rate (%)", hsnCode: "HSN Code", description: "Description",
    lowStockThreshold: "Low Stock Alert",
    addCustomer: "Add Customer", editCustomer: "Edit Customer",
    creditLimit: "Credit Limit", creditBalance: "Credit Balance",
    dueAmount: "Due Amount", purchaseHistory: "Purchase History",
    createInvoice: "Create Invoice", invoiceHistory: "Invoice History",
    invoiceNo: "Invoice No.", paymentMode: "Payment Mode",
    gstType: "GST Type", intraState: "Intra-State (CGST+SGST)",
    interState: "Inter-State (IGST)", cash: "Cash", upi: "UPI",
    card: "Card", credit: "Credit", notes: "Notes",
    selectCustomer: "Select Customer", addItem: "Add Item",
    generateInvoice: "Generate Invoice", exportPDF: "Export PDF",
    sendWhatsApp: "Send WhatsApp", printInvoice: "Print",
    payNow: "Record Payment", cgst: "CGST", sgst: "SGST", igst: "IGST",
    exportExcel: "Export Excel", dailyReport: "Daily Report",
    weeklyReport: "Weekly Report", monthlyReport: "Monthly Report",
    annualReport: "Annual Report", productReport: "Product Sales",
    creditReport: "Credit Report", profitReport: "Profit Report",
    businessName: "Business Name", gstNumber: "GST Number",
    panNumber: "PAN Number", currency: "Currency",
    invoicePrefix: "Invoice Prefix", emailSettings: "Email Settings",
    language: "Language", saveSettings: "Save Settings",
    switchLang: "தமிழ்", noData: "No data found",
    confirmDelete: "Are you sure you want to delete this?",
    salesOverview: "Sales Overview", topProducts: "Top Products",
    recentInvoices: "Recent Invoices", alerts: "Alerts",
    revenue: "Revenue", cost: "Cost", profit: "Profit",
    month: "Month", invoices: "Invoices",
  },
  ta: {
    appName: "பில்மாஸ்டர் புரோ", login: "உள்நுழை", logout: "வெளியேறு",
    email: "மின்னஞ்சல்", password: "கடவுச்சொல்", loading: "ஏற்றுகிறது…",
    dashboard: "டாஷ்போர்டு", inventory: "சரக்கு", customers: "வாடிக்கையாளர்கள்",
    billing: "பில்லிங்", reports: "அறிக்கைகள்", settings: "அமைப்புகள்",
    save: "சேமி", cancel: "ரத்து", delete: "நீக்கு", edit: "திருத்து",
    add: "சேர்", search: "தேடு…", actions: "செயல்கள்", close: "மூடு",
    name: "பெயர்", phone: "தொலைபேசி", address: "முகவரி", status: "நிலை",
    date: "தேதி", amount: "தொகை", total: "மொத்தம்", subtotal: "கூட்டுத்தொகை",
    tax: "வரி", discount: "தள்ளுபடி", qty: "அளவு", unit: "அலகு", price: "விலை",
    paid: "செலுத்தப்பட்டது", unpaid: "நிலுவையில்", partial: "பகுதி",
    todaySales: "இன்றைய விற்பனை", weeklySales: "வார விற்பனை",
    monthlySales: "மாத விற்பனை", totalProfit: "மொத்த லாபம்",
    totalInvoices: "மொத்த ரசீதுகள்", stockValue: "சரக்கு மதிப்பு",
    lowStock: "குறைந்த சரக்கு", expiringSoon: "காலாவதியாகும்",
    addProduct: "பொருள் சேர்", editProduct: "பொருள் திருத்து",
    productName: "பொருளின் பெயர்", category: "வகை",
    purchasePrice: "கொள்முதல் விலை", sellingPrice: "விற்பனை விலை",
    stock: "சரக்கு", barcode: "பார்கோட்", expiryDate: "காலாவதி தேதி",
    gstRate: "ஜிஎஸ்டி (%)", hsnCode: "HSN குறியீடு", description: "விளக்கம்",
    lowStockThreshold: "குறைந்த சரக்கு எச்சரிக்கை",
    addCustomer: "வாடிக்கையாளர் சேர்", editCustomer: "வாடிக்கையாளர் திருத்து",
    creditLimit: "கடன் வரம்பு", creditBalance: "கடன் இருப்பு",
    dueAmount: "நிலுவை தொகை", purchaseHistory: "கொள்முதல் வரலாறு",
    createInvoice: "ரசீது உருவாக்கு", invoiceHistory: "ரசீது வரலாறு",
    invoiceNo: "ரசீது எண்.", paymentMode: "கட்டண முறை",
    gstType: "ஜிஎஸ்டி வகை", intraState: "மாநில உள் (CGST+SGST)",
    interState: "மாநிலங்களுக்கிடையில் (IGST)", cash: "பணம்", upi: "UPI",
    card: "அட்டை", credit: "கடன்", notes: "குறிப்புகள்",
    selectCustomer: "வாடிக்கையாளரை தேர்வு", addItem: "பொருள் சேர்",
    generateInvoice: "ரசீது உருவாக்கு", exportPDF: "PDF ஏற்றுமதி",
    sendWhatsApp: "வாட்ஸ்அப் அனுப்பு", printInvoice: "அச்சிடு",
    payNow: "கட்டணம் பதிவு", cgst: "சிஜிஎஸ்டி", sgst: "எஸ்ஜிஎஸ்டி", igst: "ஐஜிஎஸ்டி",
    exportExcel: "எக்செல் ஏற்றுமதி", dailyReport: "தினசரி அறிக்கை",
    weeklyReport: "வார அறிக்கை", monthlyReport: "மாத அறிக்கை",
    annualReport: "ஆண்டு அறிக்கை", productReport: "பொருள் விற்பனை",
    creditReport: "கடன் அறிக்கை", profitReport: "லாப அறிக்கை",
    businessName: "வணிக பெயர்", gstNumber: "ஜிஎஸ்டி எண்",
    panNumber: "PAN எண்", currency: "நாணயம்",
    invoicePrefix: "ரசீது முன்னொட்டு", emailSettings: "மின்னஞ்சல் அமைப்புகள்",
    language: "மொழி", saveSettings: "அமைப்புகளை சேமி",
    switchLang: "English", noData: "தரவு இல்லை",
    confirmDelete: "நீக்க வேண்டுமா?",
    salesOverview: "விற்பனை மேலோட்டம்", topProducts: "சிறந்த பொருட்கள்",
    recentInvoices: "சமீபத்திய ரசீதுகள்", alerts: "எச்சரிக்கைகள்",
    revenue: "வருவாய்", cost: "செலவு", profit: "லாபம்",
    month: "மாதம்", invoices: "ரசீதுகள்",
  },
};

// ─── Context ──────────────────────────────────────────────────────────────────
const Ctx = createContext(null);
const useApp = () => useContext(Ctx);

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fmt = (n) => `₹${Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;
const fmtDate = (d) => d ? new Date(d).toLocaleDateString("en-IN") : "—";
const cls = (...args) => args.filter(Boolean).join(" ");

// ─── Design Tokens ────────────────────────────────────────────────────────────
const STATUS_COLOR = {
  paid: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  unpaid: "bg-red-50 text-red-700 border border-red-200",
  partial: "bg-amber-50 text-amber-700 border border-amber-200",
};

// ─── UI Primitives ────────────────────────────────────────────────────────────
const Spinner = ({ size = 5 }) => (
  <svg className={`animate-spin w-${size} h-${size} text-blue-500`} fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
  </svg>
);

const Badge = ({ children, variant = "slate" }) => {
  const v = {
    slate: "bg-slate-100 text-slate-600",
    blue: "bg-blue-50 text-blue-700",
    green: "bg-emerald-50 text-emerald-700",
    red: "bg-red-50 text-red-700",
    amber: "bg-amber-50 text-amber-700",
    violet: "bg-violet-50 text-violet-700",
  };
  return <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${v[variant]}`}>{children}</span>;
};

const Btn = ({ children, onClick, variant = "primary", size = "md", className = "", disabled, type = "button" }) => {
  const v = {
    primary: "bg-blue-600 hover:bg-blue-700 text-white shadow-sm shadow-blue-200",
    secondary: "bg-white hover:bg-slate-50 text-slate-700 border border-slate-200",
    danger: "bg-white hover:bg-red-50 text-red-600 border border-red-200",
    success: "bg-emerald-600 hover:bg-emerald-700 text-white",
    ghost: "hover:bg-slate-100 text-slate-600",
    whatsapp: "bg-green-500 hover:bg-green-600 text-white",
  };
  const s = { sm: "px-3 py-1.5 text-xs", md: "px-4 py-2 text-sm", lg: "px-5 py-2.5 text-sm" };
  return (
    <button type={type} onClick={onClick} disabled={disabled}
      className={cls("inline-flex items-center gap-1.5 rounded-lg font-semibold transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed", v[variant], s[size], className)}>
      {children}
    </button>
  );
};

const Field = ({ label, children, className = "" }) => (
  <div className={cls("space-y-1.5", className)}>
    {label && <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide">{label}</label>}
    {children}
  </div>
);

const Input = ({ label, value, onChange, type = "text", placeholder, className = "", required, step }) => (
  <Field label={label} className={className}>
    <input type={type} value={value ?? ""} onChange={onChange} placeholder={placeholder} required={required} step={step}
      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent placeholder-slate-400 transition-all" />
  </Field>
);

const Sel = ({ label, value, onChange, options = [], className = "" }) => (
  <Field label={label} className={className}>
    <select value={value ?? ""} onChange={onChange}
      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all">
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  </Field>
);

const Modal = ({ open, onClose, title, children, size = "md" }) => {
  const sizes = { sm: "max-w-md", md: "max-w-lg", lg: "max-w-2xl", xl: "max-w-4xl" };
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
          <motion.div className={cls("relative bg-white rounded-2xl shadow-2xl w-full max-h-[90vh] overflow-y-auto", sizes[size])}
            initial={{ scale: 0.95, opacity: 0, y: 10 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0, y: 10 }}>
            <div className="sticky top-0 bg-white z-10 flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-800">{title}</h2>
              <button onClick={onClose} className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 text-sm transition-colors">✕</button>
            </div>
            <div className="p-6">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

const Card = ({ children, className = "", onClick }) => (
  <div className={cls("bg-white rounded-xl border border-slate-100 shadow-sm", onClick && "cursor-pointer hover:shadow-md transition-shadow", className)} onClick={onClick}>
    {children}
  </div>
);

const EmptyState = ({ icon, text }) => (
  <div className="flex flex-col items-center justify-center py-16 text-slate-400">
    <span className="text-5xl mb-3">{icon}</span>
    <p className="text-sm font-medium">{text}</p>
  </div>
);

const Toast = ({ message, type }) => (
  <motion.div initial={{ x: 320, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 320, opacity: 0 }}
    className={cls("fixed top-4 right-4 z-[999] flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg text-sm font-semibold max-w-xs",
      type === "success" ? "bg-emerald-600 text-white" : "bg-red-600 text-white")}>
    {type === "success" ? "✓" : "✕"} {message}
  </motion.div>
);

// ─── Stat Card ─────────────────────────────────────────────────────────────
const StatCard = ({ icon, label, value, sub, color = "blue" }) => {
  const colors = {
    blue: "from-blue-500 to-blue-600", green: "from-emerald-500 to-emerald-600",
    purple: "from-violet-500 to-violet-600", orange: "from-orange-500 to-orange-600",
    red: "from-red-500 to-red-600", teal: "from-teal-500 to-teal-600",
  };
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1 truncate">{label}</p>
          <p className="text-xl font-bold text-slate-800 truncate">{value}</p>
          {sub && <p className="text-xs text-slate-400 mt-0.5 truncate">{sub}</p>}
        </div>
        <div className={cls("w-11 h-11 flex-shrink-0 rounded-xl bg-gradient-to-br flex items-center justify-center text-xl shadow-sm", colors[color])}>
          {icon}
        </div>
      </div>
    </Card>
  );
};

// ─── Mini Bar Chart ────────────────────────────────────────────────────────
const BarChart = ({ data = [] }) => {
  if (!data.length) return <EmptyState icon="📊" text="No chart data" />;
  const max = Math.max(...data.map((d) => d.sales || 0), 1);
  return (
    <div className="flex items-end gap-1.5 h-36">
      {data.map((d, i) => (
        <div key={i} className="flex-1 flex flex-col items-center gap-1 min-w-0">
          <motion.div initial={{ height: 0 }} animate={{ height: `${(d.sales / max) * 100}%` }}
            transition={{ delay: i * 0.08, duration: 0.5, ease: "easeOut" }}
            className={cls("w-full rounded-t-md", i === data.length - 1 ? "bg-blue-500" : "bg-slate-200")}
            style={{ minHeight: 4 }} title={fmt(d.sales)} />
          <span className="text-[10px] text-slate-400 truncate w-full text-center">{d.month}</span>
        </div>
      ))}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// PAGES
// ─────────────────────────────────────────────────────────────────────────────

// LOGIN
const Login = ({ onLogin }) => {
  const { t } = useApp();
  const [email, setEmail] = useState("admin@store.com");
  const [pass, setPass] = useState("admin123");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const submit = async () => {
    setLoading(true); setErr("");
    try {
      const { data } = await API.post("/api/auth/login", { email, password: pass });
      if (data.success) {
        localStorage.setItem("bm_token", data.token);
        onLogin(data.user);
      } else setErr(data.message);
    } catch (e) {
      setErr(e.response?.data?.message || "Login failed");
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl shadow-xl mb-4 text-3xl">🏪</div>
          <h1 className="text-3xl font-black text-white tracking-tight">{t("appName")}</h1>
          <p className="text-blue-300 text-sm mt-1">Billing & Inventory Management</p>
        </div>
        <Card className="p-7">
          <div className="space-y-4">
            <Input label={t("email")} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@store.com" />
            <Input label={t("password")} type="password" value={pass} onChange={(e) => setPass(e.target.value)} placeholder="••••••••" />
          </div>
          {err && <p className="mt-3 text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">{err}</p>}
          <Btn onClick={submit} disabled={loading} className="w-full mt-5 justify-center" size="lg">
            {loading ? <Spinner size={4} /> : null} {loading ? t("loading") : t("login") + " →"}
          </Btn>
          <p className="mt-4 text-xs text-center text-slate-400">admin@store.com / admin123</p>
        </Card>
      </motion.div>
    </div>
  );
};

// DASHBOARD
const Dashboard = () => {
  const { t, toast } = useApp();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    API.get("/api/reports/dashboard")
      .then((r) => setData(r.data.data))
      .catch(() => toast("Failed to load dashboard", "error"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-24"><Spinner size={8} /></div>;
  if (!data) return <EmptyState icon="📊" text="No data" />;

  const chartData = (data.monthlySeries || []).map((m) => ({
    month: m.month?.slice(5) || m.month,
    sales: parseFloat(m.sales) || 0,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">{t("dashboard")}</h1>
        <p className="text-slate-400 text-sm mt-0.5">{new Date().toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</p>
      </div>

      {(data.lowStockCount > 0 || data.expiringCount > 0) && (
        <div className="flex flex-wrap gap-2">
          {data.lowStockCount > 0 && (
            <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2 text-sm text-amber-700 font-medium">
              ⚠️ {data.lowStockCount} {t("lowStock")} items
            </div>
          )}
          {data.expiringCount > 0 && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-2 text-sm text-red-700 font-medium">
              🔴 {data.expiringCount} {t("expiringSoon")}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon="💰" label={t("todaySales")} value={fmt(data.todaySales)} color="blue" />
        <StatCard icon="📈" label={t("weeklySales")} value={fmt(data.weekSales)} color="green" />
        <StatCard icon="📊" label={t("monthlySales")} value={fmt(data.monthSales)} color="purple" />
        <StatCard icon="💎" label={t("totalProfit")} value={fmt(data.totalProfit)} color="orange" />
        <StatCard icon="🧾" label={t("totalInvoices")} value={data.totalInvoices} color="teal" />
        <StatCard icon="📦" label={t("stockValue")} value={fmt(data.stockValue)} color="blue" />
        <StatCard icon="⚠️" label={t("lowStock")} value={data.lowStockCount} color="red" />
        <StatCard icon="📅" label={t("expiringSoon")} value={data.expiringCount} color="orange" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="p-5">
          <h3 className="font-bold text-slate-700 mb-1 text-sm">{t("salesOverview")}</h3>
          <p className="text-xs text-slate-400 mb-4">Last 6 months</p>
          <BarChart data={chartData} />
        </Card>
        <Card className="p-5">
          <h3 className="font-bold text-slate-700 mb-4 text-sm">{t("topProducts")}</h3>
          {(data.topProducts || []).length === 0
            ? <EmptyState icon="📦" text="No sales yet" />
            : (
              <div className="space-y-3">
                {(data.topProducts || []).map((p, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-center flex-shrink-0">{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-700 truncate">{p.name}</p>
                      <p className="text-xs text-slate-400">{p.sold} sold</p>
                    </div>
                    <span className="text-sm font-bold text-slate-700 flex-shrink-0">{fmt(p.revenue)}</span>
                  </div>
                ))}
              </div>
            )}
        </Card>
      </div>
    </div>
  );
};

// INVENTORY
const Inventory = () => {
  const { t, toast } = useApp();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "", category_id: "", barcode: "", purchase_price: "", selling_price: "",
    stock_qty: "", unit: "pcs", expiry_date: "", gst_rate: "5", hsn_code: "", description: "", low_stock_threshold: "10",
  });

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([
      API.get("/api/products", { params: { search } }),
      API.get("/api/products/categories"),
    ]).then(([p, c]) => {
      setProducts(p.data.data || []);
      setCategories(c.data.data || []);
    }).catch(() => toast("Failed to load products", "error"))
      .finally(() => setLoading(false));
  }, [search]);

  useEffect(() => { load(); }, [load]);

  const openAdd = () => {
    setEditItem(null);
    setForm({ name: "", category_id: categories[0]?.id || "", barcode: "", purchase_price: "", selling_price: "", stock_qty: "", unit: "pcs", expiry_date: "", gst_rate: "5", hsn_code: "", description: "", low_stock_threshold: "10" });
    setModal(true);
  };

  const openEdit = (p) => {
    setEditItem(p);
    setForm({
      name: p.name, category_id: p.category_id, barcode: p.barcode || "", purchase_price: p.purchase_price,
      selling_price: p.selling_price, stock_qty: p.stock_qty, unit: p.unit || "pcs",
      expiry_date: p.expiry_date ? p.expiry_date.split("T")[0] : "", gst_rate: p.gst_rate || "5",
      hsn_code: p.hsn_code || "", description: p.description || "", low_stock_threshold: p.low_stock_threshold || "10",
    });
    setModal(true);
  };

  const save = async () => {
    if (!form.name || !form.category_id) return toast("Name and category are required", "error");
    setSaving(true);
    try {
      if (editItem) {
        await API.put(`/api/products/${editItem.id}`, form);
        toast("Product updated!", "success");
      } else {
        await API.post("/api/products", form);
        toast("Product added!", "success");
      }
      setModal(false); load();
    } catch (e) { toast(e.response?.data?.message || "Save failed", "error"); }
    finally { setSaving(false); }
  };

  const del = async (id) => {
    if (!window.confirm(t("confirmDelete"))) return;
    try { await API.delete(`/api/products/${id}`); toast("Deleted", "success"); load(); }
    catch { toast("Delete failed", "error"); }
  };

  const f = (k) => (e) => setForm((prev) => ({ ...prev, [k]: e.target.value }));
  const catOptions = categories.map((c) => ({ value: c.id, label: c.name }));

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">{t("inventory")}</h1>
          <p className="text-slate-400 text-sm">{products.length} products</p>
        </div>
        <Btn onClick={openAdd}>+ {t("addProduct")}</Btn>
      </div>

      <div className="flex gap-3">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("search")}
          className="flex-1 px-4 py-2 rounded-lg border border-slate-200 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white" />
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Spinner size={8} /></div>
      ) : products.length === 0 ? (
        <EmptyState icon="📦" text={t("noData")} />
      ) : (
        <div className="space-y-2">
          {products.map((p, i) => (
            <motion.div key={p.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
              <Card className="p-4">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-lg flex-shrink-0">📦</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-slate-800 text-sm">{p.name}</span>
                      <Badge variant="slate">{p.category_name}</Badge>
                      {p.stock_qty <= p.low_stock_threshold && <Badge variant="red">⚠️ {t("lowStock")}</Badge>}
                      {p.expiry_date && new Date(p.expiry_date) <= new Date(Date.now() + 30 * 86400000) && <Badge variant="amber">⏳ {t("expiringSoon")}</Badge>}
                    </div>
                    <div className="flex flex-wrap gap-4 mt-1 text-xs text-slate-400">
                      <span>Buy: <strong className="text-slate-600">{fmt(p.purchase_price)}</strong></span>
                      <span>Sell: <strong className="text-emerald-600">{fmt(p.selling_price)}</strong></span>
                      <span>Stock: <strong className={p.stock_qty <= p.low_stock_threshold ? "text-red-500" : "text-slate-700"}>{p.stock_qty} {p.unit}</strong></span>
                      {p.expiry_date && <span>Exp: {fmtDate(p.expiry_date)}</span>}
                      {p.barcode && <span>#{p.barcode}</span>}
                    </div>
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    <Btn size="sm" variant="secondary" onClick={() => openEdit(p)}>{t("edit")}</Btn>
                    <Btn size="sm" variant="danger" onClick={() => del(p.id)}>{t("delete")}</Btn>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title={editItem ? t("editProduct") : t("addProduct")} size="lg">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label={t("productName")} value={form.name} onChange={f("name")} className="sm:col-span-2" required />
          <Sel label={t("category")} value={form.category_id} onChange={f("category_id")} options={catOptions} />
          <Input label={t("barcode")} value={form.barcode} onChange={f("barcode")} />
          <Input label={t("purchasePrice")} type="number" step="0.01" value={form.purchase_price} onChange={f("purchase_price")} />
          <Input label={t("sellingPrice")} type="number" step="0.01" value={form.selling_price} onChange={f("selling_price")} />
          <Input label={t("stock")} type="number" value={form.stock_qty} onChange={f("stock_qty")} />
          <Sel label={t("unit")} value={form.unit} onChange={f("unit")} options={["pcs","kg","g","l","ml","box","pack","dozen"].map(u=>({value:u,label:u}))} />
          <Input label={t("expiryDate")} type="date" value={form.expiry_date} onChange={f("expiry_date")} />
          <Input label={t("gstRate")} type="number" step="0.5" value={form.gst_rate} onChange={f("gst_rate")} />
          <Input label={t("hsnCode")} value={form.hsn_code} onChange={f("hsn_code")} />
          <Input label={t("lowStockThreshold")} type="number" value={form.low_stock_threshold} onChange={f("low_stock_threshold")} />
          <Input label={t("description")} value={form.description} onChange={f("description")} />
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <Btn variant="secondary" onClick={() => setModal(false)}>{t("cancel")}</Btn>
          <Btn onClick={save} disabled={saving}>{saving ? <Spinner size={4} /> : null} {t("save")}</Btn>
        </div>
      </Modal>
    </div>
  );
};

// CUSTOMERS
const Customers = () => {
  const { t, toast } = useApp();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(false);
  const [detail, setDetail] = useState(null);
  const [detailData, setDetailData] = useState(null);
  const [editItem, setEditItem] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", email: "", address: "", credit_limit: "5000" });

  const load = useCallback(() => {
    setLoading(true);
    API.get("/api/customers", { params: { search } })
      .then((r) => setCustomers(r.data.data || []))
      .catch(() => toast("Failed to load customers", "error"))
      .finally(() => setLoading(false));
  }, [search]);

  useEffect(() => { load(); }, [load]);

  const openDetail = async (c) => {
    setDetail(c);
    try {
      const r = await API.get(`/api/customers/${c.id}`);
      setDetailData(r.data.data);
    } catch { setDetailData(c); }
  };

  const openAdd = () => {
    setEditItem(null);
    setForm({ name: "", phone: "", email: "", address: "", credit_limit: "5000" });
    setModal(true);
  };

  const openEdit = (c) => {
    setEditItem(c);
    setForm({ name: c.name, phone: c.phone || "", email: c.email || "", address: c.address || "", credit_limit: c.credit_limit || "5000" });
    setModal(true);
  };

  const save = async () => {
    if (!form.name) return toast("Name is required", "error");
    setSaving(true);
    try {
      if (editItem) {
        await API.put(`/api/customers/${editItem.id}`, form);
        toast("Customer updated!", "success");
      } else {
        await API.post("/api/customers", form);
        toast("Customer added!", "success");
      }
      setModal(false); load();
    } catch (e) { toast(e.response?.data?.message || "Save failed", "error"); }
    finally { setSaving(false); }
  };

  const del = async (id) => {
    if (!window.confirm(t("confirmDelete"))) return;
    try { await API.delete(`/api/customers/${id}`); toast("Deleted", "success"); load(); }
    catch { toast("Delete failed", "error"); }
  };

  const f = (k) => (e) => setForm((prev) => ({ ...prev, [k]: e.target.value }));

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">{t("customers")}</h1>
          <p className="text-slate-400 text-sm">{customers.length} customers</p>
        </div>
        <Btn onClick={openAdd}>+ {t("addCustomer")}</Btn>
      </div>

      <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("search")}
        className="w-full px-4 py-2 rounded-lg border border-slate-200 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white" />

      {loading ? (
        <div className="flex justify-center py-16"><Spinner size={8} /></div>
      ) : customers.length === 0 ? (
        <EmptyState icon="👥" text={t("noData")} />
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {customers.map((c, i) => (
            <motion.div key={c.id} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.04 }}>
              <Card className="p-5 cursor-pointer hover:shadow-md transition-shadow" onClick={() => openDetail(c)}>
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-violet-100 to-blue-100 flex items-center justify-center text-xl font-bold text-violet-600 flex-shrink-0">
                    {c.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-slate-800 truncate">{c.name}</p>
                    {c.phone && <p className="text-xs text-slate-400 mt-0.5">📱 {c.phone}</p>}
                    {c.email && <p className="text-xs text-slate-400">✉️ {c.email}</p>}
                    <div className="flex flex-wrap gap-3 mt-2">
                      <span className="text-xs"><span className="text-slate-400">{t("creditBalance")}: </span><span className={cls("font-bold", parseFloat(c.credit_balance) > 0 ? "text-red-500" : "text-emerald-600")}>{fmt(c.credit_balance)}</span></span>
                      <span className="text-xs"><span className="text-slate-400">{t("creditLimit")}: </span><span className="text-slate-600 font-semibold">{fmt(c.credit_limit)}</span></span>
                    </div>
                  </div>
                  <div className="flex gap-1.5 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                    <Btn size="sm" variant="secondary" onClick={() => openEdit(c)}>{t("edit")}</Btn>
                    <Btn size="sm" variant="danger" onClick={() => del(c.id)}>{t("delete")}</Btn>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      <Modal open={!!detail} onClose={() => { setDetail(null); setDetailData(null); }} title={detail?.name} size="lg">
        {detailData && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-slate-50 rounded-xl"><p className="text-xs text-slate-400">{t("phone")}</p><p className="font-semibold text-slate-700">{detailData.phone || "—"}</p></div>
              <div className="p-3 bg-slate-50 rounded-xl"><p className="text-xs text-slate-400">{t("email")}</p><p className="font-semibold text-slate-700 text-sm truncate">{detailData.email || "—"}</p></div>
              <div className="p-3 bg-red-50 rounded-xl"><p className="text-xs text-red-400">{t("dueAmount")}</p><p className="font-bold text-red-600 text-lg">{fmt(detailData.credit_balance)}</p></div>
              <div className="p-3 bg-blue-50 rounded-xl"><p className="text-xs text-blue-400">{t("creditLimit")}</p><p className="font-bold text-blue-600 text-lg">{fmt(detailData.credit_limit)}</p></div>
            </div>
            {detailData.invoices?.length > 0 && (
              <div>
                <p className="text-sm font-bold text-slate-600 mb-2">{t("purchaseHistory")}</p>
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {detailData.invoices.map((inv) => (
                    <div key={inv.id} className="flex items-center justify-between py-2 px-3 rounded-lg bg-slate-50 text-sm">
                      <span className="text-blue-600 font-semibold">{inv.invoice_number}</span>
                      <span className="text-slate-400 text-xs">{fmtDate(inv.invoice_date)}</span>
                      <span className="font-bold">{fmt(inv.total_amount)}</span>
                      <span className={cls("text-xs px-2 py-0.5 rounded-full font-semibold", STATUS_COLOR[inv.payment_status])}>{t(inv.payment_status)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Add/Edit Modal */}
      <Modal open={modal} onClose={() => setModal(false)} title={editItem ? t("editCustomer") : t("addCustomer")}>
        <div className="space-y-4">
          <Input label={t("name")} value={form.name} onChange={f("name")} required />
          <Input label={t("phone")} value={form.phone} onChange={f("phone")} />
          <Input label={t("email")} type="email" value={form.email} onChange={f("email")} />
          <Input label={t("address")} value={form.address} onChange={f("address")} />
          <Input label={t("creditLimit")} type="number" value={form.credit_limit} onChange={f("credit_limit")} />
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <Btn variant="secondary" onClick={() => setModal(false)}>{t("cancel")}</Btn>
          <Btn onClick={save} disabled={saving}>{saving ? <Spinner size={4} /> : null} {t("save")}</Btn>
        </div>
      </Modal>
    </div>
  );
};

// BILLING
const Billing = () => {
  const { t, toast } = useApp();
  const [view, setView] = useState("history");
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [selectedInv, setSelectedInv] = useState(null);
  const [invDetail, setInvDetail] = useState(null);
  const [payModal, setPayModal] = useState(null);
  const [cart, setCart] = useState([]);
  const [customerId, setCustomerId] = useState("");
  const [gstType, setGstType] = useState("intra");
  const [payMode, setPayMode] = useState("cash");
  const [discount, setDiscount] = useState("0");
  const [notes, setNotes] = useState("");
  const [generating, setGenerating] = useState(false);
  const [payAmount, setPayAmount] = useState("");
  const [payMode2, setPayMode2] = useState("cash");
  const [productSearch, setProductSearch] = useState("");

  const loadInvoices = () => {
    setLoading(true);
    API.get("/api/invoices", { params: { limit: 100 } })
      .then((r) => setInvoices(r.data.data || []))
      .catch(() => toast("Failed to load invoices", "error"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadInvoices();
    API.get("/api/customers").then((r) => setCustomers(r.data.data || []));
    API.get("/api/products").then((r) => setProducts(r.data.data || []));
  }, []);

  const openInvDetail = async (inv) => {
    setSelectedInv(inv);
    try {
      const r = await API.get(`/api/invoices/${inv.id}`);
      setInvDetail(r.data.data);
    } catch { setInvDetail(inv); }
  };

  const addToCart = (prod) => {
    setCart((c) => {
      const ex = c.find((i) => i.id === prod.id);
      if (ex) return c.map((i) => i.id === prod.id ? { ...i, qty: i.qty + 1 } : i);
      return [...c, { ...prod, qty: 1 }];
    });
  };

  const updateQty = (id, qty) => {
    if (qty <= 0) { setCart((c) => c.filter((i) => i.id !== id)); return; }
    setCart((c) => c.map((i) => i.id === id ? { ...i, qty } : i));
  };

  const subtotal = cart.reduce((s, i) => s + parseFloat(i.selling_price) * i.qty, 0);
  const totalTax = cart.reduce((s, i) => s + (parseFloat(i.selling_price) * i.qty * parseFloat(i.gst_rate || 5) / 100), 0);
  const totalAmount = subtotal + totalTax - parseFloat(discount || 0);

  const generateInvoice = async () => {
    if (!customerId || cart.length === 0) return toast("Select customer and add products", "error");
    setGenerating(true);
    try {
      await API.post("/api/invoices", {
        customer_id: parseInt(customerId),
        items: cart.map((i) => ({ product_id: i.id, qty: i.qty })),
        payment_mode: payMode, gst_type: gstType,
        notes, discount: parseFloat(discount || 0),
      });
      toast("Invoice generated!", "success");
      setCart([]); setCustomerId(""); setNotes(""); setDiscount("0");
      setView("history"); loadInvoices();
    } catch (e) { toast(e.response?.data?.message || "Failed to create invoice", "error"); }
    finally { setGenerating(false); }
  };

  const recordPayment = async () => {
    if (!payAmount || parseFloat(payAmount) <= 0) return toast("Enter valid amount", "error");
    try {
      await API.post("/api/payments", { invoice_id: payModal.id, amount: parseFloat(payAmount), payment_mode: payMode2 });
      toast("Payment recorded!", "success");
      setPayModal(null); setPayAmount("");
      loadInvoices();
      if (selectedInv) openInvDetail(selectedInv);
    } catch (e) { toast(e.response?.data?.message || "Payment failed", "error"); }
  };

  const sendWhatsApp = async (inv) => {
  try {
    await API.post(`/api/invoices/${inv.id}/send-whatsapp`);
    toast("WhatsApp sent!", "success");
  } catch (e) { toast(e.response?.data?.message || "WhatsApp failed", "error"); }
};

const sendReminder = async (inv) => {
  if (!inv.customer_id) return toast("No customer linked to this invoice", "error");
  try {
    await API.post(`/api/invoices/${inv.id}/send-reminder`);
    toast("Reminder email sent!", "success");
  } catch (e) { toast(e.response?.data?.message || "Email failed", "error"); }
};
  const filteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(productSearch.toLowerCase()) && p.stock_qty > 0
  );

  const custOptions = [{ value: "", label: `— ${t("selectCustomer")} —` }, ...customers.map((c) => ({ value: c.id, label: c.name }))];
  const payOptions = ["cash", "upi", "card", "credit"].map((m) => ({ value: m, label: t(m) }));

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-bold text-slate-800">{t("billing")}</h1>
        <div className="flex gap-2">
          <Btn variant={view === "history" ? "primary" : "secondary"} onClick={() => setView("history")}>{t("invoiceHistory")}</Btn>
          <Btn variant={view === "create" ? "primary" : "secondary"} onClick={() => setView("create")}>+ {t("createInvoice")}</Btn>
        </div>
      </div>

      {view === "history" && (
        loading ? <div className="flex justify-center py-16"><Spinner size={8} /></div>
        : invoices.length === 0 ? <EmptyState icon="🧾" text={t("noData")} />
        : (
          <div className="space-y-2">
            {invoices.map((inv, i) => (
              <motion.div key={inv.id} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}>
                <Card className="p-4 cursor-pointer hover:shadow-md transition-shadow" onClick={() => openInvDetail(inv)}>
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center flex-shrink-0">
                        <span className="text-blue-600 font-bold text-xs">{inv.invoice_number?.split("-")[1] || "—"}</span>
                      </div>
                      <div>
                        <p className="font-bold text-slate-800 text-sm">{inv.invoice_number}</p>
                        <p className="text-xs text-slate-400">{inv.customer_name} · {fmtDate(inv.invoice_date)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={cls("text-xs px-2.5 py-1 rounded-full font-semibold", STATUS_COLOR[inv.payment_status])}>{t(inv.payment_status)}</span>
                      <span className="font-bold text-slate-800">{fmt(inv.total_amount)}</span>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        )
      )}

      {view === "create" && (
        <div className="grid lg:grid-cols-2 gap-5">
          <Card className="p-5">
            <h3 className="font-bold text-slate-700 mb-3 text-sm">Select Products</h3>
            <input value={productSearch} onChange={(e) => setProductSearch(e.target.value)} placeholder={t("search")}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm mb-3 focus:outline-none focus:ring-2 focus:ring-blue-500" />
            <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
              {filteredProducts.map((p) => (
                <div key={p.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50 cursor-pointer transition-colors" onClick={() => addToCart(p)}>
                  <div>
                    <p className="text-sm font-semibold text-slate-700">{p.name}</p>
                    <p className="text-xs text-slate-400">{t("stock")}: {p.stock_qty} · {fmt(p.selling_price)}</p>
                  </div>
                  <Btn size="sm">+</Btn>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="font-bold text-slate-700 mb-3 text-sm">{t("createInvoice")}</h3>
            <div className="space-y-3 mb-4">
              <Sel label={t("customers")} value={customerId} onChange={(e) => setCustomerId(e.target.value)} options={custOptions} />
              <div className="grid grid-cols-2 gap-3">
                <Sel label={t("gstType")} value={gstType} onChange={(e) => setGstType(e.target.value)} options={[{ value: "intra", label: t("intraState") }, { value: "inter", label: t("interState") }]} />
                <Sel label={t("paymentMode")} value={payMode} onChange={(e) => setPayMode(e.target.value)} options={payOptions} />
              </div>
              <Input label={t("discount")} type="number" step="0.01" value={discount} onChange={(e) => setDiscount(e.target.value)} />
              <Input label={t("notes")} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>

            {cart.length > 0 ? (
              <div className="space-y-1.5 mb-4 max-h-40 overflow-y-auto pr-1">
                {cart.map((item) => (
                  <div key={item.id} className="flex items-center gap-2 p-2 bg-slate-50 rounded-lg">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-slate-700 truncate">{item.name}</p>
                      <p className="text-xs text-slate-400">{fmt(item.selling_price)} × {item.qty}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => updateQty(item.id, item.qty - 1)} className="w-6 h-6 rounded bg-slate-200 text-slate-600 text-sm font-bold hover:bg-slate-300 transition-colors">-</button>
                      <span className="text-xs font-bold w-5 text-center">{item.qty}</span>
                      <button onClick={() => updateQty(item.id, item.qty + 1)} className="w-6 h-6 rounded bg-slate-200 text-slate-600 text-sm font-bold hover:bg-slate-300 transition-colors">+</button>
                    </div>
                    <span className="text-xs font-bold text-slate-700 w-16 text-right">{fmt(item.selling_price * item.qty)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6 text-slate-300 text-sm mb-4">← Select products</div>
            )}

            <div className="border-t border-slate-100 pt-3 space-y-1">
              <div className="flex justify-between text-sm"><span className="text-slate-400">{t("subtotal")}</span><span className="font-semibold">{fmt(subtotal)}</span></div>
              {gstType === "intra" ? (
                <>
                  <div className="flex justify-between text-xs"><span className="text-slate-400">{t("cgst")}</span><span>{fmt(totalTax / 2)}</span></div>
                  <div className="flex justify-between text-xs"><span className="text-slate-400">{t("sgst")}</span><span>{fmt(totalTax / 2)}</span></div>
                </>
              ) : (
                <div className="flex justify-between text-xs"><span className="text-slate-400">{t("igst")}</span><span>{fmt(totalTax)}</span></div>
              )}
              {parseFloat(discount) > 0 && <div className="flex justify-between text-xs"><span className="text-slate-400">{t("discount")}</span><span className="text-red-500">-{fmt(discount)}</span></div>}
              <div className="flex justify-between font-bold text-base border-t border-slate-100 pt-2 mt-1">
                <span>{t("total")}</span><span className="text-blue-600">{fmt(totalAmount)}</span>
              </div>
            </div>

            <div className="flex flex-col gap-2 mt-4">
              <Btn onClick={generateInvoice} className="w-full justify-center" disabled={generating}>
                {generating ? <Spinner size={4} /> : "🧾"} {t("generateInvoice")}
              </Btn>
            </div>
          </Card>
        </div>
      )}

      {/* Invoice Detail */}
      <Modal open={!!selectedInv} onClose={() => { setSelectedInv(null); setInvDetail(null); }} title={`Invoice ${selectedInv?.invoice_number}`} size="lg">
        {invDetail && (
          <div className="space-y-4">
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-xl p-5 text-white">
              <div className="flex justify-between items-start">
                <div><p className="text-blue-200 text-xs">Customer</p><p className="font-bold text-lg">{invDetail.customer_name}</p></div>
                <div className="text-right"><p className="text-3xl font-black">{invDetail.invoice_number}</p><p className="text-blue-200 text-sm">{fmtDate(invDetail.invoice_date)}</p></div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-slate-50 rounded-xl"><p className="text-xs text-slate-400">{t("status")}</p><span className={cls("text-xs px-2 py-0.5 rounded-full font-semibold", STATUS_COLOR[invDetail.payment_status])}>{t(invDetail.payment_status)}</span></div>
              <div className="p-3 bg-slate-50 rounded-xl"><p className="text-xs text-slate-400">{t("paymentMode")}</p><p className="font-semibold text-slate-700 capitalize">{invDetail.payment_mode}</p></div>
              <div className="p-3 bg-slate-50 rounded-xl"><p className="text-xs text-slate-400">{t("tax")}</p><p className="font-semibold">{fmt(invDetail.total_tax)}</p></div>
              <div className="p-3 bg-blue-50 rounded-xl"><p className="text-xs text-blue-400">{t("total")}</p><p className="font-bold text-blue-700 text-xl">{fmt(invDetail.total_amount)}</p></div>
            </div>
            {invDetail.items?.length > 0 && (
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">Items</p>
                <div className="space-y-1">
                  {invDetail.items.map((item, i) => (
                    <div key={i} className="flex justify-between items-center py-1.5 border-b border-slate-50 text-sm">
                      <span className="text-slate-700">{item.product_name}</span>
                      <span className="text-slate-400 text-xs">{item.qty} × {fmt(item.unit_price)}</span>
                      <span className="font-semibold">{fmt(item.total_price)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {invDetail.due_amount > 0 && (
              <div className="p-3 bg-red-50 rounded-xl flex items-center justify-between">
                <span className="text-sm font-semibold text-red-700">{t("dueAmount")}: {fmt(invDetail.due_amount)}</span>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
             <Btn size="sm" onClick={() => { const token = localStorage.getItem("bm_token"); window.open(`${API.defaults.baseURL}/api/invoices/${invDetail.id}/pdf?token=${token}`, "_blank"); }}>📄 {t("exportPDF")}</Btn>
              <Btn size="sm" variant="whatsapp" onClick={() => sendWhatsApp(invDetail)}>📱 {t("sendWhatsApp")}</Btn>
              <Btn size="sm" variant="secondary" onClick={() => sendReminder(invDetail)}>📧 Send Reminder</Btn>
              {invDetail.payment_status !== "paid" && (
                <Btn size="sm" variant="success" onClick={() => { setPayModal(invDetail); setPayAmount(String(invDetail.due_amount)); }}>💳 {t("payNow")}</Btn>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Payment Modal */}
      <Modal open={!!payModal} onClose={() => setPayModal(null)} title={t("payNow")} size="sm">
        <div className="space-y-4">
          <p className="text-sm text-slate-500">Due: <strong className="text-red-600">{fmt(payModal?.due_amount)}</strong></p>
          <Input label={t("amount")} type="number" step="0.01" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} />
          <Sel label={t("paymentMode")} value={payMode2} onChange={(e) => setPayMode2(e.target.value)} options={payOptions} />
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <Btn variant="secondary" onClick={() => setPayModal(null)}>{t("cancel")}</Btn>
          <Btn variant="success" onClick={recordPayment}>✓ {t("save")}</Btn>
        </div>
      </Modal>
    </div>
  );
};

// REPORTS
const Reports = () => {
  const { t, toast } = useApp();
  const [active, setActive] = useState("daily");
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [month, setMonth] = useState(String(new Date().getMonth() + 1));
  const [year, setYear] = useState(String(new Date().getFullYear()));

  const reportTypes = [
    { key: "daily", label: t("dailyReport"), icon: "📅", url: "/api/reports/daily" },
    { key: "weekly", label: t("weeklyReport"), icon: "📆", url: "/api/reports/weekly" },
    { key: "monthly", label: t("monthlyReport"), icon: "📊", url: "/api/reports/monthly" },
    { key: "annual", label: t("annualReport"), icon: "📈", url: "/api/reports/annual" },
    { key: "products", label: t("productReport"), icon: "📦", url: "/api/reports/products" },
    { key: "credit", label: t("creditReport"), icon: "💳", url: "/api/reports/credit" },
    { key: "profit", label: t("profitReport"), icon: "💰", url: "/api/reports/profit" },
  ];

  const loadReport = async (key) => {
    setActive(key); setReportData(null); setLoading(true);
    const rt = reportTypes.find((r) => r.key === key);
    try {
      const params = key === "monthly" ? { month, year } : key === "annual" || key === "profit" ? { year } : {};
      const r = await API.get(rt.url, { params });
      setReportData(r.data);
    } catch { toast("Failed to load report", "error"); }
    finally { setLoading(false); }
  };

  const exportExcel = () => {
    const rt = reportTypes.find((r) => r.key === active);
    const params = new URLSearchParams({ export: "excel", ...(active === "monthly" ? { month, year } : active === "annual" || active === "profit" ? { year } : {}) });
    window.open(`${API.defaults.baseURL}${rt.url}?${params}&token=${localStorage.getItem("bm_token")}`, "_blank");
  };

  useEffect(() => { loadReport("daily"); }, []);

  const summary = reportData?.summary;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-bold text-slate-800">{t("reports")}</h1>
        {reportData && <Btn variant="success" size="sm" onClick={exportExcel}>📥 {t("exportExcel")}</Btn>}
      </div>

      <div className="flex flex-wrap gap-2">
        {reportTypes.map((r) => (
          <button key={r.key} onClick={() => loadReport(r.key)}
            className={cls("flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition-all", active === r.key ? "bg-blue-600 text-white shadow-sm" : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50")}>
            {r.icon} {r.label}
          </button>
        ))}
      </div>

      {(active === "monthly") && (
        <div className="flex gap-3 flex-wrap">
          <Sel value={month} onChange={(e) => setMonth(e.target.value)} options={Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1), label: new Date(0, i).toLocaleString("en-IN", { month: "long" }) }))} />
          <Input type="number" value={year} onChange={(e) => setYear(e.target.value)} />
          <Btn onClick={() => loadReport("monthly")}>Load</Btn>
        </div>
      )}

      {loading ? <div className="flex justify-center py-16"><Spinner size={8} /></div>
        : reportData && (
          <div className="space-y-4">
            {summary && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard icon="💰" label="Total Sales" value={fmt(summary.totalSales)} color="blue" />
                <StatCard icon="📋" label="Invoices" value={summary.totalInvoices} color="green" />
                <StatCard icon="🧾" label="Tax Collected" value={fmt(summary.totalTax)} color="purple" />
                <StatCard icon="✅" label="Paid" value={summary.paidCount} sub={`${summary.unpaidCount} unpaid`} color="teal" />
              </div>
            )}
            {reportData.data?.length > 0 && (
              <Card className="p-0 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 border-b border-slate-100">
                      <tr>
                        {Object.keys(reportData.data[0]).slice(0, 8).map((k) => (
                          <th key={k} className="px-4 py-3 text-left text-xs font-bold text-slate-400 uppercase tracking-wide whitespace-nowrap">{k.replace(/_/g, " ")}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {reportData.data.map((row, i) => (
                        <tr key={i} className="hover:bg-slate-50 transition-colors">
                          {Object.values(row).slice(0, 8).map((val, j) => (
                            <td key={j} className="px-4 py-3 text-slate-700 whitespace-nowrap">
                              {typeof val === "number" && j > 1 ? fmt(val) : String(val ?? "—")}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}
            {!reportData.data?.length && <EmptyState icon="📊" text={t("noData")} />}
          </div>
        )}
    </div>
  );
};

// SETTINGS
const Settings = () => {
  const { t, toast } = useApp();
  const [form, setForm] = useState({ name: "", address: "", phone: "", email: "", gst_number: "", pan_number: "", cgst_rate: "2.5", sgst_rate: "2.5", igst_rate: "5", currency: "INR", invoice_prefix: "INV" });
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState([]);
  const [newCat, setNewCat] = useState("");
  const [addingCat, setAddingCat] = useState(false);

  useEffect(() => {
    API.get("/api/settings").then((r) => { if (r.data.data) setForm((f) => ({ ...f, ...r.data.data })); });
    API.get("/api/settings/categories").then((r) => setCategories(r.data.data || []));
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      await API.put("/api/settings", form);
      toast("Settings saved!", "success");
    } catch (e) { toast(e.response?.data?.message || "Save failed", "error"); }
    finally { setSaving(false); }
  };

  const addCategory = async () => {
    if (!newCat.trim()) return;
    setAddingCat(true);
    try {
      await API.post("/api/settings/categories", { name: newCat.trim() });
      toast("Category added!", "success");
      setNewCat("");
      const r = await API.get("/api/settings/categories");
      setCategories(r.data.data || []);
    } catch (e) { toast(e.response?.data?.message || "Failed", "error"); }
    finally { setAddingCat(false); }
  };

  const f = (k) => (e) => setForm((prev) => ({ ...prev, [k]: e.target.value }));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">{t("settings")}</h1>

      <Card className="p-6">
        <h3 className="font-bold text-slate-700 mb-4">🏪 {t("businessName")}</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <Input label={t("businessName")} value={form.name} onChange={f("name")} />
          <Input label={t("phone")} value={form.phone} onChange={f("phone")} />
          <Input label={t("email")} type="email" value={form.email} onChange={f("email")} />
          <Input label={t("gstNumber")} value={form.gst_number} onChange={f("gst_number")} />
          <Input label={t("panNumber")} value={form.pan_number} onChange={f("pan_number")} />
          <Input label={t("invoicePrefix")} value={form.invoice_prefix} onChange={f("invoice_prefix")} />
          <Input label={t("address")} value={form.address} onChange={f("address")} className="sm:col-span-2" />
        </div>
      </Card>

      <Card className="p-6">
        <h3 className="font-bold text-slate-700 mb-4">📋 GST Settings</h3>
        <div className="grid sm:grid-cols-3 gap-4">
          <Input label="CGST (%)" type="number" step="0.5" value={form.cgst_rate} onChange={f("cgst_rate")} />
          <Input label="SGST (%)" type="number" step="0.5" value={form.sgst_rate} onChange={f("sgst_rate")} />
          <Input label="IGST (%)" type="number" step="0.5" value={form.igst_rate} onChange={f("igst_rate")} />
        </div>
      </Card>

      <Card className="p-6">
        <h3 className="font-bold text-slate-700 mb-4">📁 Product Categories</h3>
        <div className="flex flex-wrap gap-2 mb-4">
          {categories.map((c) => <Badge key={c.id} variant="blue">{c.name}</Badge>)}
        </div>
        <div className="flex gap-3">
          <input value={newCat} onChange={(e) => setNewCat(e.target.value)} placeholder="New category name"
            className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          <Btn onClick={addCategory} disabled={addingCat}>{addingCat ? <Spinner size={4} /> : null} {t("add")}</Btn>
        </div>
      </Card>

      <div className="flex justify-end">
        <Btn onClick={save} disabled={saving} size="lg">
          {saving ? <Spinner size={4} /> : null} {t("saveSettings")}
        </Btn>
      </div>
    </div>
  );
};

// ─── LAYOUT ───────────────────────────────────────────────────────────────────
const Layout = ({ children, page, setPage, user, onLogout }) => {
  const { t, lang, setLang } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const nav = [
    { id: "dashboard", icon: "📊", label: t("dashboard") },
    { id: "inventory", icon: "📦", label: t("inventory") },
    { id: "customers", icon: "👥", label: t("customers") },
    { id: "billing", icon: "🧾", label: t("billing") },
    { id: "reports", icon: "📈", label: t("reports") },
    { id: "settings", icon: "⚙️", label: t("settings") },
  ];

  const SidebarContent = () => (
    <div className="flex flex-col h-full p-4">
      <div className="flex items-center gap-3 px-2 py-3 mb-6">
        <div className="w-9 h-9 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center text-lg shadow flex-shrink-0">🏪</div>
        <div>
          <p className="font-black text-slate-800 text-sm leading-tight">BillMaster</p>
          <p className="text-xs text-slate-400">Pro Edition</p>
        </div>
      </div>
      <nav className="space-y-0.5 flex-1">
        {nav.map((item) => (
          <button key={item.id} onClick={() => { setPage(item.id); setSidebarOpen(false); }}
            className={cls("w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all", page === item.id ? "bg-blue-600 text-white shadow-sm" : "text-slate-600 hover:bg-slate-50")}>
            <span className="text-base">{item.icon}</span>
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
      <div className="mt-4 pt-4 border-t border-slate-100">
        <div className="flex items-center gap-3 px-2">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-400 to-blue-500 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">{user.name.charAt(0)}</div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-slate-700 truncate">{user.name}</p>
            <p className="text-xs text-slate-400 capitalize">{user.role}</p>
          </div>
          <button onClick={onLogout} className="text-slate-300 hover:text-red-400 transition-colors text-sm" title={t("logout")}>↩</button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <div className="hidden lg:block w-56 bg-white border-r border-slate-100 fixed top-0 left-0 h-full z-30 shadow-sm">
        <SidebarContent />
      </div>
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div className="fixed inset-0 bg-black/40 z-40 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSidebarOpen(false)} />
            <motion.div className="fixed top-0 left-0 h-full w-60 bg-white z-50 lg:hidden shadow-2xl" initial={{ x: -240 }} animate={{ x: 0 }} exit={{ x: -240 }} transition={{ type: "spring", damping: 25, stiffness: 300 }}>
              <SidebarContent />
            </motion.div>
          </>
        )}
      </AnimatePresence>
      <div className="flex-1 lg:ml-56 min-w-0">
        <div className="sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-slate-100 px-4 py-3 flex items-center gap-3">
          <button onClick={() => setSidebarOpen(true)} className="lg:hidden w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600 hover:bg-slate-200 transition-colors flex-shrink-0">☰</button>
          <p className="font-bold text-slate-800 text-sm flex-1 truncate">{nav.find((n) => n.id === page)?.label}</p>
          <button onClick={() => setLang(lang === "en" ? "ta" : "en")}
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-xs font-semibold text-slate-600 transition-colors flex-shrink-0">
            {t("switchLang")}
          </button>
        </div>
        <div className="p-4 lg:p-6">
          <AnimatePresence mode="wait">
            <motion.div key={page} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.15 }}>
              {children}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

// ─── ROOT ─────────────────────────────────────────────────────────────────────
export default function App() {
  const [user, setUser] = useState(() => {
    const token = localStorage.getItem("bm_token");
    if (!token) return null;
    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      if (payload.exp * 1000 < Date.now()) { localStorage.removeItem("bm_token"); return null; }
      return payload;
    } catch { return null; }
  });
  const [page, setPage] = useState("dashboard");
  const [lang, setLang] = useState("en");
  const [toast, setToastState] = useState(null);

  const t = (key) => T[lang]?.[key] ?? T.en?.[key] ?? key;
  const showToast = useCallback((message, type = "success") => {
    setToastState({ message, type, id: Date.now() });
    setTimeout(() => setToastState(null), 3200);
  }, []);

  const pages = {
    dashboard: <Dashboard />,
    inventory: <Inventory />,
    customers: <Customers />,
    billing: <Billing />,
    reports: <Reports />,
    settings: <Settings />,
  };

  return (
    <Ctx.Provider value={{ t, lang, setLang, toast: showToast }}>
      {!user ? (
        <Login onLogin={(u) => setUser(u)} />
      ) : (
        <Layout page={page} setPage={setPage} user={user} onLogout={() => { localStorage.removeItem("bm_token"); setUser(null); }}>
          {pages[page] || <Dashboard />}
        </Layout>
      )}
      <AnimatePresence>
        {toast && <Toast key={toast.id} message={toast.message} type={toast.type} />}
      </AnimatePresence>
    </Ctx.Provider>
  );
}