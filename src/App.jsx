import { useState, useEffect } from "react";
import "./App.css";
import Login from "./Login";
import { supabase } from "./supabase";

const menu = [
  ["Inicio", "⌂"],
  ["Inventario", "▦"],
  ["Ventas", "🛍"],
  ["Pedidos", "📋"],
  ["Clientes", "♙"],
  ["Proveedores", "🏪"],
  ["Gastos", "💳"],
  ["Reportes", "📊"],
  ["Usuarios", "♧"],
];

const EXPENSE_CATEGORIES = [
  "Materia prima",
  "Fabricación",
  "Empaque",
  "Envíos",
  "Publicidad",
  "Operativo",
  "Otro",
];

const PAYMENT_SOURCES = [
  { value: "capital", label: "Capital LABODY" },
  { value: "propia", label: "Aporte adicional" },
];

const ORDER_STATUSES = [
  "Apartado / Por pagar",
  "Pagado / Por preparar",
  "En camino / Courier",
  "Entregado",
  "Cancelado",
];

const DELIVERY_TYPES = ["Envío / Courier", "Entrega personal"];

const EXACT_SIZE_TOKENS = new Set([
  "XXS",
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
  "UNICA",
  "ÚNICA",
]);

const MODEL_PRIORITY = [
  "DUA",
  "SARA",
  "IVO",
  "MIA",
  "ALMA",
  "LUCI",
  "ZOE",
  "LOLA",
  "MONI",
];

const NON_MODEL_WORDS = new Set([
  "BODY",
  "BODYS",
  "BLUSA",
  "BLUSAS",
  "ROPA",
  "CALZADO",
  "ACCESORIOS",
  "NEGRO",
  "BLANCO",
  "AMARILLO",
  "ROJO",
  "AZUL",
  "VERDE",
  "ROSADO",
  "MORADO",
  "PURPURA",
  "PÚRPURA",
  "CELESTE",
  "CAFE",
  "CAFÉ",
  "CAFE OSCURO",
  "CAFÉ OSCURO",
  "BEIGE",
  "GRIS",
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
]);

const SIZE_PRIORITY = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "UNICA", "ÚNICA"];

const LOCAL_TASKS_KEY = "labody_home_tasks_v1";
const LOCAL_CAPITAL_BASE_KEY = "labody_capital_base_v1";

const compactSelectStyle = {
  width: "100%",
  fontSize: "14px",
  padding: "9px 12px",
  height: "40px",
  borderRadius: "8px",
  border: "1px solid #d2dac7",
  background: "#ffffff",
  color: "#2b3322",
};

const emptyProductForm = {
  name: "",
  model: "",
  category: "Ropa",
  size: "M",
  color: "",
  stock: 1,
  cost: 0,
  price: 0,
  image_url: "",
};

const emptySaleItemForm = {
  productId: "",
  quantity: 1,
  unitPrice: 0,
  discount: 0,
};

const emptySaleForm = {
  customerName: "",
  customerPhone: "",
  customerCity: "",
  saleDiscount: 0,
  sendToOrders: true,
  orderStatus: "Apartado / Por pagar",
  deliveryType: "Envío / Courier",
  trackingNote: "",
};

const emptyOrderForm = {
  productId: "",
  customerName: "",
  customerPhone: "",
  customerCity: "",
  productName: "",
  quantity: 1,
  unitPrice: 0,
  total: 0,
  status: "Apartado / Por pagar",
  deliveryType: "Envío / Courier",
  trackingNote: "",
};

const emptyCustomerForm = {
  fullName: "",
  phone: "",
  email: "",
  city: "",
  notes: "",
};

const emptySupplierForm = {
  name: "",
  contactName: "",
  phone: "",
  email: "",
  category: "Materia prima",
};

const emptyExpenseForm = {
  concept: "",
  description: "",
  category: "Materia prima",
  paymentSource: "capital",
  amount: 0,
  expenseDate: new Date().toISOString().slice(0, 10),
  productId: "",
  quantity: 1,
  unitCost: 0,
  addStock: false,
};

const actionBtnStyle = {
  edit: {
    background: "#edf1e6",
    color: "#435332",
    border: "1px solid #d2dac7",
    padding: "6px 10px",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "600",
    marginRight: "6px",
  },
  del: {
    background: "#fbeaea",
    color: "#a33b3b",
    border: "1px solid #f0c8c8",
    padding: "6px 10px",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "600",
  },
};

function buildWhatsAppUrl(rawPhone) {
  const digits = String(rawPhone || "").replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("593")) return `https://wa.me/${digits}`;
  if (digits.startsWith("0") && digits.length === 10) {
    return `https://wa.me/593${digits.slice(1)}`;
  }
  if (digits.length === 9 && digits.startsWith("9")) {
    return `https://wa.me/593${digits}`;
  }
  return `https://wa.me/${digits}`;
}

function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDaysToDateString(days) {
  const dt = new Date();
  dt.setDate(dt.getDate() + Number(days || 0));
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseDateOnly(rawDate) {
  if (!rawDate) return null;
  const str = String(rawDate).trim();
  const m = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) {
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }
  const dt = new Date(str);
  if (Number.isNaN(dt.getTime())) return null;
  return new Date(dt.getFullYear(), dt.getMonth(), dt.getDate());
}

function formatDeadlineShort(rawDate) {
  const dt = parseDateOnly(rawDate);
  if (!dt) return "";
  const text = dt.toLocaleDateString("es-EC", {
    day: "numeric",
    month: "short",
  });
  return text.replace(/\./g, "");
}

function getDeadlineBadge(rawDate) {
  const dt = parseDateOnly(rawDate);
  if (!dt) return { label: "Sin fecha", tone: "neutral" };
  const today = parseDateOnly(getTodayDateString());
  const diffDays = Math.round((dt - today) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return { label: "Vencida", tone: "overdue" };
  if (diffDays === 0) return { label: "Hoy", tone: "today" };
  if (diffDays === 1) return { label: "Mañana", tone: "soon" };
  return { label: formatDeadlineShort(rawDate), tone: "normal" };
}

function readLocalTasks() {
  try {
    const raw = window.localStorage.getItem(LOCAL_TASKS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalTasks(list) {
  try {
    window.localStorage.setItem(LOCAL_TASKS_KEY, JSON.stringify(list));
  } catch {
    // Ignorar errores de almacenamiento local
  }
}

function readCapitalBase() {
  try {
    const raw = window.localStorage.getItem(LOCAL_CAPITAL_BASE_KEY);
    if (raw === null || raw === "") return 105;
    const val = Number(raw);
    return Number.isFinite(val) ? val : 105;
  } catch {
    return 105;
  }
}

function saveCapitalBase(val) {
  try {
    window.localStorage.setItem(LOCAL_CAPITAL_BASE_KEY, String(Number(val) || 0));
  } catch {
    // Ignorar
  }
}

function isKnownGarmentWord(val) {
  const upper = String(val || "")
    .trim()
    .replace(/\s+/g, " ")
    .toUpperCase();
  return [
    "BODY",
    "BODYS",
    "BLUSA",
    "BLUSAS",
    "ROPA",
    "CALZADO",
    "ACCESORIOS",
    "PRENDA",
  ].includes(upper);
}

function isValidModelName(val) {
  const upper = String(val || "")
    .trim()
    .replace(/\s+/g, " ")
    .toUpperCase();
  if (!upper || upper.length < 2) return false;
  if (NON_MODEL_WORDS.has(upper)) return false;
  if (/^\d+(\.\d+)?$/.test(upper)) return false;
  return true;
}

function normalizeModelValue(rawModel) {
  const cleaned = String(rawModel || "")
    .trim()
    .replace(/\s+/g, " ");
  if (!cleaned) return "";
  const upper = cleaned.toUpperCase();
  if (!isValidModelName(upper)) return "";
  const priorityMatch = MODEL_PRIORITY.find((m) => m.toUpperCase() === upper);
  return priorityMatch || upper;
}

function resolveModelAndGarment(p) {
  if (!p) return { model: "Producto", garment: "Body" };

  const rawModel = String(p.model ?? p.modelo ?? "")
    .trim()
    .replace(/\s+/g, " ");
  const rawName = String(p.name || "")
    .trim()
    .replace(/\s+/g, " ");

  const modelIsGarment = isKnownGarmentWord(rawModel);
  const nameIsGarment = isKnownGarmentWord(rawName);
  const nameIsValidModel = isValidModelName(rawName);
  const modelIsValidModel = isValidModelName(rawModel);

  let model = "";
  let garment = "";

  if (modelIsValidModel && !modelIsGarment) {
    model = normalizeModelValue(rawModel);
    if (nameIsGarment) {
      garment = rawName;
    } else if (
      rawName &&
      !nameIsValidModel &&
      rawName.toUpperCase() !== model.toUpperCase()
    ) {
      garment = rawName;
    } else {
      garment = p.category === "Ropa" || !p.category ? "Body" : p.category;
    }
  } else if (nameIsValidModel && !nameIsGarment) {
    model = normalizeModelValue(rawName);
    if (modelIsGarment) {
      garment = rawModel;
    } else if (
      rawModel &&
      !modelIsValidModel &&
      rawModel.toUpperCase() !== model.toUpperCase()
    ) {
      garment = rawModel;
    } else {
      garment = p.category === "Ropa" || !p.category ? "Body" : p.category;
    }
  } else {
    model = normalizeModelValue(rawModel) || rawModel || rawName || "Producto";
    const candidateGarment = nameIsGarment
      ? rawName
      : modelIsGarment
        ? rawModel
        : rawName && rawName.toUpperCase() !== model.toUpperCase()
          ? rawName
          : "";

    garment =
      candidateGarment &&
      candidateGarment.toUpperCase() !== model.toUpperCase()
        ? candidateGarment
        : p.category === "Ropa" || !p.category
          ? "Body"
          : p.category;
  }

  if (garment.toUpperCase() === model.toUpperCase()) {
    garment = "Body";
  }

  return {
    model: model || "Producto",
    garment: garment || "Body",
  };
}

function getProductModel(p) {
  if (!p) return "";
  const { model } = resolveModelAndGarment(p);
  return model === "Producto" ? "" : model;
}

function getAvailableModels(productsList = []) {
  const seen = new Set();
  const result = [];

  for (const baseModel of MODEL_PRIORITY) {
    const norm = normalizeModelValue(baseModel);
    if (norm && !seen.has(norm.toUpperCase())) {
      seen.add(norm.toUpperCase());
      result.push(norm);
    }
  }

  for (const p of productsList) {
    const raw = getProductModel(p);
    if (!raw) continue;
    const norm = normalizeModelValue(raw);
    if (norm && !seen.has(norm.toUpperCase())) {
      seen.add(norm.toUpperCase());
      result.push(norm);
    }
  }

  return result;
}

function getModelRank(modelName) {
  const normalized = String(modelName || "")
    .trim()
    .toUpperCase();
  if (!normalized) return MODEL_PRIORITY.length + 1;
  const idx = MODEL_PRIORITY.indexOf(normalized);
  return idx !== -1 ? idx : MODEL_PRIORITY.length;
}

function getSizeRank(sizeName) {
  const normalized = String(sizeName || "")
    .trim()
    .toUpperCase();
  const idx = SIZE_PRIORITY.indexOf(normalized);
  return idx !== -1 ? idx : SIZE_PRIORITY.length;
}

function sortProductsByModelAndSize(list = []) {
  return [...list].sort((a, b) => {
    const modelA = getProductModel(a).toUpperCase();
    const modelB = getProductModel(b).toUpperCase();
    const rankA = getModelRank(modelA);
    const rankB = getModelRank(modelB);

    if (rankA !== rankB) return rankA - rankB;
    if (modelA !== modelB) return modelA.localeCompare(modelB, "es");

    const nameA = String(a.name || "").trim();
    const nameB = String(b.name || "").trim();
    if (nameA !== nameB) return nameA.localeCompare(nameB, "es");

    const sizeA = String(a.size || "").trim();
    const sizeB = String(b.size || "").trim();
    const sizeRankA = getSizeRank(sizeA);
    const sizeRankB = getSizeRank(sizeB);
    if (sizeRankA !== sizeRankB) return sizeRankA - sizeRankB;
    if (sizeA !== sizeB) return sizeA.localeCompare(sizeB, "es");

    const colorA = String(a.color || "").trim();
    const colorB = String(b.color || "").trim();
    if (colorA !== colorB) return colorA.localeCompare(colorB, "es");

    return Number(a.id || 0) - Number(b.id || 0);
  });
}

function matchesQuickSearch(p, searchText) {
  const terms = String(searchText || "")
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  if (terms.length === 0) return true;

  const { model, garment } = resolveModelAndGarment(p);
  const sizeUpper = String(p.size || "").trim().toUpperCase();
  const haystack = [model, garment, p.name, p.size, p.color, p.category]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return terms.every((t) => {
    const upperTerm = t.toUpperCase();
    if (EXACT_SIZE_TOKENS.has(upperTerm)) {
      return sizeUpper === upperTerm;
    }
    return haystack.includes(t);
  });
}

function formatProductOptionText(p) {
  if (!p) return "Producto";
  const { model, garment } = resolveModelAndGarment(p);
  const showGarment =
    garment &&
    garment.trim().toLowerCase() !== "body" &&
    garment.trim().toLowerCase() !== model.trim().toLowerCase();
  const garmentStr = showGarment ? ` (${garment})` : "";
  const variant = [p.size, p.color].filter(Boolean).join(" · ");
  const variantStr = variant ? ` [${variant}]` : "";
  return `${model}${garmentStr}${variantStr} — $${Number(p.price || 0).toFixed(2)} | Stock: ${Number(p.stock || 0)}`;
}

function formatProductLabel(p) {
  if (!p) return "Producto";
  const { model, garment } = resolveModelAndGarment(p);
  const showGarment =
    garment &&
    garment.trim().toLowerCase() !== "body" &&
    garment.trim().toLowerCase() !== model.trim().toLowerCase();
  const garmentNote = showGarment ? ` · ${garment}` : "";
  const variant = [p.size, p.color].filter(Boolean).join(" · ");
  const variantPart = variant ? ` (${variant})` : "";
  return `${model}${garmentNote}${variantPart}`;
}

function formatProductShortTitle(p) {
  return resolveModelAndGarment(p).model;
}

function formatCompactSaleItemLabel(rawName) {
  return cleanLegacyModelPrefix(rawName || "Producto")
    .replace(/\s*·\s*Body\b/gi, "")
    .replace(/\s*\(Body\)\s*/gi, " ")
    .replace(/\s*\//g, " ·")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function normalizeCustomerRecord(row, fallbackName = "") {
  if (!row) return row;
  const resolvedName = row.full_name || row.name || fallbackName || "";
  return {
    ...row,
    full_name: resolvedName,
    name: row.name || resolvedName,
  };
}

function getExpenseLabel(g) {
  if (!g) return "Gasto";
  return String(g.concept || g.description || "Gasto").trim();
}

function isProductionCategory(category) {
  const norm = String(category || "")
    .trim()
    .toLowerCase();
  return (
    norm === "materia prima" ||
    norm === "fabricación" ||
    norm === "fabricacion" ||
    norm === "mano de obra"
  );
}

function parseExpenseMeta(rawNotesOrDesc) {
  if (typeof rawNotesOrDesc !== "string") return null;
  const match = rawNotesOrDesc.match(/\[META:(\{.*\})\]$/);
  if (!match) return null;
  try {
    return JSON.parse(match[1]);
  } catch {
    return null;
  }
}

function stripExpenseMeta(text) {
  if (!text) return "";
  return String(text)
    .replace(/\s*\[META:\{.*\}\]\s*$/, "")
    .trim();
}

async function writeWithFallbackColumns(table, payload, id = null) {
  const workingPayload = { ...payload };
  let removedCols = [];

  for (let attempt = 0; attempt < 12; attempt++) {
    const query = id
      ? supabase.from(table).update(workingPayload).eq("id", id).select().single()
      : supabase.from(table).insert([workingPayload]).select().single();

    const { data, error } = await query;
    if (!error) {
      return { data, removedCols };
    }

    const msg = String(error.message || "");
    const match =
      msg.match(/Could not find the '([^']+)' column/i) ||
      msg.match(/column "([^"]+)" of relation/i);

    if (match && match[1] && match[1] in workingPayload) {
      removedCols.push(match[1]);
      delete workingPayload[match[1]];
      continue;
    }

    throw error;
  }

  throw new Error(`No se pudo guardar en ${table}`);
}

function getMonthKey(rawDate) {
  if (!rawDate) return null;
  const parsed = new Date(rawDate);
  if (!Number.isNaN(parsed.getTime())) {
    const year = parsed.getFullYear();
    const month = String(parsed.getMonth() + 1).padStart(2, "0");
    return `${year}-${month}`;
  }
  const match = String(rawDate).match(/^(\d{4}-\d{2})/);
  return match ? match[1] : null;
}

function getCurrentMonthKey() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

function formatMonthLabel(monthKey) {
  if (!monthKey || !/^\d{4}-\d{2}$/.test(monthKey)) return "Sin fecha";
  const [year, month] = monthKey.split("-");
  const date = new Date(Number(year), Number(month) - 1, 1);
  const formatted = date.toLocaleDateString("es-EC", {
    month: "long",
    year: "numeric",
  });
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

function calculateItemTotal(quantity, unitPrice, discount) {
  const gross = (Number(quantity) || 0) * (Number(unitPrice) || 0);
  const disc = Math.max(0, Number(discount) || 0);
  return Math.max(0, gross - disc);
}

function serializeSaleItems(items) {
  return JSON.stringify(
    (items || []).map((it) => ({
      product_id: it.productId,
      product_name: it.productName,
      quantity: Number(it.quantity) || 0,
      unit_price: Number(it.unitPrice) || 0,
      discount: Math.max(0, Number(it.discount) || 0),
    }))
  );
}

function parseSaleItems(rawProductName) {
  if (typeof rawProductName !== "string") return null;
  const trimmed = rawProductName.trim();
  if (!trimmed.startsWith("[")) return null;
  try {
    const parsed = JSON.parse(trimmed);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

function formatSaleItemsForOrder(rawProductName) {
  const parsed = parseSaleItems(rawProductName);
  if (!parsed) return formatCompactSaleItemLabel(rawProductName || "Producto");
  return parsed
    .map((it) => `${formatCompactSaleItemLabel(it.product_name)} x${it.quantity}`)
    .join(", ");
}

function cleanLegacyModelPrefix(text) {
  if (typeof text !== "string") return text;
  return text
    .replace(/\s*·?\s*Mod(?:elo)?\.?:\s*/gi, " — ")
    .replace(/\s*·\s*Mod(?:elo)?\.?\s+/gi, " — ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function resolveProductFromCatalog(
  productsCatalog,
  productId,
  productName = ""
) {
  if (productId != null && String(productId).trim() !== "") {
    const byId = productsCatalog.find(
      (p) => String(p.id) === String(productId)
    );
    if (byId) return byId;
  }

  const cleanTarget = cleanLegacyModelPrefix(String(productName || ""))
    .toLowerCase()
    .trim();
  if (!cleanTarget) return null;

  const exactLabelMatch = productsCatalog.find(
    (p) => formatProductLabel(p).toLowerCase().trim() === cleanTarget
  );
  if (exactLabelMatch) return exactLabelMatch;

  return (
    productsCatalog.find((p) => {
      const n = String(p.name || "").toLowerCase().trim();
      const m = getProductModel(p).toLowerCase().trim();
      return (
        (m && cleanTarget.includes(m)) ||
        (n && cleanTarget.includes(n)) ||
        cleanTarget.startsWith(n)
      );
    }) || null
  );
}

function getSaleManufacturingCost(saleObj, productsCatalog = []) {
  if (!saleObj) return 0;
  const parsedItems = parseSaleItems(saleObj.product_name);

  if (parsedItems) {
    return parsedItems.reduce((sum, it) => {
      const qty = Number(it.quantity) || 0;
      const prod = resolveProductFromCatalog(
        productsCatalog,
        it.product_id,
        it.product_name
      );
      const unitCost = prod ? Number(prod.cost) || 0 : 0;
      return sum + qty * unitCost;
    }, 0);
  }

  const qty = Number(saleObj.quantity) || 0;
  const prod = resolveProductFromCatalog(
    productsCatalog,
    saleObj.product_id,
    saleObj.product_name
  );
  const unitCost = prod ? Number(prod.cost) || 0 : 0;
  return qty * unitCost;
}

function splitProductTitleAndVariant(rawName) {
  const clean = formatCompactSaleItemLabel(rawName || "Producto");
  const match = clean.match(/^(.*?)\s*(\([^)]+\))\s*$/);
  if (match && match[1]) {
    return {
      title: match[1].trim(),
      variant: match[2].trim(),
    };
  }
  return { title: clean, variant: "" };
}

function buildSaleDisplayRows(sale, productsCatalog = []) {
  const qty = Number(sale.quantity) || 0;
  const unitPrice = Number(sale.unit_price) || 0;
  const total = Number(sale.total) || 0;
  const parsedItems = parseSaleItems(sale.product_name);

  function enrichNameWithModel(name, productId) {
    const baseName = formatCompactSaleItemLabel(name || "Producto");
    const prod = resolveProductFromCatalog(
      productsCatalog,
      productId,
      baseName
    );
    const modelVal = getProductModel(prod);
    if (!modelVal) return baseName;

    if (baseName.toLowerCase().includes(modelVal.toLowerCase())) {
      return baseName;
    }

    const parenIndex = baseName.indexOf("(");
    if (parenIndex > 0) {
      const beforeParen = baseName.slice(0, parenIndex).trim();
      const afterParen = baseName.slice(parenIndex).trim();
      return `${modelVal} · ${beforeParen} ${afterParen}`;
    }

    return `${modelVal} · ${baseName}`;
  }

  if (parsedItems) {
    return parsedItems.map((it, idx) => {
      const itemQty = Number(it.quantity) || 0;
      const itemPrice = Number(it.unit_price) || 0;
      const itemDiscount = Math.max(0, Number(it.discount) || 0);
      const itemTotal = calculateItemTotal(itemQty, itemPrice, itemDiscount);

      return {
        rowKey: `${sale.id}-item-${idx}`,
        saleId: sale.id,
        productId: it.product_id,
        productName: enrichNameWithModel(it.product_name, it.product_id),
        customerName: sale.customer_name || "Cliente general",
        quantity: itemQty,
        unitPrice: itemPrice,
        discount: itemDiscount,
        total: itemTotal,
        isMultiPart: parsedItems.length > 1,
        fullSale: sale,
      };
    });
  }

  const rowDiscount = Math.max(0, Number((qty * unitPrice - total).toFixed(2)));
  return [
    {
      rowKey: `${sale.id}-single`,
      saleId: sale.id,
      productId: sale.product_id,
      productName: enrichNameWithModel(sale.product_name, sale.product_id),
      customerName: sale.customer_name || "Cliente general",
      quantity: qty,
      unitPrice,
      discount: rowDiscount,
      total,
      isMultiPart: false,
      fullSale: sale,
    },
  ];
}

function normalizeOrderStatus(status) {
  const lower = String(status || "")
    .trim()
    .toLowerCase();
  if (lower === "cancelado" || lower === "anulado" || lower === "cancelada") {
    return "Cancelado";
  }
  if (
    lower === "entregado" ||
    lower === "terminado" ||
    lower === "completado" ||
    lower === "finalizado"
  ) {
    return "Entregado";
  }
  if (
    lower.includes("camino") ||
    lower.includes("courier") ||
    lower === "enviado"
  ) {
    return "En camino / Courier";
  }
  if (
    lower.includes("pagado") ||
    lower.includes("preparar") ||
    lower.includes("por enviar")
  ) {
    return "Pagado / Por preparar";
  }
  return "Apartado / Por pagar";
}

function isOrderDelivered(status) {
  return normalizeOrderStatus(status) === "Entregado";
}

function isOrderCancelled(status) {
  return normalizeOrderStatus(status) === "Cancelado";
}

function isOrderClosed(status) {
  const norm = normalizeOrderStatus(status);
  return norm === "Entregado" || norm === "Cancelado";
}

function getOrderStatusSelectColors(status) {
  const norm = normalizeOrderStatus(status);
  if (norm === "Pagado / Por preparar") {
    return {
      background: "#eaf3fb",
      borderColor: "#bfd8f0",
      color: "#1e4e79",
    };
  }
  if (norm === "En camino / Courier") {
    return {
      background: "#eaf6ec",
      borderColor: "#bfe0c6",
      color: "#275e34",
    };
  }
  return {
    background: "#fdf5e2",
    borderColor: "#ebd7aa",
    color: "#7a5410",
  };
}

function Stat({ icon, title, value, sub }) {
  return (
    <div className="stat-card">
      <div className="stat-icon">{icon}</div>
      <div>
        <small>{title}</small>
        <strong>{value}</strong>
        {sub && (
          <div style={{ fontSize: "11px", color: "#6c7860", marginTop: "2px" }}>
            {sub}
          </div>
        )}
      </div>
    </div>
  );
}

function App() {
  const [profile, setProfile] = useState(null);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [checking, setChecking] = useState(true);

  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [updatingPassword, setUpdatingPassword] = useState(false);

  const [page, setPage] = useState("Inicio");
  const [reportPeriod, setReportPeriod] = useState("this_month");

  // Carpetas mensuales abiertas para meses anteriores + carpetas por modelo en Inventario
  const [openSaleFolders, setOpenSaleFolders] = useState({});
  const [openExpenseFolders, setOpenExpenseFolders] = useState({});
  const [openInventoryModels, setOpenInventoryModels] = useState({});

  // Lista de Tareas en Inicio (con confirmación segura al completar)
  const [tasks, setTasks] = useState(() => readLocalTasks());
  const [tasksUseCloud, setTasksUseCloud] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDueDate, setTaskDueDate] = useState(() => getTodayDateString());
  const [confirmingTaskId, setConfirmingTaskId] = useState(null);
  const [savingTask, setSavingTask] = useState(false);

  // Cuenta Capital LABODY ($105 base por defecto, editable)
  const [capitalBase, setCapitalBase] = useState(() => readCapitalBase());
  const [editingCapitalBase, setEditingCapitalBase] = useState(false);
  const [capitalBaseDraft, setCapitalBaseDraft] = useState(() =>
    String(readCapitalBase())
  );
  const [addingCapitalHome, setAddingCapitalHome] = useState(false);
  const [editingCapitalHome, setEditingCapitalHome] = useState(false);
  const [capitalDepositDraft, setCapitalDepositDraft] = useState("");

  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingProductId, setEditingProductId] = useState(null);
  const [form, setForm] = useState(emptyProductForm);
  const [inventorySearch, setInventorySearch] = useState("");
  const [inventoryCategory, setInventoryCategory] = useState("Todas");
  const [inventoryStockFilter, setInventoryStockFilter] = useState("all");
  const [showAllInventoryCols, setShowAllInventoryCols] = useState(false);

  const [saleProductFilter, setSaleProductFilter] = useState("");
  const [orderProductFilter, setOrderProductFilter] = useState("");
  const [expenseProductFilter, setExpenseProductFilter] = useState("");

  // Ventas + enlace a Clientes y Pedidos
  const [sales, setSales] = useState([]);
  const [showSaleForm, setShowSaleForm] = useState(false);
  const [saleForm, setSaleForm] = useState(emptySaleForm);
  const [showSaleCustomerExtra, setShowSaleCustomerExtra] = useState(false);
  const [saleItemForm, setSaleItemForm] = useState(emptySaleItemForm);
  const [saleItems, setSaleItems] = useState([]);
  const [editingSaleId, setEditingSaleId] = useState(null);
  const [savingSale, setSavingSale] = useState(false);

  // Pedidos
  const [orders, setOrders] = useState([]);
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [orderForm, setOrderForm] = useState(emptyOrderForm);
  const [showOrderCustomerExtra, setShowOrderCustomerExtra] = useState(false);
  const [editingOrderId, setEditingOrderId] = useState(null);
  const [savingOrder, setSavingOrder] = useState(false);

  // Clientes
  const [customers, setCustomers] = useState([]);
  const [customerForm, setCustomerForm] = useState(emptyCustomerForm);
  const [showCustomerForm, setShowCustomerForm] = useState(false);
  const [customerSearch, setCustomerSearch] = useState("");
  const [editingCustomerId, setEditingCustomerId] = useState(null);
  const [savingCustomer, setSavingCustomer] = useState(false);

  // Proveedores
  const [suppliers, setSuppliers] = useState([]);
  const [supplierForm, setSupplierForm] = useState(emptySupplierForm);
  const [showSupplierForm, setShowSupplierForm] = useState(false);
  const [supplierSearch, setSupplierSearch] = useState("");
  const [editingSupplierId, setEditingSupplierId] = useState(null);
  const [savingSupplier, setSavingSupplier] = useState(false);

  // Gastos (unificado con materia prima / fabricación / stock + fuente de pago)
  const [expenses, setExpenses] = useState([]);
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [showExpenseStockLink, setShowExpenseStockLink] = useState(false);
  const [expenseForm, setExpenseForm] = useState(emptyExpenseForm);
  const [editingExpenseId, setEditingExpenseId] = useState(null);
  const [savingExpense, setSavingExpense] = useState(false);

  // Usuarios
  const [usersList, setUsersList] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  function toggleInventoryModelFolder(modelKey) {
    setOpenInventoryModels((prev) => ({ ...prev, [modelKey]: !prev[modelKey] }));
  }

  function toggleSaleFolder(key) {
    setOpenSaleFolders((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function toggleExpenseFolder(key) {
    setOpenExpenseFolders((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  async function fetchCapitalBaseCloud() {
    try {
      const { data, error } = await supabase
        .from("settings")
        .select("value")
        .eq("key", "capital_base")
        .maybeSingle();

      if (!error && data && data.value !== null && data.value !== "") {
        const val = Number(data.value);
        if (Number.isFinite(val)) {
          setCapitalBase(val);
          saveCapitalBase(val);
          return val;
        }
      }
    } catch {
      // Si la tabla settings aún no existe, usa respaldo local sin error
    }
    return readCapitalBase();
  }

  async function handleSaveCapitalBase(e) {
    e.preventDefault();
    const parsed = Math.max(0, Number(capitalBaseDraft) || 0);
    setCapitalBase(parsed);
    saveCapitalBase(parsed);
    setEditingCapitalBase(false);

    try {
      await supabase
        .from("settings")
        .upsert(
          [{ key: "capital_base", value: String(parsed) }],
          { onConflict: "key" }
        );
    } catch (err) {
      console.warn("No se pudo sincronizar capital en la nube:", err);
    }
  }

  async function handleAddCapitalDeposit(e) {
    e.preventDefault();
    const added = Math.max(0, Number(capitalDepositDraft) || 0);
    if (added <= 0) {
      setAddingCapitalHome(false);
      setCapitalDepositDraft("");
      return;
    }

    const nextBase = Number((capitalBase + added).toFixed(2));
    setCapitalBase(nextBase);
    saveCapitalBase(nextBase);
    setAddingCapitalHome(false);
    setEditingCapitalHome(false);
    setCapitalDepositDraft("");

    try {
      await supabase
        .from("settings")
        .upsert(
          [{ key: "capital_base", value: String(nextBase) }],
          { onConflict: "key" }
        );
    } catch (err) {
      console.warn("No se pudo sincronizar abono de capital en la nube:", err);
    }
  }

  async function handleSetRemainingCapitalHome(e) {
    e.preventDefault();
    const desiredRemaining = Math.max(0, Number(capitalDepositDraft) || 0);
    const nextBase = Number((desiredRemaining + capitalExpensesTotal).toFixed(2));
    setCapitalBase(nextBase);
    saveCapitalBase(nextBase);
    setEditingCapitalHome(false);
    setCapitalDepositDraft("");

    try {
      await supabase
        .from("settings")
        .upsert(
          [{ key: "capital_base", value: String(nextBase) }],
          { onConflict: "key" }
        );
    } catch (err) {
      console.warn("No se pudo sincronizar ajuste de capital en la nube:", err);
    }
  }

  function resetEdits() {
    setEditingProductId(null);
    setForm(emptyProductForm);
    setEditingSaleId(null);
    setShowSaleForm(false);
    setSaleForm(emptySaleForm);
    setShowSaleCustomerExtra(false);
    setSaleItemForm(emptySaleItemForm);
    setSaleItems([]);
    setSaleProductFilter("");
    setEditingOrderId(null);
    setShowOrderForm(false);
    setOrderForm(emptyOrderForm);
    setShowOrderCustomerExtra(false);
    setOrderProductFilter("");
    setEditingCustomerId(null);
    setCustomerForm(emptyCustomerForm);
    setShowCustomerForm(false);
    setCustomerSearch("");
    setEditingSupplierId(null);
    setSupplierForm(emptySupplierForm);
    setShowSupplierForm(false);
    setSupplierSearch("");
    setEditingExpenseId(null);
    setShowExpenseForm(false);
    setShowExpenseStockLink(false);
    setExpenseForm(emptyExpenseForm);
    setExpenseProductFilter("");
    setConfirmingTaskId(null);
    setAddingCapitalHome(false);
    setCapitalDepositDraft("");
  }

  async function fetchTasks() {
    const localFallback = readLocalTasks();
    try {
      const { data, error } = await supabase
        .from("tasks")
        .select("*")
        .order("due_date", { ascending: true })
        .order("id", { ascending: false });

      if (error) {
        console.warn("Usando tareas locales:", error.message);
        setTasksUseCloud(false);
        setTasks(localFallback);
        return localFallback;
      }

      const cloudRows = (data || []).map((t) => ({
        id: t.id,
        title: t.title || "",
        dueDate: t.due_date || getTodayDateString(),
      }));

      setTasksUseCloud(true);
      setTasks(cloudRows);
      saveLocalTasks(cloudRows);
      return cloudRows;
    } catch {
      setTasksUseCloud(false);
      setTasks(localFallback);
      return localFallback;
    }
  }

  async function addHomeTask(e) {
    e.preventDefault();
    if (savingTask) return;
    const cleanTitle = String(taskTitle || "").trim();
    if (!cleanTitle) return;

    const cleanDue = taskDueDate || getTodayDateString();
    setSavingTask(true);
    try {
      const { data, error } = await supabase
        .from("tasks")
        .insert([{ title: cleanTitle, due_date: cleanDue }])
        .select()
        .single();

      if (!error && data) {
        setTasksUseCloud(true);
        const next = [
          ...tasks,
          {
            id: data.id,
            title: data.title,
            dueDate: data.due_date || cleanDue,
          },
        ];
        setTasks(next);
        saveLocalTasks(next);
        setTaskTitle("");
        return;
      }

      const localItem = {
        id: `local-${Date.now()}`,
        title: cleanTitle,
        dueDate: cleanDue,
      };
      const next = [...tasks, localItem];
      setTasks(next);
      saveLocalTasks(next);
      setTaskTitle("");
    } finally {
      setSavingTask(false);
    }
  }

  async function confirmAndCompleteTask(taskObj) {
    if (!taskObj) return;
    setConfirmingTaskId(null);

    const next = tasks.filter((t) => String(t.id) !== String(taskObj.id));
    setTasks(next);
    saveLocalTasks(next);

    if (!String(taskObj.id).startsWith("local-")) {
      await supabase.from("tasks").delete().eq("id", taskObj.id);
    }
  }

  async function fetchProducts() {
    setLoadingProducts(true);
    try {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .order("id", { ascending: false });

      if (error) throw error;

      const normalized = sortProductsByModelAndSize(
        (data || []).map((p) => ({
          ...p,
          model: getProductModel(p),
          stock: Number(p.stock) || 0,
          cost: Number(p.cost) || 0,
          price: Number(p.price) || 0,
        }))
      );

      setProducts(normalized);
      return normalized;
    } catch (error) {
      console.error("Error cargando inventario:", error);
      alert("No se pudo cargar el inventario: " + error.message);
      return [];
    } finally {
      setLoadingProducts(false);
    }
  }

  async function fetchSales() {
    const { data, error } = await supabase
      .from("sales")
      .select("*")
      .order("id", { ascending: false });
    if (error) {
      console.error("Error cargando ventas:", error);
      return [];
    }
    const rows = data || [];
    setSales(rows);
    return rows;
  }

  async function fetchOrders() {
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .order("id", { ascending: false });
    if (error) {
      console.error("Error cargando pedidos:", error);
      return [];
    }
    const rows = (data || []).map((o) => ({
      ...o,
      status: normalizeOrderStatus(o.status),
    }));
    setOrders(rows);
    return rows;
  }

  async function fetchCustomers() {
    const { data, error } = await supabase
      .from("customers")
      .select("*")
      .order("id", { ascending: false });
    if (error) {
      console.error("Error cargando clientes:", error);
      return [];
    }
    const rows = (data || []).map((row) => normalizeCustomerRecord(row));
    setCustomers(rows);
    return rows;
  }

  async function fetchSuppliers() {
    const { data, error } = await supabase
      .from("suppliers")
      .select("*")
      .order("id", { ascending: false });
    if (error) {
      console.error("Error cargando proveedores:", error);
      return [];
    }
    const rows = data || [];
    setSuppliers(rows);
    return rows;
  }

  async function fetchExpenses() {
    const { data, error } = await supabase
      .from("expenses")
      .select("*")
      .order("id", { ascending: false });
    if (error) {
      console.error("Error cargando gastos:", error);
      return [];
    }
    const rows = (data || []).map((g) => {
      const meta =
        parseExpenseMeta(g.notes) || parseExpenseMeta(g.description) || {};
      const cleanDesc = stripExpenseMeta(g.description || g.concept || "");
      const source =
        g.payment_source ||
        meta.paymentSource ||
        "capital";
      return {
        ...g,
        concept: cleanDesc || getExpenseLabel(g),
        description: cleanDesc,
        paymentSource: source,
        meta,
      };
    });
    setExpenses(rows);
    return rows;
  }

  async function fetchUsers() {
    setLoadingUsers(true);
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, role, status")
        .order("full_name", { ascending: true });
      if (error) throw error;
      setUsersList(data || []);
    } catch (error) {
      console.error("Error cargando usuarios:", error);
    } finally {
      setLoadingUsers(false);
    }
  }

  async function loadAllData() {
    await Promise.all([
      fetchProducts(),
      fetchSales(),
      fetchOrders(),
      fetchCustomers(),
      fetchSuppliers(),
      fetchExpenses(),
      fetchUsers(),
      fetchTasks(),
      fetchCapitalBaseCloud(),
    ]);
  }

  async function syncLinkedModules() {
    await Promise.all([
      fetchProducts(),
      fetchSales(),
      fetchOrders(),
      fetchExpenses(),
      fetchCustomers(),
      fetchTasks(),
    ]);
  }

  async function syncCustomerFromFlow({ name, phone, city }) {
    const cleanName = String(name || "").trim();
    if (
      !cleanName ||
      cleanName.toLowerCase() === "cliente general" ||
      cleanName.toLowerCase() === "consumidor final"
    ) {
      return;
    }

    const cleanPhone = String(phone || "").trim();
    const cleanCity = String(city || "").trim();

    const existing = customers.find((c) => {
      const currentLabel = String(c.full_name || c.name || "")
        .trim()
        .toLowerCase();
      return currentLabel === cleanName.toLowerCase();
    });

    if (existing) {
      const updates = {
        name: cleanName,
        full_name: cleanName,
      };
      if (cleanPhone && cleanPhone !== String(existing.phone || "").trim()) {
        updates.phone = cleanPhone;
      }
      if (cleanCity && cleanCity !== String(existing.city || "").trim()) {
        updates.city = cleanCity;
      }

      const { data } = await writeWithFallbackColumns(
        "customers",
        updates,
        existing.id
      );
      if (data) {
        const normalizedRow = normalizeCustomerRecord(data, cleanName);
        setCustomers((prev) =>
          prev.map((item) => (item.id === existing.id ? normalizedRow : item))
        );
      }
      return;
    }

    const payload = {
      name: cleanName,
      full_name: cleanName,
      phone: cleanPhone || null,
      city: cleanCity || null,
      notes: null,
    };

    const { data } = await writeWithFallbackColumns("customers", payload);
    if (data) {
      const normalizedRow = normalizeCustomerRecord(data, cleanName);
      setCustomers((prev) => [normalizedRow, ...prev]);
    }
  }

  async function applyStockDeltas(deltasMap, currentCatalog = products) {
    const updatedMap = new Map();

    for (const [prodId, delta] of deltasMap.entries()) {
      const numericDelta = Number(delta) || 0;
      if (numericDelta === 0) continue;

      const localProd = currentCatalog.find(
        (p) => String(p.id) === String(prodId)
      );
      const targetId = localProd ? localProd.id : prodId;

      const { data: dbProd, error: readErr } = await supabase
        .from("products")
        .select("id, stock")
        .eq("id", targetId)
        .single();

      if (readErr) throw readErr;

      const currentStock = Number(dbProd?.stock) || 0;
      const nextStock = Math.max(0, currentStock + numericDelta);

      const { data: savedProd, error: updErr } = await supabase
        .from("products")
        .update({ stock: nextStock })
        .eq("id", targetId)
        .select("id, stock")
        .single();

      if (updErr) throw updErr;

      updatedMap.set(String(targetId), Number(savedProd?.stock ?? nextStock));
    }

    if (updatedMap.size > 0) {
      setProducts((prev) =>
        sortProductsByModelAndSize(
          prev.map((p) =>
            updatedMap.has(String(p.id))
              ? { ...p, stock: updatedMap.get(String(p.id)) }
              : p
          )
        )
      );
    }

    return updatedMap;
  }

  async function adjustProductStockQuick(product, delta) {
    if (!product || !delta) return;
    const current = Number(product.stock) || 0;
    if (current + delta < 0) return;

    try {
      await applyStockDeltas(new Map([[String(product.id), delta]]), products);
    } catch (error) {
      console.error("Error ajustando stock rápido:", error);
      alert("No se pudo ajustar el stock: " + error.message);
    }
  }

  function extractSaleQuantitiesByProduct(saleObj, catalog = products) {
    const map = new Map();
    if (!saleObj) return map;

    const parsedItems = parseSaleItems(saleObj.product_name);
    if (parsedItems) {
      parsedItems.forEach((it) => {
        const matched = resolveProductFromCatalog(
          catalog,
          it.product_id,
          it.product_name
        );
        const key = matched
          ? String(matched.id)
          : it.product_id != null
            ? String(it.product_id)
            : null;
        if (key) {
          map.set(key, (map.get(key) || 0) + (Number(it.quantity) || 0));
        }
      });
      return map;
    }

    const matchedSingle = resolveProductFromCatalog(
      catalog,
      saleObj.product_id,
      saleObj.product_name
    );
    const key = matchedSingle
      ? String(matchedSingle.id)
      : saleObj.product_id != null
        ? String(saleObj.product_id)
        : null;
    if (key) {
      map.set(key, (map.get(key) || 0) + (Number(saleObj.quantity) || 0));
    }
    return map;
  }

  async function returnOrderUnitsToStock(orderObj, catalog = products) {
    if (!orderObj) return;
    const qtyToReturn = Math.max(0, Number(orderObj.quantity) || 0);
    if (qtyToReturn <= 0) return;

    const matchedProd = resolveProductFromCatalog(
      catalog,
      orderObj.product_id,
      orderObj.product_name
    );

    if (matchedProd) {
      await applyStockDeltas(
        new Map([[String(matchedProd.id), qtyToReturn]]),
        catalog
      );
    }
  }

  async function maybeCancelLinkedSale(orderObj, catalog = products) {
    if (!orderObj) return;
    const orderTotal = Number(orderObj.total) || 0;
    const orderCustomer = String(orderObj.customer_name || "")
      .trim()
      .toLowerCase();

    const candidateSale = sales.find((s) => {
      const sameCustomer =
        String(s.customer_name || "")
          .trim()
          .toLowerCase() === orderCustomer;
      const sameTotal = Math.abs((Number(s.total) || 0) - orderTotal) < 0.01;
      return sameCustomer && sameTotal;
    });

    if (!candidateSale) return;

    const shouldVoidSale = window.confirm(
      `Este pedido coincide con una venta registrada a nombre de "${orderObj.customer_name}" por $${orderTotal.toFixed(2)}. ¿Deseas anular/eliminar también esa venta para que no sume en Ventas ni Utilidad?`
    );

    if (!shouldVoidSale) return;

    const saleQuantities = extractSaleQuantitiesByProduct(
      candidateSale,
      catalog
    );
    const { error } = await supabase
      .from("sales")
      .delete()
      .eq("id", candidateSale.id);

    if (error) throw error;

    const alreadyReturnedProd = resolveProductFromCatalog(
      catalog,
      orderObj.product_id,
      orderObj.product_name
    );
    const orderQty = Number(orderObj.quantity) || 0;

    if (alreadyReturnedProd && orderQty > 0) {
      const key = String(alreadyReturnedProd.id);
      const current = saleQuantities.get(key) || 0;
      const remaining = Math.max(0, current - orderQty);
      if (remaining > 0) {
        saleQuantities.set(key, remaining);
      } else {
        saleQuantities.delete(key);
      }
    }

    if (saleQuantities.size > 0) {
      await applyStockDeltas(saleQuantities, catalog);
    }
  }

  useEffect(() => {
    let alive = true;

    async function checkUser() {
      try {
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError) throw sessionError;

        if (!session) {
          if (alive) {
            setCurrentUserId(null);
            setProfile(null);
            setChecking(false);
          }
          return;
        }

        if (alive) setCurrentUserId(session.user.id);

        const { data, error } = await supabase
          .from("profiles")
          .select("role,status,full_name")
          .eq("id", session.user.id)
          .single();

        if (error) throw error;

        if (!alive) return;

        if (!data || data.status !== "active") {
          await supabase.auth.signOut();
          setProfile(null);
        } else {
          setProfile(data);
          await loadAllData();
        }
      } catch (error) {
        console.error("Error de acceso:", error);
        if (alive) {
          setProfile(null);
        }
        await supabase.auth.signOut();
      } finally {
        if (alive) setChecking(false);
      }
    }

    checkUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" && alive) {
        setIsResettingPassword(true);
        setChecking(false);
      }

      if (event === "SIGNED_OUT" && alive) {
        setCurrentUserId(null);
        setProfile(null);
        setIsResettingPassword(false);
        setProducts([]);
        setSales([]);
        setOrders([]);
        setCustomers([]);
        setSuppliers([]);
        setExpenses([]);
        setUsersList([]);
      }
    });

    return () => {
      alive = false;
      subscription.unsubscribe();
    };
  }, []);

  const availableModels = getAvailableModels(products);
  const orderedProducts = sortProductsByModelAndSize(products);

  const saleSelectableProducts = orderedProducts.filter((p) =>
    matchesQuickSearch(p, saleProductFilter)
  );
  const orderSelectableProducts = orderedProducts.filter((p) =>
    matchesQuickSearch(p, orderProductFilter)
  );
  const expenseSelectableProducts = orderedProducts.filter((p) =>
    matchesQuickSearch(p, expenseProductFilter)
  );

  // Pedidos activos: todo lo que no sea Entregado ni Cancelado
  const activeOrders = orders.filter((o) => !isOrderClosed(o.status));

  // Tareas ordenadas por fecha (exclusivas de Tareas, separadas de Pedidos)
  const sortedHomeTasks = [...tasks].sort((a, b) => {
    const dA = parseDateOnly(a.dueDate)?.getTime() ?? Number.MAX_SAFE_INTEGER;
    const dB = parseDateOnly(b.dueDate)?.getTime() ?? Number.MAX_SAFE_INTEGER;
    return dA - dB;
  });

  const currentMonthKey = getCurrentMonthKey();
  const currentMonthLabel = formatMonthLabel(currentMonthKey);

  const lastMonthKey = (() => {
    const now = new Date();
    const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const y = prev.getFullYear();
    const m = String(prev.getMonth() + 1).padStart(2, "0");
    return `${y}-${m}`;
  })();
  const lastMonthLabel = formatMonthLabel(lastMonthKey);

  const todayStr = getTodayDateString();
  const todayDateObj = parseDateOnly(todayStr);
  const startOfWeekObj = new Date(todayDateObj);
  const dayOfWeek = startOfWeekObj.getDay();
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  startOfWeekObj.setDate(startOfWeekObj.getDate() + diffToMonday);

  const todaySalesAmount = sales.reduce((sum, s) => {
    const dt = parseDateOnly(s.created_at || s.sale_date);
    if (!dt) return sum;
    return dt.getTime() === todayDateObj.getTime()
      ? sum + (Number(s.total) || 0)
      : sum;
  }, 0);

  const weekSalesAmount = sales.reduce((sum, s) => {
    const dt = parseDateOnly(s.created_at || s.sale_date);
    if (!dt) return sum;
    return dt >= startOfWeekObj && dt <= todayDateObj
      ? sum + (Number(s.total) || 0)
      : sum;
  }, 0);

  const currentMonthManufacturingCost = sales.reduce((sum, s) => {
    const key = getMonthKey(s.created_at || s.sale_date);
    return key === currentMonthKey
      ? sum + getSaleManufacturingCost(s, products)
      : sum;
  }, 0);

  const currentMonthExpensesAmount = expenses.reduce((sum, g) => {
    const key = getMonthKey(g.expense_date || g.created_at);
    return key === currentMonthKey ? sum + (Number(g.amount) || 0) : sum;
  }, 0);

  const currentMonthSalesAmount = sales.reduce((sum, s) => {
    const key = getMonthKey(s.created_at || s.sale_date);
    return key === currentMonthKey ? sum + (Number(s.total) || 0) : sum;
  }, 0);

  const currentMonthNetBalance =
    currentMonthSalesAmount -
    currentMonthManufacturingCost -
    currentMonthExpensesAmount;

  const retailStockValue = products.reduce(
    (a, p) => a + (Number(p.stock) || 0) * (Number(p.price) || 0),
    0
  );

  // Cálculos de Cuenta Capital LABODY ($105 base) vs Inversión propia
  const capitalExpensesTotal = expenses.reduce((sum, g) => {
    return (g.paymentSource || "capital") === "capital"
      ? sum + (Number(g.amount) || 0)
      : sum;
  }, 0);

  const personalPocketExpensesTotal = expenses.reduce((sum, g) => {
    return g.paymentSource === "propia"
      ? sum + (Number(g.amount) || 0)
      : sum;
  }, 0);

  const remainingCapitalBalance = capitalBase - capitalExpensesTotal;

  const topModelsThisMonth = (() => {
    const counts = {};
    sales.forEach((s) => {
      const key = getMonthKey(s.created_at || s.sale_date);
      if (key !== currentMonthKey) return;

      const parsedItems = parseSaleItems(s.product_name);
      const itemsList = parsedItems
        ? parsedItems
        : [
            {
              product_id: s.product_id,
              product_name: s.product_name,
              quantity: s.quantity,
            },
          ];

      itemsList.forEach((it) => {
        const prod = resolveProductFromCatalog(
          products,
          it.product_id,
          it.product_name
        );
        const modelLabel = prod
          ? formatProductShortTitle(prod)
          : cleanLegacyModelPrefix(it.product_name || "Producto")
              .split("·")[0]
              .trim();
        const qty = Number(it.quantity) || 0;
        if (modelLabel && qty > 0) {
          counts[modelLabel] = (counts[modelLabel] || 0) + qty;
        }
      });
    });

    return Object.entries(counts)
      .map(([model, qty]) => ({ model, qty }))
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 3);
  })();

  // Cálculos filtrados para Reportes (Este mes / Mes pasado / Todo)
  const reportFilteredSales = sales.filter((s) => {
    if (reportPeriod === "all") return true;
    const key = getMonthKey(s.created_at || s.sale_date);
    if (reportPeriod === "this_month") return key === currentMonthKey;
    if (reportPeriod === "last_month") return key === lastMonthKey;
    return true;
  });

  const reportFilteredExpenses = expenses.filter((g) => {
    if (reportPeriod === "all") return true;
    const key = getMonthKey(g.expense_date || g.created_at);
    if (reportPeriod === "this_month") return key === currentMonthKey;
    if (reportPeriod === "last_month") return key === lastMonthKey;
    return true;
  });

  const reportSalesTotal = reportFilteredSales.reduce(
    (sum, s) => sum + (Number(s.total) || 0),
    0
  );
  const reportManufacturingCost = reportFilteredSales.reduce(
    (sum, s) => sum + getSaleManufacturingCost(s, products),
    0
  );
  const reportExpensesTotal = reportFilteredExpenses.reduce(
    (sum, g) => sum + (Number(g.amount) || 0),
    0
  );
  const reportTotalOutflow = reportManufacturingCost + reportExpensesTotal;
  const reportNetProfit = reportSalesTotal - reportTotalOutflow;

  const modelPerformanceStats = (() => {
    const map = {};
    reportFilteredSales.forEach((s) => {
      const parsedItems = parseSaleItems(s.product_name);
      const itemsList = parsedItems
        ? parsedItems
        : [
            {
              product_id: s.product_id,
              product_name: s.product_name,
              quantity: s.quantity,
              unit_price: s.unit_price,
              discount: 0,
            },
          ];

      itemsList.forEach((it) => {
        const prod = resolveProductFromCatalog(
          products,
          it.product_id,
          it.product_name
        );
        const modelLabel = prod
          ? formatProductShortTitle(prod)
          : cleanLegacyModelPrefix(it.product_name || "Producto")
              .split("·")[0]
              .trim();
        const qty = Number(it.quantity) || 0;
        const revenue = parsedItems
          ? calculateItemTotal(it.quantity, it.unit_price, it.discount)
          : Number(s.total) || 0;
        const cost = prod ? qty * (Number(prod.cost) || 0) : 0;

        if (!modelLabel) return;
        if (!map[modelLabel]) {
          map[modelLabel] = {
            model: modelLabel,
            units: 0,
            revenue: 0,
            cost: 0,
          };
        }
        map[modelLabel].units += qty;
        map[modelLabel].revenue += revenue;
        map[modelLabel].cost += cost;
      });
    });

    return Object.values(map)
      .map((m) => ({
        ...m,
        profit: m.revenue - m.cost,
      }))
      .sort((a, b) => b.profit - a.profit);
  })();

  const totalStock = products.reduce((a, p) => a + (Number(p.stock) || 0), 0);
  const stockValue = products.reduce(
    (a, p) => a + (Number(p.stock) || 0) * (Number(p.cost) || 0),
    0
  );
  const lowStockProducts = orderedProducts.filter(
    (p) => Number(p.stock) <= 2
  );
  const totalSalesAmount = sales.reduce(
    (a, s) => a + (Number(s.total) || 0),
    0
  );

  const soldManufacturingCost = sales.reduce(
    (sum, s) => sum + getSaleManufacturingCost(s, products),
    0
  );

  const totalExpensesAmount = expenses.reduce(
    (a, g) => a + (Number(g.amount) || 0),
    0
  );

  const grossProfit = totalSalesAmount - soldManufacturingCost;
  const grossMarginPct =
    totalSalesAmount > 0 ? (grossProfit / totalSalesAmount) * 100 : 0;
  const averageTicket =
    sales.length > 0 ? totalSalesAmount / sales.length : 0;
  const inventoryRoiMultiple =
    stockValue > 0 ? retailStockValue / stockValue : 0;

  const netBalance = totalSalesAmount - soldManufacturingCost - totalExpensesAmount;

  const monthlyMap = {};

  function ensureMonthBucket(key) {
    if (!key) return null;
    if (!monthlyMap[key]) {
      monthlyMap[key] = {
        monthKey: key,
        label: formatMonthLabel(key),
        salesCount: 0,
        salesTotal: 0,
        soldCostTotal: 0,
        expensesTotal: 0,
        net: 0,
      };
    }
    return monthlyMap[key];
  }

  sales.forEach((s) => {
    const key = getMonthKey(s.created_at || s.sale_date);
    const bucket = ensureMonthBucket(key);
    if (bucket) {
      bucket.salesCount += 1;
      bucket.salesTotal += Number(s.total) || 0;
      bucket.soldCostTotal += getSaleManufacturingCost(s, products);
    }
  });

  expenses.forEach((g) => {
    const key = getMonthKey(g.expense_date || g.created_at);
    const bucket = ensureMonthBucket(key);
    if (bucket) {
      bucket.expensesTotal += Number(g.amount) || 0;
    }
  });

  const monthlySummary = Object.values(monthlyMap)
    .map((m) => ({
      ...m,
      net: m.salesTotal - m.soldCostTotal - m.expensesTotal,
    }))
    .sort((a, b) => b.monthKey.localeCompare(a.monthKey));

  const bestMonth = monthlySummary.reduce((best, current) => {
    if (!best || current.salesTotal > best.salesTotal) return current;
    return best;
  }, null);

  const filteredProducts = orderedProducts.filter((p) => {
    const matchesCategory =
      inventoryCategory === "Todas" || p.category === inventoryCategory;
    if (!matchesCategory) return false;
    const stockNum = Number(p.stock) || 0;
    if (inventoryStockFilter === "low" && (stockNum === 0 || stockNum > 2)) {
      return false;
    }
    if (inventoryStockFilter === "out" && stockNum > 0) {
      return false;
    }
    return matchesQuickSearch(p, inventorySearch);
  });

  const filteredCustomers = customers.filter((c) => {
    const term = customerSearch.trim().toLowerCase();
    if (!term) return true;
    const haystack = [c.full_name, c.name, c.phone, c.city, c.email, c.notes]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(term);
  });

  const filteredSuppliers = suppliers.filter((s) => {
    const term = supplierSearch.trim().toLowerCase();
    if (!term) return true;
    const haystack = [s.name, s.contact_name, s.phone, s.email, s.category]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(term);
  });

  // Agrupar productos filtrados en carpetas por Modelo
  const groupedInventoryFolders = (() => {
    const map = new Map();
    filteredProducts.forEach((p) => {
      const { model } = resolveModelAndGarment(p);
      const key = model || "Otros";
      if (!map.has(key)) {
        map.set(key, {
          model: key,
          items: [],
          totalStock: 0,
        });
      }
      const group = map.get(key);
      group.items.push(p);
      group.totalStock += Number(p.stock) || 0;
    });
    return Array.from(map.values());
  })();

  // CRUD Inventario
  async function handleProductPhotoUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingPhoto(true);
    try {
      const ext = file.name.split(".").pop() || "jpg";
      const safeModel = (form.model || "body").toLowerCase().replace(/[^a-z0-9]/g, "");
      const safeColor = (form.color || "color").toLowerCase().replace(/[^a-z0-9]/g, "");
      const filePath = `${safeModel}/${safeColor}-${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("garments")
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from("garments").getPublicUrl(filePath);
      if (data?.publicUrl) {
        setForm((prev) => ({ ...prev, image_url: data.publicUrl }));
      }
    } catch (err) {
      console.error("Error subiendo foto:", err);
      alert("No se pudo subir la foto: " + err.message);
    } finally {
      setUploadingPhoto(false);
    }
  }

  function startEditProduct(p) {
    const { model, garment } = resolveModelAndGarment(p);
    const siblingPhoto =
      p.image_url ||
      products.find(
        (item) =>
          getProductModel(item).toUpperCase() === model.toUpperCase() &&
          String(item.color || "").trim().toLowerCase() ===
            String(p.color || "").trim().toLowerCase() &&
          item.image_url
      )?.image_url ||
      "";

    setEditingProductId(p.id);
    setForm({
      name: garment || p.name || "Body",
      model: model === "Producto" ? "" : model,
      category: p.category || "Ropa",
      size: p.size || "M",
      color: p.color || "",
      stock: Number(p.stock) || 0,
      cost: Number(p.cost) || 0,
      price: Number(p.price) || 0,
      image_url: siblingPhoto,
    });
    setShowForm(true);
  }

  async function saveProduct(e) {
    e.preventDefault();
    if (savingProduct) return;

    const cleanName = String(form.name || "").trim();
    const cleanModel = normalizeModelValue(form.model);
    if (String(form.model || "").trim() && !cleanModel) {
      alert(
        "Ese valor parece ser una prenda, talla o color. En Modelo pon solo el nombre del modelo (ej. ALMA, SARA, IVO, ZOE, DUA)."
      );
      return;
    }

    const cleanSize = String(form.size || "")
      .trim()
      .toUpperCase();
    const cleanColor = String(form.color || "")
      .trim()
      .replace(/\s+/g, " ");

    const duplicate = products.find((p) => {
      if (
        editingProductId !== null &&
        String(p.id) === String(editingProductId)
      ) {
        return false;
      }
      return (
        String(p.name || "").trim().toLowerCase() === cleanName.toLowerCase() &&
        getProductModel(p).toUpperCase() === cleanModel.toUpperCase() &&
        String(p.size || "").trim().toUpperCase() === cleanSize &&
        String(p.color || "").trim().toLowerCase() === cleanColor.toLowerCase()
      );
    });

    if (duplicate) {
      const proceed = window.confirm(
        `Ya existe "${formatProductLabel(duplicate)}" en el inventario (Stock actual: ${duplicate.stock}). ¿Seguro que deseas crear otro registro igual en vez de editar el existente?`
      );
      if (!proceed) return;
    }

    setSavingProduct(true);
    try {
      const cleanPhotoUrl = String(form.image_url || "").trim() || null;
      const payload = {
        name: cleanName,
        model: cleanModel || null,
        category: form.category,
        size: cleanSize,
        color: cleanColor,
        stock: Number(form.stock),
        cost: Number(form.cost),
        price: Number(form.price),
        image_url: cleanPhotoUrl,
      };

      if (editingProductId !== null) {
        const { error } = await supabase
          .from("products")
          .update(payload)
          .eq("id", editingProductId);

        if (error) throw error;
      } else {
        const { error } = await supabase.from("products").insert([payload]);

        if (error) throw error;
      }

      if (cleanModel && cleanColor && cleanPhotoUrl) {
        const sameColorIds = products
          .filter(
            (item) =>
              getProductModel(item).toUpperCase() === cleanModel.toUpperCase() &&
              String(item.color || "").trim().toLowerCase() === cleanColor.toLowerCase()
          )
          .map((item) => item.id);

        if (sameColorIds.length > 0) {
          await supabase
            .from("products")
            .update({ image_url: cleanPhotoUrl })
            .in("id", sameColorIds);
        }
      }

      if (cleanModel) {
        setOpenInventoryModels((prev) => ({ ...prev, [cleanModel]: true }));
      }
      setEditingProductId(null);
      setForm(emptyProductForm);
      setShowForm(false);
      await syncLinkedModules();
    } catch (error) {
      console.error("Error guardando producto:", error);
      alert("No se pudo guardar el producto: " + error.message);
    } finally {
      setSavingProduct(false);
    }
  }

  async function deleteProduct(id) {
    if (!window.confirm("¿Seguro que deseas eliminar este producto?")) return;
    try {
      const { error } = await supabase.from("products").delete().eq("id", id);
      if (error) throw error;
      if (editingProductId === id) {
        setEditingProductId(null);
        setForm(emptyProductForm);
        setShowForm(false);
      }
      await syncLinkedModules();
    } catch (error) {
      console.error("Error eliminando producto:", error);
      alert("No se pudo eliminar el producto: " + error.message);
    }
  }

  // CRUD Ventas
  function getReservedQtyInDraft(productId) {
    return saleItems
      .filter((it) => String(it.productId) === String(productId))
      .reduce((sum, it) => sum + (Number(it.quantity) || 0), 0);
  }

  function handleAddSaleItem() {
    const selected = products.find(
      (p) => String(p.id) === String(saleItemForm.productId)
    );
    if (!selected) {
      alert("Selecciona un modelo para agregar.");
      return;
    }

    const qty = Number(saleItemForm.quantity) || 0;
    const unitPrice = Number(saleItemForm.unitPrice) || 0;
    const discount = Math.max(0, Number(saleItemForm.discount) || 0);
    const gross = qty * unitPrice;

    if (qty <= 0) {
      alert("La cantidad debe ser mayor a 0.");
      return;
    }
    if (discount > gross) {
      alert(
        `El descuento ($${discount.toFixed(2)}) no puede ser mayor al subtotal ($${gross.toFixed(2)}).`
      );
      return;
    }

    let availableStock = Number(selected.stock) || 0;
    if (editingSaleId !== null) {
      const existingSale = sales.find((s) => s.id === editingSaleId);
      const oldMap = extractSaleQuantitiesByProduct(existingSale, products);
      availableStock += oldMap.get(String(selected.id)) || 0;
    }

    const alreadyInDraft = getReservedQtyInDraft(selected.id);
    if (alreadyInDraft + qty > availableStock) {
      alert(
        `Stock insuficiente para ${formatProductLabel(selected)}. Disponible: ${Math.max(0, availableStock - alreadyInDraft)}`
      );
      return;
    }

    const newItem = {
      tempId: `${selected.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      productId: selected.id,
      productName: formatProductLabel(selected),
      quantity: qty,
      unitPrice,
      discount,
    };

    setSaleItems((prev) => [...prev, newItem]);
    setSaleItemForm(emptySaleItemForm);
    setSaleProductFilter("");
  }

  function handleRemoveSaleItem(tempId) {
    setSaleItems((prev) =>
      prev.filter((it) => String(it.tempId) !== String(tempId))
    );
  }

  function startEditSale(s) {
    const qty = Number(s.quantity) || 1;
    const unitPrice = Number(s.unit_price) || 0;
    const total = Number(s.total) || 0;
    const parsedItems = parseSaleItems(s.product_name);
    const matchedCustomer = customers.find((c) => {
      const label = String(c.full_name || c.name || "")
        .trim()
        .toLowerCase();
      return label === String(s.customer_name || "").trim().toLowerCase();
    });

    setEditingSaleId(s.id);
    setShowSaleForm(true);
    setSaleForm({
      customerName: s.customer_name || "",
      customerPhone: matchedCustomer?.phone || "",
      customerCity: matchedCustomer?.city || "",
      saleDiscount: 0,
      sendToOrders: false,
      orderStatus: "Apartado / Por pagar",
      deliveryType: "Envío / Courier",
      trackingNote: "",
    });
    setShowSaleCustomerExtra(
      Boolean(matchedCustomer?.phone || matchedCustomer?.city)
    );

    if (parsedItems) {
      const itemsGross = parsedItems.reduce(
        (sum, it) =>
          sum + calculateItemTotal(it.quantity, it.unit_price, it.discount),
        0
      );
      const extraDiscount = Math.max(
        0,
        Number((itemsGross - total).toFixed(2))
      );

      setSaleForm((prev) => ({ ...prev, saleDiscount: extraDiscount }));
      setSaleItems(
        parsedItems.map((it, idx) => {
          const matchedProd = resolveProductFromCatalog(
            products,
            it.product_id,
            it.product_name
          );
          return {
            tempId: `edit-${s.id}-${it.product_id || "item"}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
            productId: matchedProd ? matchedProd.id : it.product_id,
            productName: matchedProd
              ? formatProductLabel(matchedProd)
              : formatCompactSaleItemLabel(it.product_name),
            quantity: Number(it.quantity) || 1,
            unitPrice: Number(it.unit_price) || 0,
            discount: Math.max(0, Number(it.discount) || 0),
          };
        })
      );
      setSaleItemForm(emptySaleItemForm);
      return;
    }

    const inferredDiscount =
      s.discount != null
        ? Math.max(0, Number(s.discount) || 0)
        : Math.max(0, Number((qty * unitPrice - total).toFixed(2)));
    const matchedSingle = resolveProductFromCatalog(
      products,
      s.product_id,
      s.product_name
    );

    setSaleItems([
      {
        tempId: `edit-single-${s.id}-${s.product_id || "item"}`,
        productId: matchedSingle ? matchedSingle.id : s.product_id,
        productName: matchedSingle
          ? formatProductLabel(matchedSingle)
          : formatCompactSaleItemLabel(s.product_name),
        quantity: qty,
        unitPrice,
        discount: inferredDiscount,
      },
    ]);
    setSaleItemForm(emptySaleItemForm);
  }

  function buildEffectiveSaleLines() {
    const baseLines = saleItems.map((it) => {
      const matched = resolveProductFromCatalog(
        products,
        it.productId,
        it.productName
      );
      return {
        productId: matched ? matched.id : it.productId,
        productName: matched
          ? formatProductLabel(matched)
          : formatCompactSaleItemLabel(it.productName),
        quantity: Number(it.quantity) || 0,
        unitPrice: Number(it.unitPrice) || 0,
        discount: Math.max(0, Number(it.discount) || 0),
      };
    });

    const selected = products.find(
      (p) => String(p.id) === String(saleItemForm.productId)
    );
    const qty = Number(saleItemForm.quantity) || 0;
    const unitPrice = Number(saleItemForm.unitPrice) || 0;
    const discount = Math.max(0, Number(saleItemForm.discount) || 0);

    if (selected && qty > 0) {
      return [
        ...baseLines,
        {
          productId: selected.id,
          productName: formatProductLabel(selected),
          quantity: qty,
          unitPrice,
          discount,
        },
      ];
    }

    return baseLines;
  }

  async function saveSale(e) {
    e.preventDefault();
    if (savingSale) return;

    const lines = buildEffectiveSaleLines();
    if (lines.length === 0) {
      alert("Selecciona un modelo para registrar la venta.");
      return;
    }

    for (const line of lines) {
      const gross = line.quantity * line.unitPrice;
      if (line.quantity <= 0) {
        alert("La cantidad de cada producto debe ser mayor a 0.");
        return;
      }
      if (line.discount > gross) {
        alert(
          `El descuento de ${line.productName} ($${line.discount.toFixed(2)}) no puede ser mayor a su subtotal ($${gross.toFixed(2)}).`
        );
        return;
      }
    }

    const itemsNetTotal = lines.reduce(
      (sum, it) =>
        sum + calculateItemTotal(it.quantity, it.unitPrice, it.discount),
      0
    );
    const generalDiscount = Math.max(0, Number(saleForm.saleDiscount) || 0);
    if (generalDiscount > itemsNetTotal) {
      alert(
        `El descuento ($${generalDiscount.toFixed(2)}) no puede ser mayor al total parcial ($${itemsNetTotal.toFixed(2)}).`
      );
      return;
    }

    const finalTotal = Math.max(0, itemsNetTotal - generalDiscount);
    const totalQuantity = lines.reduce((sum, it) => sum + it.quantity, 0);

    setSavingSale(true);
    try {
      const oldDeductions =
        editingSaleId !== null
          ? extractSaleQuantitiesByProduct(
              sales.find((item) => item.id === editingSaleId),
              products
            )
          : new Map();

      const newDeductions = new Map();
      lines.forEach((it) => {
        const matched = resolveProductFromCatalog(
          products,
          it.productId,
          it.productName
        );
        const key = matched
          ? String(matched.id)
          : it.productId != null
            ? String(it.productId)
            : null;
        if (key) {
          newDeductions.set(key, (newDeductions.get(key) || 0) + it.quantity);
        }
      });

      for (const [prodId, neededQty] of newDeductions.entries()) {
        const prodObj = products.find((p) => String(p.id) === prodId);
        if (prodObj) {
          const currentStock = Number(prodObj.stock) || 0;
          const effectiveAvail = currentStock + (oldDeductions.get(prodId) || 0);
          if (neededQty > effectiveAvail) {
            alert(
              `Stock insuficiente para ${formatProductLabel(prodObj)}. Disponible: ${effectiveAvail}`
            );
            setSavingSale(false);
            return;
          }
        }
      }

      const hasItemDiscount = lines.some((it) => (Number(it.discount) || 0) > 0);
      const isMultiItem =
        lines.length > 1 || generalDiscount > 0 || hasItemDiscount;
      const storedProductName = isMultiItem
        ? serializeSaleItems(lines)
        : lines[0].productName;
      const storedProductId =
        lines.length === 1 ? lines[0].productId : lines[0]?.productId || null;
      const storedUnitPrice =
        lines.length === 1 ? lines[0].unitPrice : lines[0]?.unitPrice || 0;

      const customerNameClean =
        saleForm.customerName.trim() || "Cliente general";
      const customerPhoneClean = saleForm.customerPhone.trim() || "";
      const customerCityClean = saleForm.customerCity.trim() || "";

      const payload = {
        product_id: storedProductId,
        product_name: storedProductName,
        customer_name: customerNameClean,
        quantity: totalQuantity,
        unit_price: storedUnitPrice,
        total: finalTotal,
      };

      const stockDeltas = new Map();
      const allTouchedIds = new Set([
        ...oldDeductions.keys(),
        ...newDeductions.keys(),
      ]);
      for (const prodId of allTouchedIds) {
        const restored = oldDeductions.get(prodId) || 0;
        const deducted = newDeductions.get(prodId) || 0;
        const netDelta = restored - deducted;
        if (netDelta !== 0) {
          stockDeltas.set(prodId, netDelta);
        }
      }

      if (editingSaleId !== null) {
        const { error: updateError } = await supabase
          .from("sales")
          .update(payload)
          .eq("id", editingSaleId);

        if (updateError) throw updateError;
        await applyStockDeltas(stockDeltas, products);
      } else {
        const { error: saleError } = await supabase
          .from("sales")
          .insert([payload]);

        if (saleError) throw saleError;
        await applyStockDeltas(stockDeltas, products);

        if (saleForm.sendToOrders) {
          const orderPayload = {
            product_id: storedProductId,
            customer_name: customerNameClean,
            customer_phone: customerPhoneClean || null,
            customer_city: customerCityClean || null,
            product_name: formatSaleItemsForOrder(storedProductName),
            quantity: totalQuantity,
            total: finalTotal,
            status: "Apartado / Por pagar",
            delivery_type: "Envío / Courier",
            notes: null,
          };
          await writeWithFallbackColumns("orders", orderPayload);
        }
      }

      await syncCustomerFromFlow({
        name: customerNameClean,
        phone: customerPhoneClean,
        city: customerCityClean,
      });

      setEditingSaleId(null);
      setShowSaleForm(false);
      setSaleForm(emptySaleForm);
      setShowSaleCustomerExtra(false);
      setSaleItemForm(emptySaleItemForm);
      setSaleItems([]);
      setSaleProductFilter("");
      await syncLinkedModules();
    } catch (error) {
      console.error("Error guardando venta:", error);
      alert("No se pudo guardar la venta: " + error.message);
      await syncLinkedModules();
    } finally {
      setSavingSale(false);
    }
  }

  async function deleteSale(id) {
    if (
      !window.confirm(
        "¿Seguro que deseas eliminar esta venta? El stock volverá al inventario."
      )
    ) {
      return;
    }

    try {
      const saleToDelete = sales.find((s) => String(s.id) === String(id));
      const restoreQuantities = extractSaleQuantitiesByProduct(
        saleToDelete,
        products
      );

      const { error: deleteError } = await supabase
        .from("sales")
        .delete()
        .eq("id", id);

      if (deleteError) throw deleteError;

      await applyStockDeltas(restoreQuantities, products);
      if (String(editingSaleId) === String(id)) {
        setEditingSaleId(null);
        setSaleForm(emptySaleForm);
        setShowSaleCustomerExtra(false);
        setSaleItemForm(emptySaleItemForm);
        setSaleItems([]);
      }
      await syncLinkedModules();
    } catch (error) {
      console.error("Error eliminando venta y restaurando stock:", error);
      alert(
        "Se eliminó o falló al restaurar el stock: " +
          (error.message || "Revisa permisos en Supabase")
      );
      await syncLinkedModules();
    }
  }

  // CRUD Pedidos
  function startEditOrder(o) {
    const matchedProd = resolveProductFromCatalog(
      products,
      o.product_id,
      o.product_name
    );
    const matchedCustomer = customers.find((c) => {
      const label = String(c.full_name || c.name || "")
        .trim()
        .toLowerCase();
      return label === String(o.customer_name || "").trim().toLowerCase();
    });
    const qty = Number(o.quantity) || 1;
    const totalVal = Number(o.total) || 0;
    const unitPriceVal = matchedProd
      ? Number(matchedProd.price) || 0
      : qty > 0
        ? Number((totalVal / qty).toFixed(2))
        : 0;

    const rawNote = String(o.notes || o.tracking_note || "").trim();
    const deliveryVal =
      o.delivery_type ||
      (rawNote.toLowerCase().includes("entrega personal")
        ? "Entrega personal"
        : "Envío / Courier");
    const cleanNote = rawNote
      .replace(/^Envío \/ Courier\s*·?\s*/i, "")
      .replace(/^Entrega personal\s*·?\s*/i, "")
      .trim();

    const phoneVal = o.customer_phone || matchedCustomer?.phone || "";
    const cityVal = o.customer_city || matchedCustomer?.city || "";

    setEditingOrderId(o.id);
    setShowOrderForm(true);
    setShowOrderCustomerExtra(Boolean(phoneVal || cityVal));
    setOrderForm({
      productId: matchedProd ? String(matchedProd.id) : "",
      customerName: o.customer_name || "",
      customerPhone: phoneVal,
      customerCity: cityVal,
      productName: matchedProd
        ? formatProductLabel(matchedProd)
        : formatCompactSaleItemLabel(o.product_name) || "",
      quantity: qty,
      unitPrice: unitPriceVal,
      total: totalVal,
      status: normalizeOrderStatus(o.status),
      deliveryType: deliveryVal,
      trackingNote: cleanNote,
    });
  }

  async function saveOrder(e) {
    e.preventDefault();
    if (savingOrder) return;

    const selectedProd = products.find(
      (p) => String(p.id) === String(orderForm.productId)
    );
    const qty = Number(orderForm.quantity) || 1;
    const unitPrice = Number(orderForm.unitPrice) || 0;
    const computedTotal =
      Number(orderForm.total) > 0
        ? Number(orderForm.total)
        : Number((qty * unitPrice).toFixed(2));
    const finalLabel = selectedProd
      ? formatProductLabel(selectedProd)
      : formatCompactSaleItemLabel(orderForm.productName).trim();

    if (!finalLabel) {
      alert("Selecciona un modelo o escribe el detalle del pedido.");
      return;
    }

    if (qty <= 0) {
      alert("La cantidad del pedido debe ser mayor a 0.");
      return;
    }

    const customerNameClean = orderForm.customerName.trim() || "Cliente general";
    const customerPhoneClean = orderForm.customerPhone.trim() || "";
    const customerCityClean = orderForm.customerCity.trim() || "";
    const finalStatus = normalizeOrderStatus(orderForm.status);

    setSavingOrder(true);
    try {
      await syncCustomerFromFlow({
        name: customerNameClean,
        phone: customerPhoneClean,
        city: customerCityClean,
      });

      const existingOrder =
        editingOrderId !== null
          ? orders.find((item) => String(item.id) === String(editingOrderId))
          : null;

      if (isOrderCancelled(finalStatus)) {
        const orderToReturn = existingOrder || {
          product_id: selectedProd ? selectedProd.id : null,
          product_name: finalLabel,
          quantity: qty,
          customer_name: customerNameClean,
          total: computedTotal,
        };

        await returnOrderUnitsToStock(orderToReturn, products);
        await maybeCancelLinkedSale(orderToReturn, products);

        if (editingOrderId !== null) {
          const { error } = await supabase
            .from("orders")
            .delete()
            .eq("id", editingOrderId);
          if (error) throw error;
        }
      } else if (isOrderDelivered(finalStatus)) {
        if (editingOrderId !== null) {
          const { error } = await supabase
            .from("orders")
            .delete()
            .eq("id", editingOrderId);
          if (error) throw error;
        }
      } else {
        const deliveryPart = orderForm.deliveryType || "Envío / Courier";
        const notePart = String(orderForm.trackingNote || "").trim();
        const combinedNotes = [deliveryPart, notePart]
          .filter(Boolean)
          .join(" · ");

        const payload = {
          product_id: selectedProd ? selectedProd.id : null,
          customer_name: customerNameClean,
          customer_phone: customerPhoneClean || null,
          customer_city: customerCityClean || null,
          product_name: finalLabel,
          quantity: qty,
          total: computedTotal,
          status: finalStatus,
          delivery_type: deliveryPart,
          notes: combinedNotes || null,
        };

        await writeWithFallbackColumns("orders", payload, editingOrderId);
      }

      setEditingOrderId(null);
      setShowOrderForm(false);
      setOrderForm(emptyOrderForm);
      setShowOrderCustomerExtra(false);
      setOrderProductFilter("");
      await syncLinkedModules();
    } catch (error) {
      console.error("Error guardando pedido:", error);
      alert("No se pudo guardar el pedido: " + error.message);
      await syncLinkedModules();
    } finally {
      setSavingOrder(false);
    }
  }

  async function updateOrderStatus(id, status) {
    const cleanStatus = normalizeOrderStatus(status);
    const targetOrder = orders.find((o) => String(o.id) === String(id));

    try {
      if (isOrderCancelled(cleanStatus)) {
        await returnOrderUnitsToStock(targetOrder, products);
        await maybeCancelLinkedSale(targetOrder, products);

        const { error } = await supabase.from("orders").delete().eq("id", id);
        if (error) throw error;
        setOrders((prev) => prev.filter((o) => String(o.id) !== String(id)));
      } else if (isOrderDelivered(cleanStatus)) {
        const { error } = await supabase.from("orders").delete().eq("id", id);
        if (error) throw error;
        setOrders((prev) => prev.filter((o) => String(o.id) !== String(id)));
      } else {
        const { error } = await supabase
          .from("orders")
          .update({ status: cleanStatus })
          .eq("id", id);
        if (error) throw error;
        setOrders((prev) =>
          prev.map((o) =>
            String(o.id) === String(id) ? { ...o, status: cleanStatus } : o
          )
        );
      }
      await syncLinkedModules();
    } catch (error) {
      console.error("Error actualizando pedido:", error);
      alert("No se pudo actualizar el estado: " + error.message);
      await syncLinkedModules();
    }
  }

  async function deleteOrder(id) {
    if (!window.confirm("¿Seguro que deseas eliminar este pedido?")) return;
    try {
      const { error } = await supabase.from("orders").delete().eq("id", id);
      if (error) throw error;

      if (String(editingOrderId) === String(id)) {
        setEditingOrderId(null);
        setOrderForm(emptyOrderForm);
        setShowOrderCustomerExtra(false);
      }
      await syncLinkedModules();
    } catch (error) {
      console.error("Error eliminando pedido:", error);
      alert("No se pudo eliminar el pedido: " + error.message);
    }
  }

  // CRUD Clientes
  function startEditCustomer(c) {
    setEditingCustomerId(c.id);
    setCustomerForm({
      fullName: c.full_name || c.name || "",
      phone: c.phone || "",
      email: c.email || "",
      city: c.city || "",
      notes:
        String(c.notes || "").trim().toLowerCase() ===
        "registrado desde ventas / pedidos"
          ? ""
          : c.notes || "",
    });
    setShowCustomerForm(true);
  }

  async function saveCustomer(e) {
    e.preventDefault();
    if (savingCustomer) return;

    setSavingCustomer(true);
    try {
      const cleanName = customerForm.fullName.trim();
      const payload = {
        name: cleanName,
        full_name: cleanName,
        phone: customerForm.phone.trim() || null,
        email: customerForm.email.trim() || null,
        city: customerForm.city.trim() || null,
        notes: customerForm.notes.trim() || null,
      };

      const { data } = await writeWithFallbackColumns(
        "customers",
        payload,
        editingCustomerId
      );

      const normalizedRow = normalizeCustomerRecord(data, cleanName);

      if (editingCustomerId !== null) {
        setCustomers((prev) =>
          prev.map((item) =>
            item.id === editingCustomerId ? normalizedRow : item
          )
        );
        setEditingCustomerId(null);
      } else {
        setCustomers((prev) => [normalizedRow, ...prev]);
      }

      setCustomerForm(emptyCustomerForm);
      setShowCustomerForm(false);
    } catch (error) {
      console.error("Error guardando cliente:", error);
      alert("No se pudo guardar el cliente: " + error.message);
    } finally {
      setSavingCustomer(false);
    }
  }

  async function deleteCustomer(id) {
    if (!window.confirm("¿Seguro que deseas eliminar este cliente?")) return;
    try {
      const { error } = await supabase.from("customers").delete().eq("id", id);
      if (error) throw error;
      setCustomers((prev) => prev.filter((c) => c.id !== id));
      if (editingCustomerId === id) {
        setEditingCustomerId(null);
        setCustomerForm(emptyCustomerForm);
        setShowCustomerForm(false);
      }
    } catch (error) {
      console.error("Error eliminando cliente:", error);
      alert("No se pudo eliminar el cliente: " + error.message);
    }
  }

  // CRUD Proveedores
  function startEditSupplier(s) {
    setEditingSupplierId(s.id);
    setSupplierForm({
      name: s.name || "",
      contactName: s.contact_name || "",
      phone: s.phone || "",
      email: s.email || "",
      category: s.category || "Materia prima",
    });
    setShowSupplierForm(true);
  }

  async function saveSupplier(e) {
    e.preventDefault();
    if (savingSupplier) return;

    setSavingSupplier(true);
    try {
      const payload = {
        name: supplierForm.name.trim(),
        contact_name: supplierForm.contactName.trim() || null,
        phone: supplierForm.phone.trim() || null,
        email: supplierForm.email.trim() || null,
        category: supplierForm.category.trim() || "Materia prima",
      };

      const { data } = await writeWithFallbackColumns(
        "suppliers",
        payload,
        editingSupplierId
      );

      if (editingSupplierId !== null) {
        setSuppliers((prev) =>
          prev.map((item) => (item.id === editingSupplierId ? data : item))
        );
        setEditingSupplierId(null);
      } else {
        setSuppliers((prev) => [data, ...prev]);
      }

      setSupplierForm(emptySupplierForm);
      setShowSupplierForm(false);
    } catch (error) {
      console.error("Error guardando proveedor:", error);
      alert("No se pudo guardar el proveedor: " + error.message);
    } finally {
      setSavingSupplier(false);
    }
  }

  async function deleteSupplier(id) {
    if (!window.confirm("¿Seguro que deseas eliminar este proveedor?")) return;
    try {
      const { error } = await supabase.from("suppliers").delete().eq("id", id);
      if (error) throw error;
      setSuppliers((prev) => prev.filter((s) => s.id !== id));
      if (editingSupplierId === id) {
        setEditingSupplierId(null);
        setSupplierForm(emptySupplierForm);
        setShowSupplierForm(false);
      }
    } catch (error) {
      console.error("Error eliminando proveedor:", error);
      alert("No se pudo eliminar el proveedor: " + error.message);
    }
  }

  // CRUD Gastos unificado (soporta Materia prima / Fabricación + ajuste de stock + fuente de pago)
  function startEditExpense(g) {
    const cleanLabel = stripExpenseMeta(getExpenseLabel(g));
    const meta =
      g.meta ||
      parseExpenseMeta(g.notes) ||
      parseExpenseMeta(g.description) ||
      {};
    const matchedProd = resolveProductFromCatalog(
      products,
      meta.productId,
      cleanLabel
    );

    const normalizedCat =
      g.category === "Mano de obra" ? "Fabricación" : g.category || "Operativo";

    setEditingExpenseId(g.id);
    setShowExpenseForm(true);
    setShowExpenseStockLink(Boolean(matchedProd || meta.productId || meta.addStock));
    setExpenseForm({
      concept: cleanLabel,
      description: cleanLabel,
      category: normalizedCat,
      paymentSource: g.paymentSource || meta.paymentSource || "capital",
      amount: Number(g.amount) || 0,
      expenseDate: g.expense_date || new Date().toISOString().slice(0, 10),
      productId: matchedProd
        ? String(matchedProd.id)
        : meta.productId
          ? String(meta.productId)
          : "",
      quantity: Number(meta.quantity) || 1,
      unitCost:
        Number(meta.unitCost) || (matchedProd ? Number(matchedProd.cost) : 0),
      addStock: meta.addStock !== undefined ? Boolean(meta.addStock) : false,
    });
  }

  async function saveExpense(e) {
    e.preventDefault();
    if (savingExpense) return;

    const isProdCat = isProductionCategory(expenseForm.category);
    const selectedProd = products.find(
      (p) => String(p.id) === String(expenseForm.productId)
    );
    const qty = Math.max(1, Number(expenseForm.quantity) || 1);
    const unitCost = Math.max(0, Number(expenseForm.unitCost) || 0);
    const shouldAddStock =
      isProdCat && Boolean(selectedProd) && Boolean(expenseForm.addStock);

    const computedProdAmount = Number((qty * unitCost).toFixed(2));
    const finalAmount =
      isProdCat &&
      selectedProd &&
      computedProdAmount > 0 &&
      Number(expenseForm.amount) <= 0
        ? computedProdAmount
        : Math.max(0, Number(expenseForm.amount) || 0);

    const defaultConcept = selectedProd
      ? `${expenseForm.category}: ${formatProductLabel(selectedProd)} x${qty}`
      : "";

    const cleanLabel = String(
      expenseForm.concept || expenseForm.description || defaultConcept
    ).trim();

    if (!cleanLabel) {
      alert("Escribe un concepto o selecciona un modelo.");
      return;
    }

    setSavingExpense(true);
    try {
      const oldExpense =
        editingExpenseId !== null
          ? expenses.find((item) => String(item.id) === String(editingExpenseId))
          : null;
      const oldMeta =
        oldExpense?.meta ||
        parseExpenseMeta(oldExpense?.notes) ||
        parseExpenseMeta(oldExpense?.description) ||
        null;

      const oldAddedStock =
        oldMeta && oldMeta.addStock && oldMeta.productId
          ? Number(oldMeta.quantity) || 0
          : 0;
      const oldProdId = oldMeta?.productId ? String(oldMeta.productId) : null;

      const newProdId =
        shouldAddStock && selectedProd ? String(selectedProd.id) : null;
      const newAddedStock = newProdId ? qty : 0;

      const paymentSource = expenseForm.paymentSource || "capital";

      const metaObj = {
        productId: selectedProd ? selectedProd.id : null,
        quantity: qty,
        unitCost,
        addStock: shouldAddStock,
        paymentSource,
      };
      const metaTag = ` [META:${JSON.stringify(metaObj)}]`;

      const payload = {
        concept: cleanLabel,
        description: `${cleanLabel}${metaTag}`,
        category: expenseForm.category || "Operativo",
        payment_source: paymentSource,
        amount: finalAmount,
        expense_date:
          expenseForm.expenseDate || new Date().toISOString().slice(0, 10),
      };

      await writeWithFallbackColumns("expenses", payload, editingExpenseId);

      const deltas = new Map();
      if (oldProdId && oldAddedStock > 0) {
        deltas.set(oldProdId, (deltas.get(oldProdId) || 0) - oldAddedStock);
      }
      if (newProdId && newAddedStock > 0) {
        deltas.set(newProdId, (deltas.get(newProdId) || 0) + newAddedStock);
      }
      if (deltas.size > 0) {
        await applyStockDeltas(deltas, products);
      }

      if (selectedProd && isProdCat && unitCost > 0) {
        await supabase
          .from("products")
          .update({ cost: unitCost })
          .eq("id", selectedProd.id);
      }

      setEditingExpenseId(null);
      setShowExpenseForm(false);
      setShowExpenseStockLink(false);
      setExpenseForm(emptyExpenseForm);
      setExpenseProductFilter("");
      await syncLinkedModules();
    } catch (error) {
      console.error("Error guardando gasto:", error);
      alert("No se pudo guardar el gasto: " + error.message);
    } finally {
      setSavingExpense(false);
    }
  }

  async function deleteExpense(id) {
    if (!window.confirm("¿Seguro que deseas eliminar este gasto?")) return;
    try {
      const expenseToDelete = expenses.find(
        (g) => String(g.id) === String(id)
      );
      const meta =
        expenseToDelete?.meta ||
        parseExpenseMeta(expenseToDelete?.notes) ||
        parseExpenseMeta(expenseToDelete?.description) ||
        null;

      const { error } = await supabase.from("expenses").delete().eq("id", id);
      if (error) throw error;

      if (meta && meta.addStock && meta.productId) {
        const revertQty = Number(meta.quantity) || 0;
        if (revertQty > 0) {
          await applyStockDeltas(
            new Map([[String(meta.productId), -revertQty]]),
            products
          );
        }
      }

      if (editingExpenseId === id) {
        setEditingExpenseId(null);
        setExpenseForm(emptyExpenseForm);
      }
      await syncLinkedModules();
    } catch (error) {
      console.error("Error eliminando gasto:", error);
      alert("No se pudo eliminar el gasto: " + error.message);
    }
  }

  // Gestión de usuarios
  async function updateUserProfile(userId, updates) {
    try {
      const { error } = await supabase
        .from("profiles")
        .update(updates)
        .eq("id", userId);
      if (error) throw error;
      setUsersList((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, ...updates } : u))
      );
    } catch (error) {
      console.error("Error actualizando usuario:", error);
      alert("No se pudo actualizar el usuario: " + error.message);
    }
  }

  async function deleteUserProfile(userId) {
    if (userId === currentUserId) {
      alert("No puedes eliminar tu propio perfil activo.");
      return;
    }
    if (!window.confirm("¿Seguro que deseas eliminar este perfil de usuario?"))
      return;
    try {
      const { error } = await supabase
        .from("profiles")
        .delete()
        .eq("id", userId);
      if (error) throw error;
      setUsersList((prev) => prev.filter((u) => u.id !== userId));
    } catch (error) {
      console.error("Error eliminando perfil:", error);
      alert("No se pudo eliminar el perfil: " + error.message);
    }
  }

  async function handleUpdatePassword(e) {
    e.preventDefault();
    if (newPassword.length < 6) {
      alert("La contraseña debe tener al menos 6 caracteres.");
      return;
    }

    setUpdatingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (error) throw error;

      alert("¡Contraseña actualizada! Ya puedes usar tu nueva clave.");
      setIsResettingPassword(false);
      setNewPassword("");
    } catch (error) {
      console.error("Error actualizando contraseña:", error);
      alert("No se pudo actualizar la contraseña: " + error.message);
    } finally {
      setUpdatingPassword(false);
    }
  }

  async function logout() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      alert("No se pudo cerrar sesión: " + error.message);
      return;
    }
    setCurrentUserId(null);
    setProfile(null);
    setIsResettingPassword(false);
    setProducts([]);
    setSales([]);
    setOrders([]);
    setCustomers([]);
    setSuppliers([]);
    setExpenses([]);
    setUsersList([]);
  }

  if (checking) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#f5f7f1",
          color: "#435332",
          fontSize: "20px",
        }}
      >
        Cargando LABODY.EC... 💚
      </div>
    );
  }

  if (isResettingPassword) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#f5f7f1",
          padding: "20px",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: "380px",
            background: "#ffffff",
            border: "1px solid #e2e8d8",
            borderRadius: "15px",
            padding: "24px",
          }}
        >
          <h2 style={{ marginTop: 0, color: "#2b3322" }}>Nueva contraseña</h2>
          <p style={{ color: "#6c7860", fontSize: "13px" }}>
            Escribe tu nueva clave para acceder a LABODY.EC.
          </p>
          <form
            onSubmit={handleUpdatePassword}
            style={{ display: "grid", gap: "12px" }}
          >
            <input
              type="password"
              required
              minLength={6}
              placeholder="Mínimo 6 caracteres"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "8px",
                border: "1px solid #d2dac7",
              }}
            />
            <button
              type="submit"
              className="primary"
              disabled={updatingPassword}
            >
              {updatingPassword ? "Guardando..." : "Guardar nueva contraseña"}
            </button>
            <button
              type="button"
              className="secondary"
              onClick={() => {
                setIsResettingPassword(false);
                setNewPassword("");
              }}
            >
              Cancelar
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <Login
        onLogin={async (loggedProfile) => {
          const {
            data: { session },
          } = await supabase.auth.getSession();
          setCurrentUserId(session?.user?.id || null);
          setProfile(loggedProfile);
          await loadAllData();
        }}
      />
    );
  }

  const effectiveLinesForPreview = buildEffectiveSaleLines();
  const previewSaleSubtotal = effectiveLinesForPreview.reduce(
    (sum, it) =>
      sum + (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0),
    0
  );
  const previewItemsDiscount = effectiveLinesForPreview.reduce(
    (sum, it) => sum + Math.max(0, Number(it.discount) || 0),
    0
  );
  const previewGeneralDiscount = Math.max(0, Number(saleForm.saleDiscount) || 0);
  const previewTotalDiscount = previewItemsDiscount + previewGeneralDiscount;
  const previewSaleTotal = Math.max(
    0,
    previewSaleSubtotal - previewTotalDiscount
  );

  const currentMonthSalesRows = [];
  const pastSaleFoldersMap = {};

  sales.forEach((s) => {
    const mKey = getMonthKey(s.created_at || s.sale_date) || currentMonthKey;
    const rows = buildSaleDisplayRows(s, products);
    if (mKey === currentMonthKey) {
      currentMonthSalesRows.push(...rows);
    } else {
      if (!pastSaleFoldersMap[mKey]) {
        pastSaleFoldersMap[mKey] = {
          monthKey: mKey,
          label: formatMonthLabel(mKey),
          rows: [],
          totalAmount: 0,
        };
      }
      pastSaleFoldersMap[mKey].rows.push(...rows);
      pastSaleFoldersMap[mKey].totalAmount += Number(s.total) || 0;
    }
  });

  const pastSaleFolders = Object.values(pastSaleFoldersMap).sort((a, b) =>
    b.monthKey.localeCompare(a.monthKey)
  );

  const currentMonthExpenses = [];
  const pastExpenseFoldersMap = {};

  expenses.forEach((g) => {
    const mKey =
      getMonthKey(g.expense_date || g.created_at) || currentMonthKey;
    if (mKey === currentMonthKey) {
      currentMonthExpenses.push(g);
    } else {
      if (!pastExpenseFoldersMap[mKey]) {
        pastExpenseFoldersMap[mKey] = {
          monthKey: mKey,
          label: formatMonthLabel(mKey),
          items: [],
          totalAmount: 0,
        };
      }
      pastExpenseFoldersMap[mKey].items.push(g);
      pastExpenseFoldersMap[mKey].totalAmount += Number(g.amount) || 0;
    }
  });

  const pastExpenseFolders = Object.values(pastExpenseFoldersMap).sort((a, b) =>
    b.monthKey.localeCompare(a.monthKey)
  );

  const isExpenseProdMode = isProductionCategory(expenseForm.category);

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">L</div>
          <div>
            <h2>
              LABODY<span>.EC</span>
            </h2>
            <small>FASHION MANAGEMENT</small>
          </div>
        </div>

        <p className="menu-label">MENÚ PRINCIPAL</p>

        <nav>
          {menu.map(([name, icon]) => (
            <button
              key={name}
              className={`nav-item ${page === name ? "active" : ""}`}
              onClick={() => {
                setPage(name);
                setShowForm(false);
                resetEdits();
                syncLinkedModules();
                if (name === "Clientes") fetchCustomers();
                if (name === "Proveedores") fetchSuppliers();
                if (name === "Usuarios") fetchUsers();
              }}
            >
              <span>{icon}</span>
              {name}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="user-avatar">
            {profile.role === "admin" ? "A" : "E"}
          </div>
          <div>
            <strong>
              {profile.full_name ||
                (profile.role === "admin" ? "Administradora" : "Empleado")}
            </strong>
            <small>
              {profile.role === "admin"
                ? "Administradora"
                : "Empleado autorizado"}
            </small>
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <span className="breadcrumb">LABODY.EC / {page}</span>
            <h1>{page === "Inicio" ? "¡Hola! Bienvenida 💚" : page}</h1>
          </div>

          <div className="top-user">
            <span>♡</span>
            <div className="user-avatar">
              {profile.role === "admin" ? "A" : "E"}
            </div>
            <button className="secondary" onClick={logout}>
              Salir
            </button>
          </div>
        </header>

        {page === "Inicio" && (
          <>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(135px, 1fr))",
                gap: "10px",
                marginBottom: "18px",
              }}
            >
              <button
                type="button"
                className="primary"
                onClick={() => {
                  resetEdits();
                  setShowSaleForm(true);
                  setPage("Ventas");
                }}
                style={{
                  padding: "12px 14px",
                  borderRadius: "12px",
                  fontWeight: "700",
                  fontSize: "14px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                }}
              >
                🛍 + Nueva venta
              </button>

              <button
                type="button"
                className="secondary"
                onClick={() => {
                  resetEdits();
                  setPage("Pedidos");
                }}
                style={{
                  padding: "12px 14px",
                  borderRadius: "12px",
                  fontWeight: "700",
                  fontSize: "14px",
                  background: "#ffffff",
                  border: "1px solid #d2dac7",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                }}
              >
                <span>📋 Pedidos</span>
                {activeOrders.length > 0 && (
                  <span
                    style={{
                      padding: "1px 7px",
                      borderRadius: "999px",
                      background: "#5c6f46",
                      color: "#ffffff",
                      fontSize: "11px",
                      fontWeight: "700",
                    }}
                  >
                    {activeOrders.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                className="secondary"
                onClick={() => {
                  resetEdits();
                  setPage("Gastos");
                }}
                style={{
                  padding: "12px 14px",
                  borderRadius: "12px",
                  fontWeight: "700",
                  fontSize: "14px",
                  background: "#ffffff",
                  border: "1px solid #d2dac7",
                }}
              >
                💳 + Gasto
              </button>

              <button
                type="button"
                className="secondary"
                onClick={() => {
                  resetEdits();
                  setShowForm(true);
                  setPage("Inventario");
                }}
                style={{
                  padding: "12px 14px",
                  borderRadius: "12px",
                  fontWeight: "700",
                  fontSize: "14px",
                  background: "#ffffff",
                  border: "1px solid #d2dac7",
                }}
              >
                📦 + Producto
              </button>
            </div>

            <h3 className="section-title" style={{ marginTop: 0 }}>
              Resumen de tu negocio
            </h3>

            <div className="stats">
              <Stat
                icon="📦"
                title="Unidades en stock"
                value={totalStock}
              />
              <Stat
                icon="💰"
                title="Costo de inventario"
                value={`$${stockValue.toFixed(2)}`}
                sub={`Venta est.: $${retailStockValue.toFixed(2)}`}
              />
              <Stat
                icon="⚡"
                title="Ventas de hoy"
                value={`$${todaySalesAmount.toFixed(2)}`}
                sub={`Semana: $${weekSalesAmount.toFixed(2)}`}
              />
              <Stat
                icon="📅"
                title="Ventas del mes"
                value={`$${currentMonthSalesAmount.toFixed(2)}`}
              />
              <Stat
                icon="📈"
                title="Utilidad neta"
                value={`$${currentMonthNetBalance.toFixed(2)}`}
              />
              <div
                className="stat-card"
                style={{ position: "relative", alignItems: "center" }}
              >
                <div className="stat-icon">🏦</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <small>Capital LABODY</small>
                  {!addingCapitalHome && !editingCapitalHome ? (
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "5px",
                      }}
                    >
                      <strong>${remainingCapitalBalance.toFixed(2)}</strong>
                      <button
                        type="button"
                        title="Abonar al capital"
                        aria-label="Abonar al capital"
                        onClick={() => {
                          setEditingCapitalHome(false);
                          setCapitalDepositDraft("");
                          setAddingCapitalHome(true);
                        }}
                        style={{
                          width: "20px",
                          height: "20px",
                          minWidth: "20px",
                          padding: 0,
                          borderRadius: "50%",
                          border: "1px solid #cdd8be",
                          background: "#f4f7ee",
                          color: "#435332",
                          fontSize: "13px",
                          fontWeight: "700",
                          lineHeight: 1,
                          display: "inline-grid",
                          placeItems: "center",
                          cursor: "pointer",
                        }}
                      >
                        +
                      </button>
                      <button
                        type="button"
                        title="Corregir saldo de capital"
                        aria-label="Corregir saldo de capital"
                        onClick={() => {
                          setAddingCapitalHome(false);
                          setCapitalDepositDraft(
                            remainingCapitalBalance.toFixed(2)
                          );
                          setEditingCapitalHome(true);
                        }}
                        style={{
                          width: "20px",
                          height: "20px",
                          minWidth: "20px",
                          padding: 0,
                          borderRadius: "50%",
                          border: "1px solid #e2e8d8",
                          background: "#ffffff",
                          color: "#6c7860",
                          fontSize: "10.5px",
                          fontWeight: "700",
                          lineHeight: 1,
                          display: "inline-grid",
                          placeItems: "center",
                          cursor: "pointer",
                        }}
                      >
                        ✎
                      </button>
                    </div>
                  ) : (
                    <form
                      onSubmit={
                        addingCapitalHome
                          ? handleAddCapitalDeposit
                          : handleSetRemainingCapitalHome
                      }
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                        marginTop: "2px",
                      }}
                    >
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        autoFocus
                        placeholder="$"
                        value={capitalDepositDraft}
                        onChange={(e) => setCapitalDepositDraft(e.target.value)}
                        style={{
                          width: "68px",
                          padding: "3px 6px",
                          borderRadius: "6px",
                          border: "1px solid #5c6f46",
                          fontSize: "13px",
                          fontWeight: "600",
                        }}
                      />
                      <button
                        type="submit"
                        className="primary"
                        style={{
                          padding: "3px 7px",
                          borderRadius: "6px",
                          fontSize: "11px",
                        }}
                      >
                        ✓
                      </button>
                      <button
                        type="button"
                        className="secondary"
                        onClick={() => {
                          setAddingCapitalHome(false);
                          setEditingCapitalHome(false);
                          setCapitalDepositDraft("");
                        }}
                        style={{
                          padding: "3px 6px",
                          borderRadius: "6px",
                          fontSize: "11px",
                        }}
                      >
                        ×
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </div>

            <section
              className="panel"
              style={{ marginTop: "14px", padding: "12px 14px" }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "8px",
                }}
              >
                <h3
                  style={{
                    margin: 0,
                    fontSize: "13.5px",
                    fontWeight: "700",
                    color: "#2b3322",
                  }}
                >
                  🔥 Top modelos
                </h3>
                <button
                  type="button"
                  onClick={() => setPage("Reportes")}
                  style={{
                    background: "transparent",
                    border: "none",
                    color: "#435332",
                    fontSize: "11.5px",
                    fontWeight: "700",
                    cursor: "pointer",
                    padding: 0,
                  }}
                >
                  Ver reportes →
                </button>
              </div>

              {topModelsThisMonth.length > 0 ? (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(105px, 1fr))",
                    gap: "6px",
                  }}
                >
                  {topModelsThisMonth.map((item, idx) => (
                    <div
                      key={item.model}
                      style={{
                        padding: "7px 10px",
                        borderRadius: "9px",
                        background: idx === 0 ? "#edf1e6" : "#f9fbf6",
                        border: "1px solid #d7e0cb",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <span
                        style={{
                          fontSize: "12.5px",
                          fontWeight: "700",
                          color: "#2b3322",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        <span style={{ color: "#6c7860", fontWeight: "600" }}>
                          {idx + 1}.
                        </span>{" "}
                        {item.model}
                      </span>
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: "700",
                          padding: "1.5px 6px",
                          borderRadius: "999px",
                          background: idx === 0 ? "#5c6f46" : "#e3ead8",
                          color: idx === 0 ? "#ffffff" : "#435332",
                          flexShrink: 0,
                        }}
                      >
                        {item.qty}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ margin: 0, fontSize: "12.5px", color: "#6c7860" }}>
                  Aún no hay ventas este mes para el ranking.
                </p>
              )}
            </section>

            {/* Lista limpia de Tareas con confirmación al completar */}
            <section
              className="panel"
              style={{ marginTop: "14px", padding: "14px 16px" }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "10px",
                }}
              >
                <div
                  style={{ display: "flex", alignItems: "baseline", gap: "6px" }}
                >
                  <h3 style={{ margin: 0, fontSize: "15px" }}>Tareas</h3>
                  <span
                    style={{
                      fontSize: "12px",
                      color: "#6c7860",
                      fontWeight: "600",
                    }}
                  >
                    ({sortedHomeTasks.length})
                  </span>
                </div>
              </div>

              <form
                onSubmit={addHomeTask}
                style={{
                  display: "grid",
                  gap: "6px",
                  marginBottom: "10px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    gap: "6px",
                    alignItems: "center",
                  }}
                >
                  <input
                    type="text"
                    aria-label="Nueva tarea"
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    placeholder="Escribe una tarea..."
                    style={{
                      flex: 1,
                      padding: "8px 11px",
                      borderRadius: "10px",
                      border: "1px solid #d2dac7",
                      fontSize: "14px",
                      background: "#ffffff",
                    }}
                  />
                  <button
                    type="submit"
                    className="primary"
                    disabled={savingTask}
                    aria-label="Agregar tarea"
                    style={{
                      width: "38px",
                      height: "38px",
                      padding: 0,
                      borderRadius: "10px",
                      fontSize: "20px",
                      lineHeight: 1,
                      display: "grid",
                      placeItems: "center",
                      flexShrink: 0,
                    }}
                  >
                    +
                  </button>
                </div>

                <div
                  style={{
                    display: "flex",
                    gap: "5px",
                    alignItems: "center",
                    flexWrap: "wrap",
                  }}
                >
                  {[
                    ["Hoy", 0],
                    ["Mañana", 1],
                    ["+3d", 3],
                  ].map(([label, offset]) => {
                    const targetDate = addDaysToDateString(offset);
                    const active = taskDueDate === targetDate;
                    return (
                      <button
                        key={label}
                        type="button"
                        onClick={() => setTaskDueDate(targetDate)}
                        style={{
                          padding: "4px 9px",
                          borderRadius: "999px",
                          border: "1px solid #d2dac7",
                          background: active ? "#5c6f46" : "#f5f7f1",
                          color: active ? "#ffffff" : "#435332",
                          fontSize: "11px",
                          fontWeight: "600",
                          cursor: "pointer",
                        }}
                      >
                        {label}
                      </button>
                    );
                  })}

                  <input
                    type="date"
                    value={taskDueDate}
                    onChange={(e) => setTaskDueDate(e.target.value)}
                    aria-label="Fecha"
                    style={{
                      padding: "3px 8px",
                      borderRadius: "999px",
                      border: "1px solid #d2dac7",
                      fontSize: "11px",
                      background: "#ffffff",
                      color: "#435332",
                      marginLeft: "auto",
                    }}
                  />
                </div>
              </form>

              <div
                style={{
                  borderTop:
                    sortedHomeTasks.length > 0 ? "1px solid #edf1e6" : "none",
                }}
              >
                {sortedHomeTasks.map((task) => {
                  const badge = getDeadlineBadge(task.dueDate);
                  const isOverdue = badge.tone === "overdue";
                  const isToday = badge.tone === "today";
                  const isConfirming =
                    String(confirmingTaskId) === String(task.id);

                  return (
                    <div
                      key={task.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                        padding: "9px 2px",
                        borderBottom: "1px solid #edf1e6",
                        background: isConfirming ? "#f6f9f1" : "transparent",
                        borderRadius: isConfirming ? "8px" : 0,
                      }}
                    >
                      <button
                        type="button"
                        aria-label="Marcar tarea como completada"
                        onClick={() =>
                          setConfirmingTaskId(isConfirming ? null : task.id)
                        }
                        style={{
                          width: "21px",
                          height: "21px",
                          minWidth: "21px",
                          borderRadius: "50%",
                          border: isConfirming
                            ? "2px solid #5c6f46"
                            : "1.8px solid #7d8f69",
                          background: isConfirming ? "#edf1e6" : "#ffffff",
                          cursor: "pointer",
                          padding: 0,
                          display: "grid",
                          placeItems: "center",
                          fontSize: "11px",
                          color: "#435332",
                          fontWeight: "700",
                        }}
                      >
                        {isConfirming ? "?" : ""}
                      </button>

                      <div
                        style={{
                          flex: 1,
                          minWidth: 0,
                          textAlign: "left",
                        }}
                      >
                        <div
                          style={{
                            fontSize: "13.5px",
                            fontWeight: "600",
                            color: "#2b3322",
                            lineHeight: 1.3,
                            wordBreak: "break-word",
                          }}
                        >
                          {task.title}
                        </div>
                      </div>

                      {isConfirming ? (
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "5px",
                            flexShrink: 0,
                          }}
                        >
                          <span
                            style={{
                              fontSize: "11px",
                              color: "#435332",
                              fontWeight: "600",
                            }}
                          >
                            ¿Listo?
                          </span>
                          <button
                            type="button"
                            onClick={() => confirmAndCompleteTask(task)}
                            style={{
                              padding: "3px 9px",
                              borderRadius: "999px",
                              border: "none",
                              background: "#5c6f46",
                              color: "#ffffff",
                              fontSize: "11px",
                              fontWeight: "700",
                              cursor: "pointer",
                            }}
                          >
                            Sí
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmingTaskId(null)}
                            style={{
                              padding: "3px 8px",
                              borderRadius: "999px",
                              border: "1px solid #d2dac7",
                              background: "#ffffff",
                              color: "#5f6b53",
                              fontSize: "11px",
                              fontWeight: "600",
                              cursor: "pointer",
                            }}
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <span
                          style={{
                            padding: "2px 8px",
                            borderRadius: "999px",
                            fontSize: "11px",
                            fontWeight: "700",
                            whiteSpace: "nowrap",
                            flexShrink: 0,
                            background: isOverdue
                              ? "#fbeaea"
                              : isToday
                                ? "#fdf3dc"
                                : "#f3f6ee",
                            color: isOverdue
                              ? "#a33b3b"
                              : isToday
                                ? "#8a6214"
                                : "#5c6f46",
                          }}
                        >
                          {badge.label}
                        </span>
                      )}
                    </div>
                  );
                })}

                {sortedHomeTasks.length === 0 && (
                  <div
                    style={{
                      padding: "12px 4px",
                      textAlign: "center",
                      color: "#6c7860",
                      fontSize: "13px",
                    }}
                  >
                    Sin tareas pendientes 💚
                  </div>
                )}
              </div>
            </section>
          </>
        )}

        {page === "Inventario" && (
          <section className="panel">
            <div
              className="panel-heading"
              style={{
                alignItems: "center",
                gap: "10px",
                marginBottom: "14px",
              }}
            >
              <div style={{ display: "flex", alignItems: "baseline", gap: "8px" }}>
                <h3 style={{ margin: 0 }}>Mi inventario</h3>
                <span style={{ fontSize: "12px", color: "#6c7860", fontWeight: "600" }}>
                  ({totalStock} unds.)
                </span>
              </div>

              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => setShowAllInventoryCols((prev) => !prev)}
                  style={{ padding: "8px 12px", fontSize: "13px" }}
                >
                  {showAllInventoryCols ? "Vista limpia" : "Ver todo"}
                </button>
                <button
                  className="primary"
                  onClick={() => {
                    if (showForm) {
                      setShowForm(false);
                      setEditingProductId(null);
                      setForm(emptyProductForm);
                    } else {
                      setEditingProductId(null);
                      setForm(emptyProductForm);
                      setShowForm(true);
                    }
                  }}
                  style={{ padding: "8px 14px", fontSize: "13px" }}
                >
                  {showForm ? "Cerrar" : "+ Agregar"}
                </button>
              </div>
            </div>

            {showForm && (
              <form className="product-form" onSubmit={saveProduct}>
                <h3>
                  {editingProductId !== null
                    ? "Editar producto"
                    : "Nuevo producto"}
                </h3>
                <label>
                  Modelo (elige existente o crea uno nuevo)
                  <input
                    list="existing-models-datalist"
                    value={form.model}
                    onChange={(e) =>
                      setForm({ ...form, model: e.target.value })
                    }
                    placeholder="Ej. ALMA, SARA, IVO, ZOE, DUA..."
                  />
                  <datalist id="existing-models-datalist">
                    {availableModels.map((m) => (
                      <option key={m} value={m} />
                    ))}
                  </datalist>
                </label>
                <label>
                  Tipo de prenda / Nombre
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Ej. Body"
                  />
                </label>
                <label>
                  Categoría
                  <select
                    value={form.category}
                    style={compactSelectStyle}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value })
                    }
                  >
                    <option>Ropa</option>
                    <option>Calzado</option>
                    <option>Accesorios</option>
                  </select>
                </label>
                <label>
                  Talla
                  <input
                    required
                    value={form.size}
                    onChange={(e) => setForm({ ...form, size: e.target.value })}
                  />
                </label>
                <label>
                  Color
                  <input
                    required
                    value={form.color}
                    onChange={(e) =>
                      setForm({ ...form, color: e.target.value })
                    }
                    placeholder="Negro"
                  />
                </label>
                <label>
                  Existencias
                  <input
                    required
                    type="number"
                    min="0"
                    value={form.stock}
                    onChange={(e) =>
                      setForm({ ...form, stock: e.target.value })
                    }
                  />
                </label>
                <label>
                  Costo de fabricación ($)
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.cost}
                    onChange={(e) => setForm({ ...form, cost: e.target.value })}
                  />
                </label>
                <label>
                  Precio de venta ($)
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.price}
                    onChange={(e) =>
                      setForm({ ...form, price: e.target.value })
                    }
                  />
                </label>

                <div
                  style={{
                    gridColumn: "1 / -1",
                    padding: "12px",
                    borderRadius: "10px",
                    background: "#f4f7ee",
                    border: "1px dashed #9fb08a",
                    display: "grid",
                    gap: "8px",
                  }}
                >
                  <strong style={{ fontSize: "13px", color: "#2b3322" }}>
                    📸 Fotografía de modelo para {form.model || "este modelo"} ({form.color || "color"})
                  </strong>
                  <span style={{ fontSize: "11.5px", color: "#5f6b53" }}>
                    Se aplicará automáticamente a todas las tallas de este color en la tienda.
                  </span>

                  <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                    {form.image_url && (
                      <div style={{ position: "relative" }}>
                        <img
                          src={form.image_url}
                          alt="Vista previa"
                          style={{
                            width: "64px",
                            height: "84px",
                            objectFit: "cover",
                            borderRadius: "8px",
                            border: "1px solid #d2dac7",
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, image_url: "" })}
                          style={{
                            position: "absolute",
                            top: "-6px",
                            right: "-6px",
                            width: "20px",
                            height: "20px",
                            borderRadius: "50%",
                            border: "none",
                            background: "#a33b3b",
                            color: "#fff",
                            fontSize: "11px",
                            cursor: "pointer",
                          }}
                          title="Quitar foto"
                        >
                          ✕
                        </button>
                      </div>
                    )}

                    <label
                      style={{
                        padding: "8px 14px",
                        borderRadius: "8px",
                        background: "#ffffff",
                        border: "1px solid #5c6f46",
                        color: "#435332",
                        fontSize: "12.5px",
                        fontWeight: "700",
                        cursor: "pointer",
                      }}
                    >
                      {uploadingPhoto
                        ? "Subiendo foto..."
                        : form.image_url
                          ? "Cambiar foto"
                          : "Subir foto de modelo"}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleProductPhotoUpload}
                        disabled={uploadingPhoto}
                        style={{ display: "none" }}
                      />
                    </label>
                  </div>
                </div>

                <div className="form-actions">
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      setShowForm(false);
                      setEditingProductId(null);
                      setForm(emptyProductForm);
                    }}
                  >
                    Cancelar
                  </button>
                  <button className="primary" disabled={savingProduct}>
                    {savingProduct
                      ? "Guardando..."
                      : editingProductId !== null
                        ? "Actualizar producto"
                        : "Guardar producto"}
                  </button>
                </div>
              </form>
            )}

            <div
              style={{
                display: "flex",
                gap: "8px",
                flexWrap: "wrap",
                marginBottom: "14px",
              }}
            >
              <div
                style={{
                  position: "relative",
                  flex: "1 1 170px",
                  display: "flex",
                  alignItems: "center",
                }}
              >
                <input
                  type="text"
                  aria-label="Buscar en inventario"
                  value={inventorySearch}
                  onChange={(e) => setInventorySearch(e.target.value)}
                  placeholder="Buscar modelo, talla o color..."
                  style={{
                    width: "100%",
                    padding: "9px 30px 9px 12px",
                    borderRadius: "8px",
                    border: "1px solid #d2dac7",
                  }}
                />
                {inventorySearch && (
                  <button
                    type="button"
                    aria-label="Limpiar búsqueda"
                    onClick={() => setInventorySearch("")}
                    style={{
                      position: "absolute",
                      right: "6px",
                      background: "transparent",
                      border: "none",
                      color: "#6c7860",
                      fontWeight: "700",
                      fontSize: "16px",
                      cursor: "pointer",
                      padding: "2px 6px",
                    }}
                  >
                    ×
                  </button>
                )}
              </div>

              <select
                value={inventoryCategory}
                onChange={(e) => setInventoryCategory(e.target.value)}
                style={{
                  padding: "9px 10px",
                  borderRadius: "8px",
                  border: "1px solid #d2dac7",
                  fontSize: "13px",
                  height: "40px",
                  background: "#ffffff",
                  color: "#2b3322",
                }}
              >
                <option value="Todas">Todas</option>
                <option>Ropa</option>
                <option>Calzado</option>
                <option>Accesorios</option>
              </select>
            </div>

            <div
              style={{
                display: "flex",
                gap: "6px",
                flexWrap: "wrap",
                marginBottom: "14px",
              }}
            >
              {[
                ["all", "Todo el stock"],
                ["low", "⚠️ Stock bajo"],
                ["out", "Agotados"],
              ].map(([val, label]) => {
                const active = inventoryStockFilter === val;
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setInventoryStockFilter(val)}
                    style={{
                      padding: "5px 11px",
                      borderRadius: "999px",
                      border: "1px solid #d2dac7",
                      background: active ? "#5c6f46" : "#f5f7f1",
                      color: active ? "#ffffff" : "#435332",
                      fontSize: "12px",
                      fontWeight: "600",
                      cursor: "pointer",
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {loadingProducts && (
              <div className="empty" style={{ padding: "20px", textAlign: "center" }}>
                Cargando productos...
              </div>
            )}

            {!loadingProducts && groupedInventoryFolders.length > 0 && (
              <div style={{ display: "grid", gap: "10px" }}>
                {groupedInventoryFolders.map((folder) => {
                  const isSearching = inventorySearch.trim() !== "";
                  const isOpen =
                    isSearching || Boolean(openInventoryModels[folder.model]);

                  return (
                    <div
                      key={folder.model}
                      style={{
                        border: "1px solid #d7e0cb",
                        borderRadius: "12px",
                        background: "#f9fbf6",
                        overflow: "hidden",
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => toggleInventoryModelFolder(folder.model)}
                        style={{
                          width: "100%",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: "12px",
                          padding: "13px 16px",
                          background: isOpen ? "#edf1e6" : "#f9fbf6",
                          border: "none",
                          cursor: "pointer",
                          textAlign: "left",
                          color: "#2b3322",
                        }}
                      >
                        <span
                          style={{
                            fontWeight: "700",
                            fontSize: "15px",
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                          }}
                        >
                          <span>{isOpen ? "📂" : "📁"}</span>
                          <span>{folder.model}</span>
                        </span>

                        <span
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            fontSize: "12px",
                            color: "#435332",
                            fontWeight: "600",
                          }}
                        >
                          <span
                            style={{
                              padding: "2px 8px",
                              borderRadius: "999px",
                              fontWeight: "700",
                              background:
                                folder.totalStock === 0
                                  ? "#fbeaea"
                                  : folder.totalStock <= 3
                                    ? "#fdf3dc"
                                    : "#ffffff",
                              color:
                                folder.totalStock === 0
                                  ? "#a33b3b"
                                  : folder.totalStock <= 3
                                    ? "#8a6214"
                                    : "#435332",
                              border: "1px solid #d2dac7",
                            }}
                          >
                            {folder.totalStock}{" "}
                            {folder.totalStock === 1 ? "und." : "unds."}
                          </span>
                          <span>{isOpen ? "▲" : "▼"}</span>
                        </span>
                      </button>

                      {isOpen && (
                        <div
                          className="table-wrap"
                          style={{
                            padding: "6px 10px 10px",
                            background: "#ffffff",
                            borderTop: "1px solid #e2e8d8",
                          }}
                        >
                          <table>
                            <thead>
                              <tr>
                                {showAllInventoryCols && <th>Prenda</th>}
                                {showAllInventoryCols ? (
                                  <>
                                    <th>Talla</th>
                                    <th>Color</th>
                                  </>
                                ) : (
                                  <th>Talla · Color</th>
                                )}
                                <th>Stock</th>
                                {showAllInventoryCols && <th>Costo</th>}
                                <th>Precio</th>
                                <th style={{ textAlign: "right" }}>Acciones</th>
                              </tr>
                            </thead>
                            <tbody>
                              {folder.items.map((p) => {
                                const { garment } = resolveModelAndGarment(p);

                                return (
                                  <tr key={p.id}>
                                    {showAllInventoryCols && (
                                      <td>{garment || p.category}</td>
                                    )}

                                    {showAllInventoryCols ? (
                                      <>
                                        <td>
                                          <strong>{p.size}</strong>
                                        </td>
                                        <td>{p.color}</td>
                                      </>
                                    ) : (
                                      <td>
                                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                          {p.image_url ? (
                                            <img
                                              src={p.image_url}
                                              alt={p.color}
                                              style={{
                                                width: "28px",
                                                height: "36px",
                                                objectFit: "cover",
                                                borderRadius: "5px",
                                                border: "1px solid #d2dac7",
                                                flexShrink: 0,
                                              }}
                                            />
                                          ) : (
                                            <span
                                              title="Sin foto"
                                              style={{
                                                width: "28px",
                                                height: "36px",
                                                borderRadius: "5px",
                                                background: "#f4f7ee",
                                                border: "1px dashed #cdd8be",
                                                display: "grid",
                                                placeItems: "center",
                                                fontSize: "10px",
                                                color: "#8b977e",
                                                flexShrink: 0,
                                              }}
                                            >
                                              📷
                                            </span>
                                          )}
                                          <div>
                                            <strong>{p.size}</strong>
                                            {p.color ? (
                                              <span style={{ color: "#5f6b53" }}>
                                                {" "}
                                                · {p.color}
                                              </span>
                                            ) : null}
                                          </div>
                                        </div>
                                      </td>
                                    )}

                                    <td>
                                      <div
                                        style={{
                                          display: "inline-flex",
                                          alignItems: "center",
                                          gap: "4px",
                                        }}
                                      >
                                        <button
                                          type="button"
                                          aria-label="Restar 1 al stock"
                                          disabled={p.stock <= 0}
                                          onClick={() =>
                                            adjustProductStockQuick(p, -1)
                                          }
                                          style={{
                                            width: "22px",
                                            height: "22px",
                                            borderRadius: "6px",
                                            border: "1px solid #d2dac7",
                                            background: "#f5f7f1",
                                            color: "#435332",
                                            fontWeight: "700",
                                            cursor:
                                              p.stock <= 0
                                                ? "default"
                                                : "pointer",
                                            opacity: p.stock <= 0 ? 0.4 : 1,
                                            padding: 0,
                                            lineHeight: 1,
                                          }}
                                        >
                                          −
                                        </button>
                                        <span
                                          style={{
                                            minWidth: "24px",
                                            textAlign: "center",
                                            padding: "2px 6px",
                                            borderRadius: "999px",
                                            fontWeight: "700",
                                            fontSize: "12px",
                                            background:
                                              p.stock === 0
                                                ? "#fbeaea"
                                                : p.stock <= 2
                                                  ? "#fdf3dc"
                                                  : "#edf1e6",
                                            color:
                                              p.stock === 0
                                                ? "#a33b3b"
                                                : p.stock <= 2
                                                  ? "#8a6214"
                                                  : "#435332",
                                          }}
                                        >
                                          {p.stock}
                                        </span>
                                        <button
                                          type="button"
                                          aria-label="Sumar 1 al stock"
                                          onClick={() =>
                                            adjustProductStockQuick(p, 1)
                                          }
                                          style={{
                                            width: "22px",
                                            height: "22px",
                                            borderRadius: "6px",
                                            border: "1px solid #d2dac7",
                                            background: "#f5f7f1",
                                            color: "#435332",
                                            fontWeight: "700",
                                            cursor: "pointer",
                                            padding: 0,
                                            lineHeight: 1,
                                          }}
                                        >
                                          +
                                        </button>
                                      </div>
                                    </td>

                                    {showAllInventoryCols && (
                                      <td>${p.cost.toFixed(2)}</td>
                                    )}

                                    <td>
                                      <strong>${p.price.toFixed(2)}</strong>
                                    </td>

                                    <td
                                      style={{
                                        textAlign: "right",
                                        whiteSpace: "nowrap",
                                      }}
                                    >
                                      <button
                                        type="button"
                                        title="Editar"
                                        aria-label="Editar"
                                        onClick={() => startEditProduct(p)}
                                        style={{
                                          ...actionBtnStyle.edit,
                                          padding: "5px 8px",
                                          marginRight: "4px",
                                        }}
                                      >
                                        ✎
                                      </button>
                                      <button
                                        type="button"
                                        title="Eliminar"
                                        aria-label="Eliminar"
                                        onClick={() => deleteProduct(p.id)}
                                        style={{
                                          ...actionBtnStyle.del,
                                          padding: "5px 8px",
                                        }}
                                      >
                                        🗑
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {!loadingProducts && groupedInventoryFolders.length === 0 && (
              <div
                className="empty"
                style={{ padding: "20px", textAlign: "center" }}
              >
                {products.length === 0
                  ? "Todavía no tienes productos registrados. ¡Agrega el primero! 💚"
                  : "No hay productos que coincidan con tu búsqueda."}
              </div>
            )}
          </section>
        )}

        {page === "Ventas" && (
          <section className="panel">
            <div
              className="panel-heading"
              style={{ marginBottom: "14px", alignItems: "center" }}
            >
              <div style={{ display: "flex", alignItems: "baseline", gap: "8px" }}>
                <h3 style={{ margin: 0 }}>Ventas</h3>
                <span
                  style={{
                    fontSize: "12px",
                    color: "#6c7860",
                    fontWeight: "600",
                  }}
                >
                  (${currentMonthSalesAmount.toFixed(2)} este mes)
                </span>
              </div>

              <button
                type="button"
                className="primary"
                onClick={() => {
                  if (showSaleForm) {
                    setShowSaleForm(false);
                    setEditingSaleId(null);
                    setSaleForm(emptySaleForm);
                    setShowSaleCustomerExtra(false);
                    setSaleItemForm(emptySaleItemForm);
                    setSaleItems([]);
                    setSaleProductFilter("");
                  } else {
                    setEditingSaleId(null);
                    setSaleForm(emptySaleForm);
                    setShowSaleCustomerExtra(false);
                    setSaleItemForm(emptySaleItemForm);
                    setSaleItems([]);
                    setSaleProductFilter("");
                    setShowSaleForm(true);
                  }
                }}
                style={{ padding: "8px 14px", fontSize: "13px" }}
              >
                {showSaleForm ? "Cerrar" : "+ Nueva venta"}
              </button>
            </div>

            {showSaleForm && (
              <form
                className="product-form"
                onSubmit={saveSale}
                style={{ marginBottom: "16px" }}
              >
              <label style={{ gridColumn: "1 / -1" }}>
                Cliente
                <div style={{ display: "grid", gap: "6px" }}>
                  <input
                    list="customers-datalist"
                    value={saleForm.customerName}
                    onChange={(e) => {
                      const val = e.target.value;
                      const matched = customers.find((c) => {
                        const label = String(c.full_name || c.name || "")
                          .trim()
                          .toLowerCase();
                        return label === val.trim().toLowerCase();
                      });
                      setSaleForm((prev) => ({
                        ...prev,
                        customerName: val,
                        customerPhone: matched?.phone || prev.customerPhone,
                        customerCity: matched?.city || prev.customerCity,
                      }));
                    }}
                    placeholder="Nombre del cliente (opcional)"
                  />
                  <datalist id="customers-datalist">
                    {customers.map((c) => (
                      <option key={c.id} value={c.full_name || c.name} />
                    ))}
                  </datalist>
                  <button
                    type="button"
                    onClick={() => setShowSaleCustomerExtra((prev) => !prev)}
                    style={{
                      justifySelf: "start",
                      background: "transparent",
                      border: "none",
                      color: "#435332",
                      fontWeight: "600",
                      fontSize: "12px",
                      cursor: "pointer",
                      padding: 0,
                    }}
                  >
                    {showSaleCustomerExtra
                      ? "− Ocultar datos"
                      : "+ Celular / ciudad (opcional)"}
                  </button>
                </div>
              </label>

              {showSaleCustomerExtra && (
                <div
                  style={{
                    gridColumn: "1 / -1",
                    padding: "10px 12px",
                    borderRadius: "10px",
                    background: "#f4f7ee",
                    border: "1px solid #d2dac7",
                    display: "grid",
                    gridTemplateColumns:
                      "repeat(auto-fit, minmax(150px, 1fr))",
                    gap: "10px",
                  }}
                >
                  <label style={{ margin: 0 }}>
                    Celular
                    <input
                      type="text"
                      value={saleForm.customerPhone}
                      onChange={(e) =>
                        setSaleForm({
                          ...saleForm,
                          customerPhone: e.target.value,
                        })
                      }
                    />
                  </label>
                  <label style={{ margin: 0 }}>
                    Ciudad
                    <input
                      type="text"
                      value={saleForm.customerCity}
                      onChange={(e) =>
                        setSaleForm({
                          ...saleForm,
                          customerCity: e.target.value,
                        })
                      }
                    />
                  </label>
                </div>
              )}

              {/* Selector unificado y limpio de modelo */}
              <div
                style={{
                  gridColumn: "1 / -1",
                  padding: "12px",
                  borderRadius: "12px",
                  background: "#f9fbf6",
                  border: "1px solid #d7e0cb",
                  display: "grid",
                  gap: "10px",
                }}
              >
                <label style={{ margin: 0 }}>
                  Modelo ({saleSelectableProducts.length})
                  <div
                    style={{
                      position: "relative",
                      display: "flex",
                      alignItems: "center",
                    }}
                  >
                    <input
                      type="text"
                      value={saleProductFilter}
                      onChange={(e) => {
                        const nextVal = e.target.value;
                        setSaleProductFilter(nextVal);
                        if (nextVal.trim()) {
                          const matches = orderedProducts.filter((p) =>
                            matchesQuickSearch(p, nextVal)
                          );
                          if (matches.length === 1) {
                            setSaleItemForm((prev) => ({
                              ...prev,
                              productId: String(matches[0].id),
                              unitPrice: Number(matches[0].price) || 0,
                              discount: 0,
                            }));
                          }
                        }
                      }}
                      placeholder="Buscar modelo, talla o color..."
                      style={{
                        width: "100%",
                        paddingRight: saleProductFilter ? "32px" : "12px",
                      }}
                    />
                    {saleProductFilter && (
                      <button
                        type="button"
                        aria-label="Limpiar"
                        onClick={() => {
                          setSaleProductFilter("");
                          setSaleItemForm(emptySaleItemForm);
                        }}
                        style={{
                          position: "absolute",
                          right: "8px",
                          background: "transparent",
                          border: "none",
                          color: "#6c7860",
                          fontWeight: "700",
                          fontSize: "16px",
                          cursor: "pointer",
                          padding: "2px 6px",
                        }}
                      >
                        ×
                      </button>
                    )}
                  </div>
                </label>

                {saleProductFilter.trim() !== "" && (
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "6px",
                      maxHeight: "130px",
                      overflowY: "auto",
                    }}
                  >
                    {saleSelectableProducts.map((p) => {
                      const isSelected =
                        String(saleItemForm.productId) === String(p.id);
                      const variant = [p.size, p.color]
                        .filter(Boolean)
                        .join(" · ");
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() =>
                            setSaleItemForm({
                              ...saleItemForm,
                              productId: String(p.id),
                              unitPrice: Number(p.price) || 0,
                              discount: 0,
                            })
                          }
                          style={{
                            padding: "6px 10px",
                            borderRadius: "8px",
                            border: isSelected
                              ? "1.5px solid #5c6f46"
                              : "1px solid #d2dac7",
                            background: isSelected ? "#edf1e6" : "#ffffff",
                            color: "#2b3322",
                            fontSize: "12px",
                            fontWeight: isSelected ? "700" : "500",
                            cursor: "pointer",
                            textAlign: "left",
                          }}
                        >
                          <strong>{formatProductShortTitle(p)}</strong>
                          {variant ? ` (${variant})` : ""} · $
                          {Number(p.price || 0).toFixed(2)}{" "}
                          <span style={{ color: "#6c7860" }}>
                            [{p.stock}]
                          </span>
                        </button>
                      );
                    })}
                    {saleSelectableProducts.length === 0 && (
                      <small style={{ color: "#6c7860" }}>
                        Sin coincidencias.
                      </small>
                    )}
                  </div>
                )}

                {saleProductFilter.trim() === "" && (
                  <select
                    value={saleItemForm.productId}
                    style={compactSelectStyle}
                    onChange={(e) => {
                      const id = e.target.value;
                      const found = orderedProducts.find(
                        (p) => String(p.id) === String(id)
                      );
                      setSaleItemForm({
                        ...saleItemForm,
                        productId: id,
                        unitPrice: found ? Number(found.price) || 0 : 0,
                        discount: 0,
                      });
                    }}
                  >
                    <option value="">Selecciona...</option>
                    {orderedProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {formatProductOptionText(p)}
                      </option>
                    ))}
                  </select>
                )}

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(3, 1fr)",
                    gap: "8px",
                    alignItems: "end",
                  }}
                >
                  <label style={{ margin: 0 }}>
                    Cant.
                    <input
                      type="number"
                      min="1"
                      value={saleItemForm.quantity}
                      onChange={(e) =>
                        setSaleItemForm({
                          ...saleItemForm,
                          quantity: e.target.value,
                        })
                      }
                    />
                  </label>

                  <label style={{ margin: 0 }}>
                    Precio ($)
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={saleItemForm.unitPrice}
                      onChange={(e) =>
                        setSaleItemForm({
                          ...saleItemForm,
                          unitPrice: e.target.value,
                        })
                      }
                    />
                  </label>

                  <label style={{ margin: 0 }}>
                    Desc. ($)
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={saleItemForm.discount}
                      onChange={(e) =>
                        setSaleItemForm({
                          ...saleItemForm,
                          discount: e.target.value,
                        })
                      }
                    />
                  </label>
                </div>

                {saleItemForm.productId && (
                  <button
                    type="button"
                    className="secondary"
                    onClick={handleAddSaleItem}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      fontSize: "13px",
                    }}
                  >
                    + Agregar otro modelo a esta venta
                  </button>
                )}

                {saleItems.length > 0 && (
                  <div style={{ display: "grid", gap: "6px" }}>
                    {saleItems.map((it) => {
                      const itemTotal = calculateItemTotal(
                        it.quantity,
                        it.unitPrice,
                        it.discount
                      );
                      return (
                        <div
                          key={it.tempId}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: "8px",
                            padding: "8px 10px",
                            borderRadius: "8px",
                            background: "#ffffff",
                            border: "1px solid #e2e8d8",
                            fontSize: "13px",
                          }}
                        >
                          <div style={{ color: "#2b3322" }}>
                            <strong>{formatCompactSaleItemLabel(it.productName)}</strong>{" "}
                            <span style={{ color: "#6c7860" }}>
                              ×{it.quantity}
                            </span>{" "}
                            — <strong>${itemTotal.toFixed(2)}</strong>
                            {Number(it.discount || 0) > 0 && (
                              <span
                                style={{
                                  fontSize: "11px",
                                  color: "#a33b3b",
                                  marginLeft: "6px",
                                }}
                              >
                                (-${Number(it.discount).toFixed(2)})
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            aria-label="Quitar modelo"
                            onClick={() => handleRemoveSaleItem(it.tempId)}
                            style={{
                              background: "transparent",
                              border: "none",
                              color: "#a33b3b",
                              fontWeight: "700",
                              fontSize: "16px",
                              cursor: "pointer",
                              padding: "0 6px",
                              flexShrink: 0,
                            }}
                          >
                            ×
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {editingSaleId === null && (
                <div
                  onClick={() =>
                    setSaleForm((prev) => ({
                      ...prev,
                      sendToOrders: !prev.sendToOrders,
                    }))
                  }
                  style={{
                    gridColumn: "1 / -1",
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    padding: "8px 12px",
                    borderRadius: "10px",
                    background: "#f9fbf6",
                    border: "1px solid #d7e0cb",
                    cursor: "pointer",
                    userSelect: "none",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={saleForm.sendToOrders}
                    onChange={(e) =>
                      setSaleForm({
                        ...saleForm,
                        sendToOrders: e.target.checked,
                      })
                    }
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      width: "18px",
                      height: "18px",
                      minWidth: "18px",
                      margin: 0,
                      accentColor: "#5c6f46",
                      cursor: "pointer",
                    }}
                  />
                  <span
                    style={{
                      fontWeight: "600",
                      fontSize: "13px",
                      color: "#2b3322",
                    }}
                  >
                    Enviar a Pedidos
                  </span>
                </div>
              )}

              <div
                style={{
                  gridColumn: "1 / -1",
                  padding: "10px 14px",
                  borderRadius: "10px",
                  background: "#f4f7ee",
                  border: "1px solid #d2dac7",
                  color: "#3f4f2f",
                  fontSize: "14px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span>Total a cobrar</span>
                <strong style={{ fontSize: "16px" }}>
                  ${previewSaleTotal.toFixed(2)}
                </strong>
              </div>

                <div className="form-actions">
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      setShowSaleForm(false);
                      setEditingSaleId(null);
                      setSaleForm(emptySaleForm);
                      setShowSaleCustomerExtra(false);
                      setSaleItemForm(emptySaleItemForm);
                      setSaleItems([]);
                      setSaleProductFilter("");
                    }}
                  >
                    Cancelar
                  </button>
                  <button className="primary" disabled={savingSale}>
                    {savingSale
                      ? "Guardando..."
                      : editingSaleId !== null
                        ? "Actualizar venta"
                        : "Registrar venta"}
                  </button>
                </div>
              </form>
            )}

            {/* Mes actual abierto */}
            <div style={{ marginTop: "12px" }}>
              <h4
                style={{
                  margin: "0 0 10px 0",
                  color: "#2b3322",
                  fontSize: "15px",
                }}
              >
                {currentMonthLabel}
              </h4>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Modelo</th>
                      <th>Cliente</th>
                      <th>Total</th>
                      <th style={{ textAlign: "right" }}>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {currentMonthSalesRows.map((row) => (
                      <tr key={row.rowKey}>
                        <td>
                          {(() => {
                            const { title, variant } =
                              splitProductTitleAndVariant(row.productName);
                            return (
                              <div style={{ display: "grid", gap: "2px" }}>
                                <div style={{ lineHeight: 1.25 }}>
                                  <strong>{title}</strong>
                                  {row.quantity > 1 && (
                                    <span
                                      style={{
                                        marginLeft: "5px",
                                        fontSize: "11.5px",
                                        fontWeight: "700",
                                        color: "#5c6f46",
                                      }}
                                    >
                                      ×{row.quantity}
                                    </span>
                                  )}
                                </div>
                                {variant && (
                                  <span
                                    style={{
                                      fontSize: "11.5px",
                                      color: "#5f6b53",
                                      whiteSpace: "nowrap",
                                    }}
                                  >
                                    {variant}
                                  </span>
                                )}
                              </div>
                            );
                          })()}
                        </td>
                        <td>{row.customerName}</td>
                        <td>
                          <strong>${row.total.toFixed(2)}</strong>
                        </td>
                        <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                          <button
                            type="button"
                            title="Editar"
                            aria-label="Editar"
                            onClick={() => startEditSale(row.fullSale)}
                            style={{
                              ...actionBtnStyle.edit,
                              padding: "5px 8px",
                              marginRight: "4px",
                            }}
                          >
                            ✎
                          </button>
                          <button
                            type="button"
                            title="Eliminar"
                            aria-label="Eliminar"
                            onClick={() => deleteSale(row.saleId)}
                            style={{
                              ...actionBtnStyle.del,
                              padding: "5px 8px",
                            }}
                          >
                            🗑
                          </button>
                        </td>
                      </tr>
                    ))}
                    {currentMonthSalesRows.length === 0 && (
                      <tr>
                        <td colSpan="4" className="empty">
                          Aún no hay ventas en {currentMonthLabel}. 🛍
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Carpetas de meses anteriores */}
            {pastSaleFolders.length > 0 && (
              <div style={{ marginTop: "20px", display: "grid", gap: "10px" }}>
                <h4
                  style={{
                    margin: 0,
                    color: "#435332",
                    fontSize: "14px",
                  }}
                >
                  Meses anteriores ({pastSaleFolders.length})
                </h4>

                {pastSaleFolders.map((folder) => {
                  const isOpen = Boolean(openSaleFolders[folder.monthKey]);
                  return (
                    <div
                      key={folder.monthKey}
                      style={{
                        border: "1px solid #d7e0cb",
                        borderRadius: "12px",
                        background: "#f9fbf6",
                        overflow: "hidden",
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => toggleSaleFolder(folder.monthKey)}
                        style={{
                          width: "100%",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: "12px",
                          padding: "12px 16px",
                          background: isOpen ? "#edf1e6" : "#f9fbf6",
                          border: "none",
                          cursor: "pointer",
                          textAlign: "left",
                          color: "#2b3322",
                        }}
                      >
                        <span style={{ fontWeight: "700", fontSize: "14px" }}>
                          {isOpen ? "📂" : "📁"} {folder.label}
                        </span>
                        <span
                          style={{
                            fontSize: "12px",
                            color: "#435332",
                            fontWeight: "600",
                          }}
                        >
                          {folder.rows.length}{" "}
                          {folder.rows.length === 1 ? "venta" : "ventas"} ·{" "}
                          <strong>${folder.totalAmount.toFixed(2)}</strong>{" "}
                          {isOpen ? "▲" : "▼"}
                        </span>
                      </button>

                      {isOpen && (
                        <div
                          className="table-wrap"
                          style={{ padding: "8px 12px 12px" }}
                        >
                          <table>
                            <thead>
                              <tr>
                                <th>Modelo</th>
                                <th>Cliente</th>
                                <th>Total</th>
                                <th style={{ textAlign: "right" }}>Acciones</th>
                              </tr>
                            </thead>
                            <tbody>
                              {folder.rows.map((row) => (
                                <tr key={row.rowKey}>
                                  <td>
                                    {(() => {
                                      const { title, variant } =
                                        splitProductTitleAndVariant(
                                          row.productName
                                        );
                                      return (
                                        <div
                                          style={{
                                            display: "grid",
                                            gap: "2px",
                                          }}
                                        >
                                          <div style={{ lineHeight: 1.25 }}>
                                            <strong>{title}</strong>
                                            {row.quantity > 1 && (
                                              <span
                                                style={{
                                                  marginLeft: "5px",
                                                  fontSize: "11.5px",
                                                  fontWeight: "700",
                                                  color: "#5c6f46",
                                                }}
                                              >
                                                ×{row.quantity}
                                              </span>
                                            )}
                                          </div>
                                          {variant && (
                                            <span
                                              style={{
                                                fontSize: "11.5px",
                                                color: "#5f6b53",
                                                whiteSpace: "nowrap",
                                              }}
                                            >
                                              {variant}
                                            </span>
                                          )}
                                        </div>
                                      );
                                    })()}
                                  </td>
                                  <td>{row.customerName}</td>
                                  <td>
                                    <strong>${row.total.toFixed(2)}</strong>
                                  </td>
                                  <td
                                    style={{
                                      textAlign: "right",
                                      whiteSpace: "nowrap",
                                    }}
                                  >
                                    <button
                                      type="button"
                                      title="Editar"
                                      aria-label="Editar"
                                      onClick={() => startEditSale(row.fullSale)}
                                      style={{
                                        ...actionBtnStyle.edit,
                                        padding: "5px 8px",
                                        marginRight: "4px",
                                      }}
                                    >
                                      ✎
                                    </button>
                                    <button
                                      type="button"
                                      title="Eliminar"
                                      aria-label="Eliminar"
                                      onClick={() => deleteSale(row.saleId)}
                                      style={{
                                        ...actionBtnStyle.del,
                                        padding: "5px 8px",
                                      }}
                                    >
                                      🗑
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {page === "Pedidos" && (
          <section className="panel">
            <div
              className="panel-heading"
              style={{ marginBottom: "14px", alignItems: "center" }}
            >
              <div style={{ display: "flex", alignItems: "baseline", gap: "8px" }}>
                <h3 style={{ margin: 0 }}>Pedidos</h3>
                <span
                  style={{
                    fontSize: "12px",
                    color: "#6c7860",
                    fontWeight: "600",
                  }}
                >
                  ({activeOrders.length} pendientes)
                </span>
              </div>

              <button
                type="button"
                className="primary"
                onClick={() => {
                  if (showOrderForm) {
                    setShowOrderForm(false);
                    setEditingOrderId(null);
                    setOrderForm(emptyOrderForm);
                    setShowOrderCustomerExtra(false);
                    setOrderProductFilter("");
                  } else {
                    setEditingOrderId(null);
                    setOrderForm(emptyOrderForm);
                    setShowOrderCustomerExtra(false);
                    setOrderProductFilter("");
                    setShowOrderForm(true);
                  }
                }}
                style={{ padding: "8px 14px", fontSize: "13px" }}
              >
                {showOrderForm ? "Cerrar" : "+ Nuevo pedido"}
              </button>
            </div>

            {showOrderForm && (
              <form
                className="product-form"
                onSubmit={saveOrder}
                style={{ marginBottom: "16px" }}
              >
              <label style={{ gridColumn: "1 / -1" }}>
                Cliente
                <div style={{ display: "grid", gap: "6px" }}>
                  <input
                    required
                    list="customers-datalist"
                    value={orderForm.customerName}
                    onChange={(e) => {
                      const val = e.target.value;
                      const matched = customers.find((c) => {
                        const label = String(c.full_name || c.name || "")
                          .trim()
                          .toLowerCase();
                        return label === val.trim().toLowerCase();
                      });
                      setOrderForm((prev) => ({
                        ...prev,
                        customerName: val,
                        customerPhone: matched?.phone || prev.customerPhone,
                        customerCity: matched?.city || prev.customerCity,
                      }));
                    }}
                    placeholder="Nombre del cliente"
                  />
                  <button
                    type="button"
                    onClick={() => setShowOrderCustomerExtra((prev) => !prev)}
                    style={{
                      justifySelf: "start",
                      background: "transparent",
                      border: "none",
                      color: "#435332",
                      fontWeight: "600",
                      fontSize: "12px",
                      cursor: "pointer",
                      padding: 0,
                    }}
                  >
                    {showOrderCustomerExtra
                      ? "− Ocultar datos"
                      : "+ Celular / ciudad (opcional)"}
                  </button>
                </div>
              </label>

              {showOrderCustomerExtra && (
                <div
                  style={{
                    gridColumn: "1 / -1",
                    padding: "10px 12px",
                    borderRadius: "10px",
                    background: "#f4f7ee",
                    border: "1px solid #d2dac7",
                    display: "grid",
                    gridTemplateColumns:
                      "repeat(auto-fit, minmax(150px, 1fr))",
                    gap: "10px",
                  }}
                >
                  <label style={{ margin: 0 }}>
                    Celular
                    <input
                      value={orderForm.customerPhone}
                      onChange={(e) =>
                        setOrderForm({
                          ...orderForm,
                          customerPhone: e.target.value,
                        })
                      }
                    />
                  </label>

                  <label style={{ margin: 0 }}>
                    Ciudad
                    <input
                      value={orderForm.customerCity}
                      onChange={(e) =>
                        setOrderForm({
                          ...orderForm,
                          customerCity: e.target.value,
                        })
                      }
                    />
                  </label>
                </div>
              )}

              {/* Selector unificado y limpio de modelo en Pedidos */}
              <div
                style={{
                  gridColumn: "1 / -1",
                  padding: "12px",
                  borderRadius: "12px",
                  background: "#f9fbf6",
                  border: "1px solid #d7e0cb",
                  display: "grid",
                  gap: "10px",
                }}
              >
                <label style={{ margin: 0 }}>
                  Modelo ({orderSelectableProducts.length})
                  <div
                    style={{
                      position: "relative",
                      display: "flex",
                      alignItems: "center",
                    }}
                  >
                    <input
                      type="text"
                      value={orderProductFilter}
                      onChange={(e) => {
                        const nextVal = e.target.value;
                        setOrderProductFilter(nextVal);
                        if (nextVal.trim()) {
                          const matches = orderedProducts.filter((p) =>
                            matchesQuickSearch(p, nextVal)
                          );
                          if (matches.length === 1) {
                            const qty = Number(orderForm.quantity) || 1;
                            const price = Number(matches[0].price) || 0;
                            setOrderForm((prev) => ({
                              ...prev,
                              productId: String(matches[0].id),
                              productName: formatProductLabel(matches[0]),
                              unitPrice: price,
                              total: Number((qty * price).toFixed(2)),
                            }));
                          }
                        }
                      }}
                      placeholder="Buscar modelo, talla o color..."
                      style={{
                        width: "100%",
                        paddingRight: orderProductFilter ? "32px" : "12px",
                      }}
                    />
                    {orderProductFilter && (
                      <button
                        type="button"
                        aria-label="Limpiar"
                        onClick={() => setOrderProductFilter("")}
                        style={{
                          position: "absolute",
                          right: "8px",
                          background: "transparent",
                          border: "none",
                          color: "#6c7860",
                          fontWeight: "700",
                          fontSize: "16px",
                          cursor: "pointer",
                          padding: "2px 6px",
                        }}
                      >
                        ×
                      </button>
                    )}
                  </div>
                </label>

                {orderProductFilter.trim() !== "" && (
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "6px",
                      maxHeight: "130px",
                      overflowY: "auto",
                    }}
                  >
                    {orderSelectableProducts.map((p) => {
                      const isSelected =
                        String(orderForm.productId) === String(p.id);
                      const variant = [p.size, p.color]
                        .filter(Boolean)
                        .join(" · ");
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            const qty = Number(orderForm.quantity) || 1;
                            const price = Number(p.price) || 0;
                            setOrderForm({
                              ...orderForm,
                              productId: String(p.id),
                              productName: formatProductLabel(p),
                              unitPrice: price,
                              total: Number((qty * price).toFixed(2)),
                            });
                          }}
                          style={{
                            padding: "6px 10px",
                            borderRadius: "8px",
                            border: isSelected
                              ? "1.5px solid #5c6f46"
                              : "1px solid #d2dac7",
                            background: isSelected ? "#edf1e6" : "#ffffff",
                            color: "#2b3322",
                            fontSize: "12px",
                            fontWeight: isSelected ? "700" : "500",
                            cursor: "pointer",
                            textAlign: "left",
                          }}
                        >
                          <strong>{formatProductShortTitle(p)}</strong>
                          {variant ? ` (${variant})` : ""} · $
                          {Number(p.price || 0).toFixed(2)}{" "}
                          <span style={{ color: "#6c7860" }}>
                            [{p.stock}]
                          </span>
                        </button>
                      );
                    })}
                    {orderSelectableProducts.length === 0 && (
                      <small style={{ color: "#6c7860" }}>
                        Sin coincidencias.
                      </small>
                    )}
                  </div>
                )}

                {orderProductFilter.trim() === "" && (
                  <select
                    value={orderForm.productId}
                    style={compactSelectStyle}
                    onChange={(e) => {
                      const id = e.target.value;
                      const found = orderedProducts.find(
                        (p) => String(p.id) === String(id)
                      );
                      const qty = Number(orderForm.quantity) || 1;
                      const price = found ? Number(found.price) || 0 : 0;
                      setOrderForm({
                        ...orderForm,
                        productId: id,
                        productName: found
                          ? formatProductLabel(found)
                          : orderForm.productName,
                        unitPrice: price,
                        total: found
                          ? Number((qty * price).toFixed(2))
                          : orderForm.total,
                      });
                    }}
                  >
                    <option value="">Selecciona...</option>
                    {orderedProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {formatProductOptionText(p)}
                      </option>
                    ))}
                  </select>
                )}

                <label style={{ margin: 0 }}>
                  Detalle
                  <input
                    required
                    value={orderForm.productName}
                    onChange={(e) =>
                      setOrderForm({
                        ...orderForm,
                        productName: e.target.value,
                      })
                    }
                  />
                </label>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "8px",
                  }}
                >
                  <label style={{ margin: 0 }}>
                    Cantidad
                    <input
                      required
                      type="number"
                      min="1"
                      value={orderForm.quantity}
                      onChange={(e) => {
                        const qty = Number(e.target.value) || 1;
                        const unitPrice = Number(orderForm.unitPrice) || 0;
                        setOrderForm({
                          ...orderForm,
                          quantity: e.target.value,
                          total:
                            unitPrice > 0
                              ? Number((qty * unitPrice).toFixed(2))
                              : orderForm.total,
                        });
                      }}
                    />
                  </label>

                  <label style={{ margin: 0 }}>
                    Total ($)
                    <input
                      required
                      type="number"
                      min="0"
                      step="0.01"
                      value={orderForm.total}
                      onChange={(e) =>
                        setOrderForm({ ...orderForm, total: e.target.value })
                      }
                    />
                  </label>
                </div>
              </div>

              <div
                style={{
                  gridColumn: "1 / -1",
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "8px",
                }}
              >
                <label style={{ margin: 0 }}>
                  Estado
                  <select
                    value={orderForm.status}
                    style={compactSelectStyle}
                    onChange={(e) =>
                      setOrderForm({ ...orderForm, status: e.target.value })
                    }
                  >
                    {ORDER_STATUSES.map((st) => (
                      <option key={st}>{st}</option>
                    ))}
                  </select>
                </label>

                <label style={{ margin: 0 }}>
                  Entrega
                  <select
                    value={orderForm.deliveryType}
                    style={compactSelectStyle}
                    onChange={(e) =>
                      setOrderForm({
                        ...orderForm,
                        deliveryType: e.target.value,
                      })
                    }
                  >
                    {DELIVERY_TYPES.map((dt) => (
                      <option key={dt}>{dt}</option>
                    ))}
                  </select>
                </label>
              </div>

              <label style={{ gridColumn: "1 / -1" }}>
                Nota / Guía (opcional)
                <input
                  value={orderForm.trackingNote}
                  onChange={(e) =>
                    setOrderForm({ ...orderForm, trackingNote: e.target.value })
                  }
                />
              </label>

                <div className="form-actions">
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      setShowOrderForm(false);
                      setEditingOrderId(null);
                      setOrderForm(emptyOrderForm);
                      setShowOrderCustomerExtra(false);
                      setOrderProductFilter("");
                    }}
                  >
                    Cancelar
                  </button>
                  <button className="primary" disabled={savingOrder}>
                    {savingOrder
                      ? "Guardando..."
                      : editingOrderId !== null
                        ? "Actualizar pedido"
                        : "Guardar pedido"}
                  </button>
                </div>
              </form>
            )}

            <div className="table-wrap" style={{ marginTop: "12px" }}>
              <table>
                <thead>
                  <tr>
                    <th>Pedido</th>
                    <th>Estado</th>
                    <th style={{ textAlign: "right" }}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {activeOrders.map((o) => {
                    const matchedCustomer = customers.find((c) => {
                      const label = String(c.full_name || c.name || "")
                        .trim()
                        .toLowerCase();
                      return (
                        label ===
                        String(o.customer_name || "").trim().toLowerCase()
                      );
                    });
                    const cityDisplay =
                      o.customer_city || matchedCustomer?.city || "";
                    const noteDisplay = o.notes || o.tracking_note || "";
                    const metaSub = [
                      cityDisplay,
                      noteDisplay,
                      `$${Number(o.total || 0).toFixed(2)}`,
                    ]
                      .filter(Boolean)
                      .join(" · ");

                    return (
                      <tr key={o.id}>
                        <td>
                          <div style={{ display: "grid", gap: "2px" }}>
                            <strong>{o.customer_name}</strong>
                            <span
                              style={{ fontSize: "12px", color: "#435332" }}
                            >
                              {formatCompactSaleItemLabel(o.product_name)}
                              {Number(o.quantity) > 1 ? ` ×${o.quantity}` : ""}
                            </span>
                            <span
                              style={{ fontSize: "11px", color: "#6c7860" }}
                            >
                              {metaSub}
                            </span>
                          </div>
                        </td>
                        <td>
                          {(() => {
                            const normSt = normalizeOrderStatus(o.status);
                            const stColors = getOrderStatusSelectColors(normSt);
                            return (
                              <select
                                value={normSt}
                                onChange={(e) =>
                                  updateOrderStatus(o.id, e.target.value)
                                }
                                style={{
                                  fontSize: "12px",
                                  fontWeight: "700",
                                  padding: "6px 8px",
                                  borderRadius: "8px",
                                  border: `1px solid ${stColors.borderColor}`,
                                  background: stColors.background,
                                  color: stColors.color,
                                  maxWidth: "148px",
                                }}
                              >
                                {ORDER_STATUSES.map((st) => (
                                  <option key={st}>{st}</option>
                                ))}
                              </select>
                            );
                          })()}
                        </td>
                        <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                          <button
                            type="button"
                            title="Editar"
                            aria-label="Editar"
                            onClick={() => startEditOrder(o)}
                            style={{
                              ...actionBtnStyle.edit,
                              padding: "5px 8px",
                              marginRight: "4px",
                            }}
                          >
                            ✎
                          </button>
                          <button
                            type="button"
                            title="Eliminar"
                            aria-label="Eliminar"
                            onClick={() => deleteOrder(o.id)}
                            style={{
                              ...actionBtnStyle.del,
                              padding: "5px 8px",
                            }}
                          >
                            🗑
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {activeOrders.length === 0 && (
                    <tr>
                      <td colSpan="3" className="empty">
                        No tienes pedidos pendientes. 📋
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {page === "Clientes" && (
          <section className="panel">
            <div
              className="panel-heading"
              style={{
                alignItems: "center",
                gap: "10px",
                marginBottom: "14px",
              }}
            >
              <div style={{ display: "flex", alignItems: "baseline", gap: "8px" }}>
                <h3 style={{ margin: 0 }}>Clientes</h3>
                <span
                  style={{
                    fontSize: "12px",
                    color: "#6c7860",
                    fontWeight: "600",
                  }}
                >
                  ({customers.length})
                </span>
              </div>

              <button
                type="button"
                className="primary"
                onClick={() => {
                  if (showCustomerForm) {
                    setShowCustomerForm(false);
                    setEditingCustomerId(null);
                    setCustomerForm(emptyCustomerForm);
                  } else {
                    setEditingCustomerId(null);
                    setCustomerForm(emptyCustomerForm);
                    setShowCustomerForm(true);
                  }
                }}
                style={{ padding: "8px 14px", fontSize: "13px" }}
              >
                {showCustomerForm ? "Cerrar" : "+ Agregar"}
              </button>
            </div>

            {showCustomerForm && (
              <form className="product-form" onSubmit={saveCustomer}>
                <label style={{ gridColumn: "1 / -1" }}>
                  Nombre completo
                  <input
                    required
                    value={customerForm.fullName}
                    onChange={(e) =>
                      setCustomerForm({
                        ...customerForm,
                        fullName: e.target.value,
                      })
                    }
                  />
                </label>

                <div
                  style={{
                    gridColumn: "1 / -1",
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "8px",
                  }}
                >
                  <label style={{ margin: 0 }}>
                    WhatsApp
                    <input
                      value={customerForm.phone}
                      onChange={(e) =>
                        setCustomerForm({
                          ...customerForm,
                          phone: e.target.value,
                        })
                      }
                    />
                  </label>

                  <label style={{ margin: 0 }}>
                    Ciudad
                    <input
                      value={customerForm.city}
                      onChange={(e) =>
                        setCustomerForm({
                          ...customerForm,
                          city: e.target.value,
                        })
                      }
                    />
                  </label>
                </div>

                <label>
                  Notas (opcional)
                  <input
                    value={customerForm.notes}
                    onChange={(e) =>
                      setCustomerForm({
                        ...customerForm,
                        notes: e.target.value,
                      })
                    }
                  />
                </label>

                <label>
                  Correo (opcional)
                  <input
                    type="email"
                    value={customerForm.email}
                    onChange={(e) =>
                      setCustomerForm({
                        ...customerForm,
                        email: e.target.value,
                      })
                    }
                  />
                </label>

                <div className="form-actions">
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      setShowCustomerForm(false);
                      setEditingCustomerId(null);
                      setCustomerForm(emptyCustomerForm);
                    }}
                  >
                    Cancelar
                  </button>
                  <button className="primary" disabled={savingCustomer}>
                    {savingCustomer
                      ? "Guardando..."
                      : editingCustomerId !== null
                        ? "Actualizar"
                        : "Guardar"}
                  </button>
                </div>
              </form>
            )}

            <div
              style={{
                position: "relative",
                display: "flex",
                alignItems: "center",
                marginBottom: "14px",
              }}
            >
              <input
                type="text"
                aria-label="Buscar cliente"
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
                placeholder="Buscar clienta por nombre, ciudad o teléfono..."
                style={{
                  width: "100%",
                  padding: "9px 30px 9px 12px",
                  borderRadius: "8px",
                  border: "1px solid #d2dac7",
                }}
              />
              {customerSearch && (
                <button
                  type="button"
                  aria-label="Limpiar búsqueda"
                  onClick={() => setCustomerSearch("")}
                  style={{
                    position: "absolute",
                    right: "6px",
                    background: "transparent",
                    border: "none",
                    color: "#6c7860",
                    fontWeight: "700",
                    fontSize: "16px",
                    cursor: "pointer",
                    padding: "2px 6px",
                  }}
                >
                  ×
                </button>
              )}
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Cliente</th>
                    <th>WhatsApp</th>
                    <th style={{ textAlign: "right" }}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCustomers.map((c) => {
                    const waUrl = buildWhatsAppUrl(c.phone);
                    const cleanNote =
                      String(c.notes || "").trim().toLowerCase() ===
                      "registrado desde ventas / pedidos"
                        ? ""
                        : c.notes;
                    const subMeta = [c.city, cleanNote, c.email]
                      .filter(Boolean)
                      .join(" · ");

                    return (
                      <tr key={c.id}>
                        <td>
                          <div style={{ display: "grid", gap: "2px" }}>
                            <strong>{c.full_name || c.name}</strong>
                            {subMeta && (
                              <span
                                style={{ fontSize: "11px", color: "#6c7860" }}
                              >
                                {subMeta}
                              </span>
                            )}
                          </div>
                        </td>
                        <td>
                          {waUrl ? (
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noreferrer"
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                                padding: "4px 9px",
                                borderRadius: "999px",
                                background: "#edf1e6",
                                border: "1px solid #cdd8be",
                                color: "#3f4f2f",
                                fontSize: "12px",
                                fontWeight: "700",
                                textDecoration: "none",
                                whiteSpace: "nowrap",
                              }}
                            >
                              💬 {c.phone}
                            </a>
                          ) : (
                            <span style={{ color: "#9aa38e", fontSize: "12px" }}>
                              —
                            </span>
                          )}
                        </td>
                        <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                          <button
                            type="button"
                            title="Editar"
                            aria-label="Editar"
                            onClick={() => startEditCustomer(c)}
                            style={{
                              ...actionBtnStyle.edit,
                              padding: "5px 8px",
                              marginRight: "4px",
                            }}
                          >
                            ✎
                          </button>
                          <button
                            type="button"
                            title="Eliminar"
                            aria-label="Eliminar"
                            onClick={() => deleteCustomer(c.id)}
                            style={{
                              ...actionBtnStyle.del,
                              padding: "5px 8px",
                            }}
                          >
                            🗑
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredCustomers.length === 0 && (
                    <tr>
                      <td colSpan="3" className="empty">
                        {customers.length === 0
                          ? "Aún no tienes clientas registradas. ♙"
                          : "No hay clientas que coincidan."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {page === "Proveedores" && (
          <section className="panel">
            <div
              className="panel-heading"
              style={{
                alignItems: "center",
                gap: "10px",
                marginBottom: "14px",
              }}
            >
              <div style={{ display: "flex", alignItems: "baseline", gap: "8px" }}>
                <h3 style={{ margin: 0 }}>Proveedores</h3>
                <span
                  style={{
                    fontSize: "12px",
                    color: "#6c7860",
                    fontWeight: "600",
                  }}
                >
                  ({suppliers.length})
                </span>
              </div>

              <button
                type="button"
                className="primary"
                onClick={() => {
                  if (showSupplierForm) {
                    setShowSupplierForm(false);
                    setEditingSupplierId(null);
                    setSupplierForm(emptySupplierForm);
                  } else {
                    setEditingSupplierId(null);
                    setSupplierForm(emptySupplierForm);
                    setShowSupplierForm(true);
                  }
                }}
                style={{ padding: "8px 14px", fontSize: "13px" }}
              >
                {showSupplierForm ? "Cerrar" : "+ Agregar"}
              </button>
            </div>

            {showSupplierForm && (
              <form className="product-form" onSubmit={saveSupplier}>
                <label style={{ gridColumn: "1 / -1" }}>
                  Proveedor
                  <input
                    required
                    value={supplierForm.name}
                    onChange={(e) =>
                      setSupplierForm({ ...supplierForm, name: e.target.value })
                    }
                  />
                </label>

                <div
                  style={{
                    gridColumn: "1 / -1",
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "8px",
                  }}
                >
                  <label style={{ margin: 0 }}>
                    Contacto
                    <input
                      value={supplierForm.contactName}
                      onChange={(e) =>
                        setSupplierForm({
                          ...supplierForm,
                          contactName: e.target.value,
                        })
                      }
                    />
                  </label>

                  <label style={{ margin: 0 }}>
                    WhatsApp
                    <input
                      value={supplierForm.phone}
                      onChange={(e) =>
                        setSupplierForm({
                          ...supplierForm,
                          phone: e.target.value,
                        })
                      }
                    />
                  </label>
                </div>

                <label>
                  Rubro
                  <select
                    value={supplierForm.category}
                    style={compactSelectStyle}
                    onChange={(e) =>
                      setSupplierForm({
                        ...supplierForm,
                        category: e.target.value,
                      })
                    }
                  >
                    <option>Materia prima</option>
                    <option>Taller / Confección</option>
                    <option>Empaque</option>
                    <option>Ropa</option>
                    <option>General</option>
                  </select>
                </label>

                <label>
                  Correo (opcional)
                  <input
                    type="email"
                    value={supplierForm.email}
                    onChange={(e) =>
                      setSupplierForm({
                        ...supplierForm,
                        email: e.target.value,
                      })
                    }
                  />
                </label>

                <div className="form-actions">
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      setShowSupplierForm(false);
                      setEditingSupplierId(null);
                      setSupplierForm(emptySupplierForm);
                    }}
                  >
                    Cancelar
                  </button>
                  <button className="primary" disabled={savingSupplier}>
                    {savingSupplier
                      ? "Guardando..."
                      : editingSupplierId !== null
                        ? "Actualizar"
                        : "Guardar"}
                  </button>
                </div>
              </form>
            )}

            <div
              style={{
                position: "relative",
                display: "flex",
                alignItems: "center",
                marginBottom: "14px",
              }}
            >
              <input
                type="text"
                aria-label="Buscar proveedor"
                value={supplierSearch}
                onChange={(e) => setSupplierSearch(e.target.value)}
                placeholder="Buscar proveedor o rubro..."
                style={{
                  width: "100%",
                  padding: "9px 30px 9px 12px",
                  borderRadius: "8px",
                  border: "1px solid #d2dac7",
                }}
              />
              {supplierSearch && (
                <button
                  type="button"
                  aria-label="Limpiar búsqueda"
                  onClick={() => setSupplierSearch("")}
                  style={{
                    position: "absolute",
                    right: "6px",
                    background: "transparent",
                    border: "none",
                    color: "#6c7860",
                    fontWeight: "700",
                    fontSize: "16px",
                    cursor: "pointer",
                    padding: "2px 6px",
                  }}
                >
                  ×
                </button>
              )}
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Proveedor</th>
                    <th>WhatsApp</th>
                    <th style={{ textAlign: "right" }}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSuppliers.map((s) => {
                    const waUrl = buildWhatsAppUrl(s.phone);
                    const subMeta = [s.category, s.contact_name, s.email]
                      .filter(Boolean)
                      .join(" · ");

                    return (
                      <tr key={s.id}>
                        <td>
                          <div style={{ display: "grid", gap: "2px" }}>
                            <strong>{s.name}</strong>
                            {subMeta && (
                              <span
                                style={{ fontSize: "11px", color: "#6c7860" }}
                              >
                                {subMeta}
                              </span>
                            )}
                          </div>
                        </td>
                        <td>
                          {waUrl ? (
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noreferrer"
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                                padding: "4px 9px",
                                borderRadius: "999px",
                                background: "#edf1e6",
                                border: "1px solid #cdd8be",
                                color: "#3f4f2f",
                                fontSize: "12px",
                                fontWeight: "700",
                                textDecoration: "none",
                                whiteSpace: "nowrap",
                              }}
                            >
                              💬 {s.phone}
                            </a>
                          ) : (
                            <span style={{ color: "#9aa38e", fontSize: "12px" }}>
                              —
                            </span>
                          )}
                        </td>
                        <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                          <button
                            type="button"
                            title="Editar"
                            aria-label="Editar"
                            onClick={() => startEditSupplier(s)}
                            style={{
                              ...actionBtnStyle.edit,
                              padding: "5px 8px",
                              marginRight: "4px",
                            }}
                          >
                            ✎
                          </button>
                          <button
                            type="button"
                            title="Eliminar"
                            aria-label="Eliminar"
                            onClick={() => deleteSupplier(s.id)}
                            style={{
                              ...actionBtnStyle.del,
                              padding: "5px 8px",
                            }}
                          >
                            🗑
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredSuppliers.length === 0 && (
                    <tr>
                      <td colSpan="3" className="empty">
                        {suppliers.length === 0
                          ? "Aún no tienes proveedores registrados. 🏪"
                          : "No hay proveedores que coincidan."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {page === "Gastos" && (
          <section className="panel">
            <div
              className="panel-heading"
              style={{
                alignItems: "center",
                gap: "10px",
                marginBottom: "14px",
              }}
            >
              <div style={{ display: "flex", alignItems: "baseline", gap: "8px" }}>
                <h3 style={{ margin: 0 }}>Gastos</h3>
                <span
                  style={{
                    fontSize: "12px",
                    color: "#6c7860",
                    fontWeight: "600",
                  }}
                >
                  (${currentMonthExpensesAmount.toFixed(2)} este mes)
                </span>
              </div>

              <button
                type="button"
                className="primary"
                onClick={() => {
                  if (showExpenseForm) {
                    setShowExpenseForm(false);
                    setShowExpenseStockLink(false);
                    setEditingExpenseId(null);
                    setExpenseForm(emptyExpenseForm);
                    setExpenseProductFilter("");
                  } else {
                    setEditingExpenseId(null);
                    setShowExpenseStockLink(false);
                    setExpenseForm(emptyExpenseForm);
                    setShowExpenseForm(true);
                  }
                }}
                style={{ padding: "8px 14px", fontSize: "13px" }}
              >
                {showExpenseForm ? "Cerrar" : "+ Nuevo gasto"}
              </button>
            </div>

            {/* Resumen compacto de Capital vs Aporte adicional */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "10px",
                marginBottom: "14px",
              }}
            >
              <div
                style={{
                  padding: "11px 13px",
                  borderRadius: "12px",
                  background: "#f4f7ee",
                  border: "1px solid #d2dac7",
                }}
              >
                <div
                  style={{
                    fontSize: "11px",
                    color: "#5f6b53",
                    fontWeight: "600",
                  }}
                >
                  🏦 Capital LABODY
                </div>
                <strong
                  style={{
                    fontSize: "17px",
                    color: remainingCapitalBalance >= 0 ? "#2b3322" : "#a33b3b",
                  }}
                >
                  ${remainingCapitalBalance.toFixed(2)}
                </strong>
              </div>

              <div
                style={{
                  padding: "11px 13px",
                  borderRadius: "12px",
                  background: "#f9fbf6",
                  border: "1px solid #e2e8d8",
                }}
              >
                <div
                  style={{
                    fontSize: "11px",
                    color: "#5f6b53",
                    fontWeight: "600",
                  }}
                >
                  ✨ Aporte adicional
                </div>
                <strong style={{ fontSize: "17px", color: "#2b3322" }}>
                  ${personalPocketExpensesTotal.toFixed(2)}
                </strong>
              </div>
            </div>

            {showExpenseForm && (
              <form
                className="product-form"
                onSubmit={saveExpense}
                style={{ marginBottom: "16px" }}
              >
                <h4 style={{ margin: "0 0 4px 0", gridColumn: "1 / -1" }}>
                  {editingExpenseId !== null ? "Editar gasto" : "Nuevo gasto"}
                </h4>

                <div
                  style={{
                    gridColumn: "1 / -1",
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "8px",
                  }}
                >
                  <label style={{ margin: 0 }}>
                    Categoría
                    <select
                      value={expenseForm.category}
                      style={compactSelectStyle}
                      onChange={(e) => {
                        const nextCat = e.target.value;
                        const isProd = isProductionCategory(nextCat);
                        if (!isProd) setShowExpenseStockLink(false);
                        setExpenseForm((prev) => ({
                          ...prev,
                          category: nextCat,
                          addStock: isProd ? prev.addStock : false,
                        }));
                      }}
                    >
                      {EXPENSE_CATEGORIES.map((cat) => (
                        <option key={cat}>{cat}</option>
                      ))}
                    </select>
                  </label>

                  <label style={{ margin: 0 }}>
                    Pagado con
                    <select
                      value={expenseForm.paymentSource}
                      style={compactSelectStyle}
                      onChange={(e) =>
                        setExpenseForm({
                          ...expenseForm,
                          paymentSource: e.target.value,
                        })
                      }
                    >
                      {PAYMENT_SOURCES.map((src) => (
                        <option key={src.value} value={src.value}>
                          {src.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label style={{ gridColumn: "1 / -1", margin: 0 }}>
                  Concepto
                  <input
                    required={!isExpenseProdMode || !expenseForm.productId}
                    value={expenseForm.concept}
                    onChange={(e) =>
                      setExpenseForm({
                        ...expenseForm,
                        concept: e.target.value,
                        description: e.target.value,
                      })
                    }
                    placeholder="Ej. Telas, fundas, envío, publicidad..."
                  />
                </label>

                <div
                  style={{
                    gridColumn: "1 / -1",
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "8px",
                  }}
                >
                  <label style={{ margin: 0 }}>
                    Monto ($)
                    <input
                      required
                      type="number"
                      min="0"
                      step="0.01"
                      value={expenseForm.amount}
                      onChange={(e) =>
                        setExpenseForm({
                          ...expenseForm,
                          amount: e.target.value,
                        })
                      }
                    />
                  </label>

                  <label style={{ margin: 0 }}>
                    Fecha
                    <input
                      type="date"
                      value={expenseForm.expenseDate}
                      onChange={(e) =>
                        setExpenseForm({
                          ...expenseForm,
                          expenseDate: e.target.value,
                        })
                      }
                    />
                  </label>
                </div>

                {isExpenseProdMode && (
                  <div style={{ gridColumn: "1 / -1" }}>
                    <button
                      type="button"
                      onClick={() => setShowExpenseStockLink((prev) => !prev)}
                      style={{
                        background: "transparent",
                        border: "none",
                        color: "#435332",
                        fontWeight: "600",
                        fontSize: "12.5px",
                        cursor: "pointer",
                        padding: "2px 0",
                      }}
                    >
                      {showExpenseStockLink
                        ? "− Ocultar vínculo con inventario"
                        : "+ ¿Sumar prendas al stock de un modelo?"}
                    </button>
                  </div>
                )}

                {isExpenseProdMode && showExpenseStockLink && (
                  <div
                    style={{
                      gridColumn: "1 / -1",
                      padding: "12px",
                      borderRadius: "12px",
                      background: "#f9fbf6",
                      border: "1px solid #d7e0cb",
                      display: "grid",
                      gap: "10px",
                    }}
                  >
                    <label style={{ margin: 0 }}>
                      Modelo
                      <div
                        style={{
                          position: "relative",
                          display: "flex",
                          alignItems: "center",
                        }}
                      >
                        <input
                          type="text"
                          value={expenseProductFilter}
                          onChange={(e) => {
                            const nextVal = e.target.value;
                            setExpenseProductFilter(nextVal);
                            if (nextVal.trim()) {
                              const matches = orderedProducts.filter((p) =>
                                matchesQuickSearch(p, nextVal)
                              );
                              if (matches.length === 1) {
                                const qty = Number(expenseForm.quantity) || 1;
                                const unitCost = Number(matches[0].cost) || 0;
                                setExpenseForm((prev) => ({
                                  ...prev,
                                  productId: String(matches[0].id),
                                  unitCost,
                                  amount:
                                    unitCost > 0
                                      ? Number((qty * unitCost).toFixed(2))
                                      : prev.amount,
                                  concept:
                                    prev.concept ||
                                    `${prev.category}: ${formatProductLabel(matches[0])} x${qty}`,
                                }));
                              }
                            }
                          }}
                          placeholder="Buscar modelo..."
                          style={{
                            width: "100%",
                            paddingRight: expenseProductFilter ? "32px" : "12px",
                          }}
                        />
                        {expenseProductFilter && (
                          <button
                            type="button"
                            aria-label="Limpiar"
                            onClick={() => setExpenseProductFilter("")}
                            style={{
                              position: "absolute",
                              right: "8px",
                              background: "transparent",
                              border: "none",
                              color: "#6c7860",
                              fontWeight: "700",
                              fontSize: "16px",
                              cursor: "pointer",
                              padding: "2px 6px",
                            }}
                          >
                            ×
                          </button>
                        )}
                      </div>
                    </label>

                    {expenseProductFilter.trim() !== "" ? (
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: "6px",
                          maxHeight: "130px",
                          overflowY: "auto",
                        }}
                      >
                        {expenseSelectableProducts.map((p) => {
                          const isSelected =
                            String(expenseForm.productId) === String(p.id);
                          const variant = [p.size, p.color]
                            .filter(Boolean)
                            .join(" · ");
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => {
                                const qty = Number(expenseForm.quantity) || 1;
                                const unitCost = Number(p.cost) || 0;
                                setExpenseForm((prev) => ({
                                  ...prev,
                                  productId: String(p.id),
                                  unitCost,
                                  amount:
                                    unitCost > 0
                                      ? Number((qty * unitCost).toFixed(2))
                                      : prev.amount,
                                  concept:
                                    prev.concept ||
                                    `${prev.category}: ${formatProductLabel(p)} x${qty}`,
                                }));
                              }}
                              style={{
                                padding: "6px 10px",
                                borderRadius: "8px",
                                border: isSelected
                                  ? "1.5px solid #5c6f46"
                                  : "1px solid #d2dac7",
                                background: isSelected ? "#edf1e6" : "#ffffff",
                                color: "#2b3322",
                                fontSize: "12px",
                                fontWeight: isSelected ? "700" : "500",
                                cursor: "pointer",
                                textAlign: "left",
                              }}
                            >
                              <strong>{formatProductShortTitle(p)}</strong>
                              {variant ? ` (${variant})` : ""} · Costo: $
                              {Number(p.cost || 0).toFixed(2)}{" "}
                              <span style={{ color: "#6c7860" }}>
                                [{p.stock}]
                              </span>
                            </button>
                          );
                        })}
                        {expenseSelectableProducts.length === 0 && (
                          <small style={{ color: "#6c7860" }}>
                            Sin coincidencias.
                          </small>
                        )}
                      </div>
                    ) : (
                      <select
                        value={expenseForm.productId}
                        style={compactSelectStyle}
                        onChange={(e) => {
                          const id = e.target.value;
                          const found = orderedProducts.find(
                            (p) => String(p.id) === String(id)
                          );
                          const qty = Number(expenseForm.quantity) || 1;
                          const unitCost = found ? Number(found.cost) || 0 : 0;
                          setExpenseForm((prev) => ({
                            ...prev,
                            productId: id,
                            unitCost,
                            amount:
                              found && unitCost > 0
                                ? Number((qty * unitCost).toFixed(2))
                                : prev.amount,
                            concept:
                              prev.concept ||
                              (found
                                ? `${prev.category}: ${formatProductLabel(found)} x${qty}`
                                : ""),
                          }));
                        }}
                      >
                        <option value="">Selecciona un modelo...</option>
                        {orderedProducts.map((p) => (
                          <option key={p.id} value={p.id}>
                            {formatProductOptionText(p)}
                          </option>
                        ))}
                      </select>
                    )}

                    {expenseForm.productId && (
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1fr",
                          gap: "8px",
                          alignItems: "end",
                        }}
                      >
                        <label style={{ margin: 0 }}>
                          Unidades
                          <input
                            type="number"
                            min="1"
                            value={expenseForm.quantity}
                            onChange={(e) => {
                              const qty = Math.max(
                                1,
                                Number(e.target.value) || 1
                              );
                              const unitCost = Number(expenseForm.unitCost) || 0;
                              setExpenseForm((prev) => ({
                                ...prev,
                                quantity: e.target.value,
                                amount:
                                  unitCost > 0
                                    ? Number((qty * unitCost).toFixed(2))
                                    : prev.amount,
                              }));
                            }}
                          />
                        </label>

                        <label style={{ margin: 0 }}>
                          Costo und. ($)
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={expenseForm.unitCost}
                            onChange={(e) => {
                              const unitCost = Math.max(
                                0,
                                Number(e.target.value) || 0
                              );
                              const qty = Math.max(
                                1,
                                Number(expenseForm.quantity) || 1
                              );
                              setExpenseForm((prev) => ({
                                ...prev,
                                unitCost: e.target.value,
                                amount: Number((qty * unitCost).toFixed(2)),
                              }));
                            }}
                          />
                        </label>

                        <div
                          onClick={() =>
                            setExpenseForm((prev) => ({
                              ...prev,
                              addStock: !prev.addStock,
                            }))
                          }
                          style={{
                            gridColumn: "1 / -1",
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            padding: "8px 10px",
                            borderRadius: "8px",
                            background: "#ffffff",
                            border: "1px solid #d2dac7",
                            cursor: "pointer",
                            userSelect: "none",
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={Boolean(expenseForm.addStock)}
                            onChange={(e) =>
                              setExpenseForm((prev) => ({
                                ...prev,
                                addStock: e.target.checked,
                              }))
                            }
                            onClick={(e) => e.stopPropagation()}
                            style={{
                              width: "16px",
                              height: "16px",
                              margin: 0,
                              accentColor: "#5c6f46",
                            }}
                          />
                          <span
                            style={{
                              fontSize: "13px",
                              fontWeight: "600",
                              color: "#2b3322",
                            }}
                          >
                            Sumar unidades al stock
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="form-actions">
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      setShowExpenseForm(false);
                      setShowExpenseStockLink(false);
                      setEditingExpenseId(null);
                      setExpenseForm(emptyExpenseForm);
                      setExpenseProductFilter("");
                    }}
                  >
                    Cancelar
                  </button>
                  <button className="primary" disabled={savingExpense}>
                    {savingExpense
                      ? "Guardando..."
                      : editingExpenseId !== null
                        ? "Actualizar"
                        : "Guardar gasto"}
                  </button>
                </div>
              </form>
            )}

            {/* Lista limpia del mes actual */}
            <div>
              <h4
                style={{
                  margin: "0 0 10px 0",
                  color: "#2b3322",
                  fontSize: "14px",
                }}
              >
                {currentMonthLabel}
              </h4>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Detalle</th>
                      <th style={{ textAlign: "right" }}>Monto</th>
                      <th style={{ textAlign: "right" }}>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {currentMonthExpenses.map((g) => {
                      const displayCat =
                        g.category === "Mano de obra"
                          ? "Fabricación"
                          : g.category;
                      const isExtra = g.paymentSource === "propia";

                      return (
                        <tr key={g.id}>
                          <td>
                            <div style={{ display: "grid", gap: "4px" }}>
                              <strong>
                                {stripExpenseMeta(getExpenseLabel(g))}
                              </strong>
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "6px",
                                  flexWrap: "wrap",
                                }}
                              >
                                <span
                                  style={{
                                    padding: "1px 7px",
                                    borderRadius: "999px",
                                    fontSize: "10.5px",
                                    fontWeight: "700",
                                    background: isExtra ? "#fdf3dc" : "#edf1e6",
                                    color: isExtra ? "#8a6214" : "#435332",
                                  }}
                                >
                                  {isExtra ? "Aporte adicional" : "Capital"}
                                </span>
                                <span
                                  style={{ fontSize: "11px", color: "#6c7860" }}
                                >
                                  {displayCat}
                                  {g.expense_date ? ` · ${g.expense_date}` : ""}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td style={{ textAlign: "right" }}>
                            <strong>${Number(g.amount || 0).toFixed(2)}</strong>
                          </td>
                          <td
                            style={{ textAlign: "right", whiteSpace: "nowrap" }}
                          >
                            <button
                              type="button"
                              title="Editar"
                              aria-label="Editar"
                              onClick={() => startEditExpense(g)}
                              style={{
                                ...actionBtnStyle.edit,
                                padding: "5px 8px",
                                marginRight: "4px",
                              }}
                            >
                              ✎
                            </button>
                            <button
                              type="button"
                              title="Eliminar"
                              aria-label="Eliminar"
                              onClick={() => deleteExpense(g.id)}
                              style={{
                                ...actionBtnStyle.del,
                                padding: "5px 8px",
                              }}
                            >
                              🗑
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {currentMonthExpenses.length === 0 && (
                      <tr>
                        <td colSpan="3" className="empty">
                          Aún no hay gastos en {currentMonthLabel}. 💳
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Carpetas de meses anteriores */}
            {pastExpenseFolders.length > 0 && (
              <div style={{ marginTop: "20px", display: "grid", gap: "10px" }}>
                <h4
                  style={{
                    margin: 0,
                    color: "#435332",
                    fontSize: "14px",
                  }}
                >
                  Meses anteriores ({pastExpenseFolders.length})
                </h4>

                {pastExpenseFolders.map((folder) => {
                  const isOpen = Boolean(openExpenseFolders[folder.monthKey]);
                  return (
                    <div
                      key={folder.monthKey}
                      style={{
                        border: "1px solid #d7e0cb",
                        borderRadius: "12px",
                        background: "#f9fbf6",
                        overflow: "hidden",
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => toggleExpenseFolder(folder.monthKey)}
                        style={{
                          width: "100%",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: "12px",
                          padding: "12px 16px",
                          background: isOpen ? "#edf1e6" : "#f9fbf6",
                          border: "none",
                          cursor: "pointer",
                          textAlign: "left",
                          color: "#2b3322",
                        }}
                      >
                        <span style={{ fontWeight: "700", fontSize: "14px" }}>
                          {isOpen ? "📂" : "📁"} {folder.label}
                        </span>
                        <span
                          style={{
                            fontSize: "12px",
                            color: "#435332",
                            fontWeight: "600",
                          }}
                        >
                          {folder.items.length}{" "}
                          {folder.items.length === 1 ? "gasto" : "gastos"} ·{" "}
                          <strong>${folder.totalAmount.toFixed(2)}</strong>{" "}
                          {isOpen ? "▲" : "▼"}
                        </span>
                      </button>

                      {isOpen && (
                        <div
                          className="table-wrap"
                          style={{ padding: "8px 12px 12px" }}
                        >
                          <table>
                            <thead>
                              <tr>
                                <th>Detalle</th>
                                <th style={{ textAlign: "right" }}>Monto</th>
                                <th style={{ textAlign: "right" }}>Acciones</th>
                              </tr>
                            </thead>
                            <tbody>
                              {folder.items.map((g) => {
                                const displayCat =
                                  g.category === "Mano de obra"
                                    ? "Fabricación"
                                    : g.category;
                                const isExtra = g.paymentSource === "propia";

                                return (
                                  <tr key={g.id}>
                                    <td>
                                      <div
                                        style={{ display: "grid", gap: "4px" }}
                                      >
                                        <strong>
                                          {stripExpenseMeta(getExpenseLabel(g))}
                                        </strong>
                                        <div
                                          style={{
                                            display: "flex",
                                            alignItems: "center",
                                            gap: "6px",
                                            flexWrap: "wrap",
                                          }}
                                        >
                                          <span
                                            style={{
                                              padding: "1px 7px",
                                              borderRadius: "999px",
                                              fontSize: "10.5px",
                                              fontWeight: "700",
                                              background: isExtra
                                                ? "#fdf3dc"
                                                : "#edf1e6",
                                              color: isExtra
                                                ? "#8a6214"
                                                : "#435332",
                                            }}
                                          >
                                            {isExtra
                                              ? "Aporte adicional"
                                              : "Capital"}
                                          </span>
                                          <span
                                            style={{
                                              fontSize: "11px",
                                              color: "#6c7860",
                                            }}
                                          >
                                            {displayCat}
                                            {g.expense_date
                                              ? ` · ${g.expense_date}`
                                              : ""}
                                          </span>
                                        </div>
                                      </div>
                                    </td>
                                    <td style={{ textAlign: "right" }}>
                                      <strong>
                                        ${Number(g.amount || 0).toFixed(2)}
                                      </strong>
                                    </td>
                                    <td
                                      style={{
                                        textAlign: "right",
                                        whiteSpace: "nowrap",
                                      }}
                                    >
                                      <button
                                        type="button"
                                        title="Editar"
                                        aria-label="Editar"
                                        onClick={() => startEditExpense(g)}
                                        style={{
                                          ...actionBtnStyle.edit,
                                          padding: "5px 8px",
                                          marginRight: "4px",
                                        }}
                                      >
                                        ✎
                                      </button>
                                      <button
                                        type="button"
                                        title="Eliminar"
                                        aria-label="Eliminar"
                                        onClick={() => deleteExpense(g.id)}
                                        style={{
                                          ...actionBtnStyle.del,
                                          padding: "5px 8px",
                                        }}
                                      >
                                        🗑
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {page === "Reportes" && (
          <section className="panel">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "10px",
                marginBottom: "14px",
              }}
            >
              <div>
                <h3 style={{ margin: 0 }}>Resumen del negocio</h3>
                <span style={{ fontSize: "12px", color: "#6c7860" }}>
                  {reportPeriod === "this_month"
                    ? currentMonthLabel
                    : reportPeriod === "last_month"
                      ? lastMonthLabel
                      : "Todo el historial"}
                </span>
              </div>

              {/* Selector tipo píldora cómodo para celular */}
              <div
                style={{
                  display: "flex",
                  gap: "6px",
                  background: "#f4f7ee",
                  padding: "4px",
                  borderRadius: "10px",
                  border: "1px solid #d7e0cb",
                }}
              >
                {[
                  ["this_month", "Este mes"],
                  ["last_month", "Mes pasado"],
                  ["all", "Todo"],
                ].map(([val, label]) => {
                  const active = reportPeriod === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setReportPeriod(val)}
                      style={{
                        padding: "6px 11px",
                        borderRadius: "8px",
                        border: "none",
                        background: active ? "#5c6f46" : "transparent",
                        color: active ? "#ffffff" : "#435332",
                        fontSize: "12px",
                        fontWeight: "700",
                        cursor: "pointer",
                      }}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4 tarjetas limpias en lenguaje natural */}
            <div className="stats">
              <Stat
                icon="🛍"
                title="Total vendido"
                value={`$${reportSalesTotal.toFixed(2)}`}
                sub={`${reportFilteredSales.length} ${reportFilteredSales.length === 1 ? "venta" : "ventas"}`}
              />
              <Stat
                icon="💸"
                title="Costo + Gastos"
                value={`$${reportTotalOutflow.toFixed(2)}`}
                sub={`Prendas $${reportManufacturingCost.toFixed(2)} · Gastos $${reportExpensesTotal.toFixed(2)}`}
              />
              <Stat
                icon="✨"
                title="Ganancia neta"
                value={`$${reportNetProfit.toFixed(2)}`}
                sub={
                  reportNetProfit > 0
                    ? "Después de costos y gastos"
                    : "Aún cubriendo inversión"
                }
              />
              <Stat
                icon="🏦"
                title="Capital disponible"
                value={`$${remainingCapitalBalance.toFixed(2)}`}
                sub={`Aporte adicional: $${personalPocketExpensesTotal.toFixed(2)}`}
              />
            </div>

            {/* Tarjeta visual: ¿A dónde fue el dinero? */}
            <div
              style={{
                marginTop: "16px",
                padding: "14px 16px",
                borderRadius: "12px",
                background: "#f9fbf6",
                border: "1px solid #d7e0cb",
                display: "grid",
                gap: "10px",
              }}
            >
              <h4 style={{ margin: 0, fontSize: "14px", color: "#2b3322" }}>
                ¿Cómo se divide lo vendido?
              </h4>

              <div style={{ display: "grid", gap: "8px", fontSize: "13px" }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span style={{ color: "#435332" }}>1. Entró por ventas</span>
                  <strong style={{ color: "#2b3322" }}>
                    +${reportSalesTotal.toFixed(2)}
                  </strong>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span style={{ color: "#5f6b53" }}>
                    2. Costo de prendas vendidas
                  </span>
                  <span style={{ color: "#a33b3b", fontWeight: "600" }}>
                    -${reportManufacturingCost.toFixed(2)}
                  </span>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span style={{ color: "#5f6b53" }}>
                    3. Gastos (envíos, empaque, pauta...)
                  </span>
                  <span style={{ color: "#a33b3b", fontWeight: "600" }}>
                    -${reportExpensesTotal.toFixed(2)}
                  </span>
                </div>

                <div
                  style={{
                    borderTop: "1px solid #d7e0cb",
                    paddingTop: "8px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <strong style={{ color: "#2b3322", fontSize: "14px" }}>
                    Ganancia neta del período
                  </strong>
                  <strong
                    style={{
                      fontSize: "16px",
                      color: reportNetProfit >= 0 ? "#435332" : "#a33b3b",
                    }}
                  >
                    ${reportNetProfit.toFixed(2)}
                  </strong>
                </div>
              </div>
            </div>

            {/* Tabla limpia por modelo: solo 4 columnas para celular */}
            <div style={{ marginTop: "18px" }}>
              <h4
                style={{
                  margin: "0 0 8px 0",
                  fontSize: "14px",
                  color: "#2b3322",
                }}
              >
                Ganancia por modelo
              </h4>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Modelo</th>
                      <th style={{ textAlign: "center" }}>Unds.</th>
                      <th style={{ textAlign: "right" }}>Vendido</th>
                      <th style={{ textAlign: "right" }}>Ganancia</th>
                    </tr>
                  </thead>
                  <tbody>
                    {modelPerformanceStats.map((m) => (
                      <tr key={m.model}>
                        <td>
                          <strong>{m.model}</strong>
                        </td>
                        <td style={{ textAlign: "center" }}>{m.units}</td>
                        <td style={{ textAlign: "right" }}>
                          ${m.revenue.toFixed(2)}
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <strong
                            style={{
                              color: m.profit >= 0 ? "#435332" : "#a33b3b",
                            }}
                          >
                            ${m.profit.toFixed(2)}
                          </strong>
                        </td>
                      </tr>
                    ))}
                    {modelPerformanceStats.length === 0 && (
                      <tr>
                        <td colSpan="4" className="empty">
                          Aún no hay ventas en este período.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Comparativa mensual simple (3 columnas para celular) */}
            <div style={{ marginTop: "18px" }}>
              <h4
                style={{
                  margin: "0 0 8px 0",
                  fontSize: "14px",
                  color: "#2b3322",
                }}
              >
                Mes a mes
              </h4>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Mes</th>
                      <th style={{ textAlign: "right" }}>Vendido</th>
                      <th style={{ textAlign: "right" }}>Ganancia</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthlySummary.map((m) => {
                      const isBest =
                        bestMonth &&
                        bestMonth.salesTotal > 0 &&
                        m.monthKey === bestMonth.monthKey;
                      return (
                        <tr key={m.monthKey}>
                          <td>
                            <strong>{m.label}</strong>
                            {isBest && (
                              <span
                                style={{
                                  marginLeft: "6px",
                                  padding: "2px 7px",
                                  borderRadius: "999px",
                                  fontSize: "10px",
                                  fontWeight: "700",
                                  background: "#5c6f46",
                                  color: "#ffffff",
                                }}
                              >
                                ★ Mejor
                              </span>
                            )}
                          </td>
                          <td style={{ textAlign: "right" }}>
                            ${m.salesTotal.toFixed(2)}
                          </td>
                          <td style={{ textAlign: "right" }}>
                            <strong
                              style={{
                                color: m.net >= 0 ? "#435332" : "#a33b3b",
                              }}
                            >
                              ${m.net.toFixed(2)}
                            </strong>
                          </td>
                        </tr>
                      );
                    })}
                    {monthlySummary.length === 0 && (
                      <tr>
                        <td colSpan="3" className="empty">
                          Aún no hay movimientos registrados.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {page === "Usuarios" && (
          <section className="panel">
            <div className="panel-heading">
              <div>
                <h3>Gestión de Usuarios</h3>
                <p>Administra roles y estados de acceso al sistema.</p>
              </div>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Nombre</th>
                    <th>Rol</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingUsers && (
                    <tr>
                      <td colSpan="4" className="empty">
                        Cargando usuarios...
                      </td>
                    </tr>
                  )}
                  {!loadingUsers &&
                    usersList.map((u) => (
                      <tr key={u.id}>
                        <td>
                          <strong>{u.full_name || "Sin nombre"}</strong>
                        </td>
                        <td>
                          <select
                            value={u.role || "employee"}
                            disabled={profile.role !== "admin"}
                            style={{ ...compactSelectStyle, width: "auto" }}
                            onChange={(e) =>
                              updateUserProfile(u.id, { role: e.target.value })
                            }
                          >
                            <option value="admin">Administradora</option>
                            <option value="employee">Empleado</option>
                          </select>
                        </td>
                        <td>
                          <select
                            value={u.status || "active"}
                            disabled={profile.role !== "admin"}
                            style={{ ...compactSelectStyle, width: "auto" }}
                            onChange={(e) =>
                              updateUserProfile(u.id, {
                                status: e.target.value,
                              })
                            }
                          >
                            <option value="active">Activo</option>
                            <option value="inactive">Inactivo</option>
                          </select>
                        </td>
                        <td>
                          {profile.role === "admin" &&
                            u.id !== currentUserId && (
                              <button
                                type="button"
                                onClick={() => deleteUserProfile(u.id)}
                                style={actionBtnStyle.del}
                              >
                                Eliminar
                              </button>
                            )}
                        </td>
                      </tr>
                    ))}
                  {!loadingUsers && usersList.length === 0 && (
                    <tr>
                      <td colSpan="4" className="empty">
                        No hay usuarios registrados.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        <footer>LABODY.EC · Gestión de Boutique e Inventario 💚</footer>
      </main>
    </div>
  );
}

export default App;
