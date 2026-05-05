const STORAGE_KEY = "feelMonaco.operations.v1";
const SUPABASE_URL = "https://ummjeqgspadyzpzcgtmq.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_t3VYQsodpBHJWurdiwKWSw_k3nFH3MO";
const SUPABASE_TABLE = "feel_monaco_state";
const SUPABASE_ROW_ID = "main";
const CLOUD_POLL_MS = 7000;
const DEFAULT_PRODUCT_NAME = "Feel Monaco™";
const PRODUCT_GENDERS = ["Erkek", "Kadın"];
const ACTIVE_STATUSES = ["Beklemede", "Hazırlanıyor", "Gönderildi"];
const DEDUCTED_STATUSES = ["Gönderildi", "Tamamlandı"];

const moneyFormatter = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat("tr-TR");
const dateFormatter = new Intl.DateTimeFormat("tr-TR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const COST_PART_FIELDS = [
  { key: "perfumeBase", label: "Parfüm Bazı", selector: "#productPerfumeBaseCost" },
  { key: "bottle", label: "Şişe", selector: "#productBottleCost" },
  { key: "label", label: "Etiket", selector: "#productLabelCost" },
  { key: "box", label: "Kutu", selector: "#productBoxCost" },
  { key: "activeIngredient", label: "Etken Madde", selector: "#productActiveIngredientCost" },
];

const $ = (selector) => document.querySelector(selector);

const refs = {
  appLoader: $("#appLoader"),
  globalSearch: $("#globalSearch"),
  themeToggle: $("#themeToggle"),
  exportData: $("#exportData"),
  importData: $("#importData"),
  resetData: $("#resetData"),
  quickOrderButton: $("#quickOrderButton"),
  toast: $("#toast"),
  syncStatus: $("#syncStatus"),
  metricGrid: $("#metricGrid"),
  lowStockList: $("#lowStockList"),
  pendingOrderList: $("#pendingOrderList"),
  stockBars: $("#stockBars"),
  lowStockCount: $("#lowStockCount"),
  pendingOrderCount: $("#pendingOrderCount"),
  inventoryValueLabel: $("#inventoryValueLabel"),
  productForm: $("#productForm"),
  clearProductForm: $("#clearProductForm"),
  productList: $("#productList"),
  productFilter: $("#productFilter"),
  productCountLabel: $("#productCountLabel"),
  productTotalCostPreview: $("#productTotalCostPreview"),
  stockForm: $("#stockForm"),
  stockProduct: $("#stockProduct"),
  stockType: $("#stockType"),
  stockQuantity: $("#stockQuantity"),
  stockReason: $("#stockReason"),
  stockNotes: $("#stockNotes"),
  movementList: $("#movementList"),
  movementCountLabel: $("#movementCountLabel"),
  orderForm: $("#orderForm"),
  clearOrderForm: $("#clearOrderForm"),
  orderProduct: $("#orderProduct"),
  orderList: $("#orderList"),
  orderFilter: $("#orderFilter"),
  orderCountLabel: $("#orderCountLabel"),
  customerList: $("#customerList"),
  reportGrid: $("#reportGrid"),
  monthlyInsights: $("#monthlyInsights"),
  topProductsList: $("#topProductsList"),
  stockDonut: $("#stockDonut"),
  stockDonutValue: $("#stockDonutValue"),
  stockDonutLegend: $("#stockDonutLegend"),
  recentOrdersTable: $("#recentOrdersTable"),
  orderStatusSummary: $("#orderStatusSummary"),
};

let state = loadState();
let cloudReady = false;
let cloudSaving = false;
let cloudSaveTimer = 0;
let cloudPollingTimer = 0;
let lastCloudUpdatedAt = "";

function createSeedState() {
  return {
    theme: "light",
    products: [
      {
        id: uid(),
        name: DEFAULT_PRODUCT_NAME,
        sku: "FM-NOIR-50",
        category: "Extrait",
        size: "50 ML",
        gender: "Erkek",
        stock: 18,
        reorder: 6,
        cost: 640,
        costItems: {
          perfumeBase: 180,
          bottle: 95,
          label: 18,
          box: 42,
          activeIngredient: 120,
        },
        price: 1690,
        notes: "Akşam koleksiyonu, siyah kutu.",
        createdAt: nowIso(),
      },
      {
        id: uid(),
        name: DEFAULT_PRODUCT_NAME,
        sku: "FM-AZURE-75",
        category: "Normal",
        size: "100 ML",
        gender: "Kadın",
        stock: 9,
        reorder: 8,
        cost: 720,
        costItems: {
          perfumeBase: 210,
          bottle: 115,
          label: 22,
          box: 48,
          activeIngredient: 135,
        },
        price: 1890,
        notes: "Yaz vitrini için ön sıra.",
        createdAt: nowIso(),
      },
      {
        id: uid(),
        name: DEFAULT_PRODUCT_NAME,
        sku: "FM-OUD-50",
        category: "Extrait",
        size: "50 ML",
        gender: "Erkek",
        stock: 4,
        reorder: 5,
        cost: 980,
        costItems: {
          perfumeBase: 280,
          bottle: 140,
          label: 24,
          box: 58,
          activeIngredient: 210,
        },
        price: 2490,
        notes: "Limitli seri.",
        createdAt: nowIso(),
      },
    ],
    orders: [],
    movements: [],
  };
}

function seedOrders(nextState) {
  const products = nextState.products;

  nextState.orders = [
    {
      id: uid(),
      customerName: "Selin Arman",
      phone: "+90 532 000 11 22",
      address: "Nisantasi, Istanbul",
      productId: products[0].id,
      quantity: 2,
      status: "Beklemede",
      paymentStatus: "Kapora",
      notes: "Hediye paketi isteniyor.",
      stockDeducted: false,
      createdAt: nowIso(),
    },
    {
      id: uid(),
      customerName: "Emre Koral",
      phone: "+90 555 244 19 44",
      address: "Alsancak, Izmir",
      productId: products[2].id,
      quantity: 1,
      status: "Hazırlanıyor",
      paymentStatus: "Bekliyor",
      notes: "Kargo çıkmadan aranacak.",
      stockDeducted: false,
      createdAt: nowIso(),
    },
  ];

  nextState.movements = products.map((product) => ({
    id: uid(),
    productId: product.id,
    type: "in",
    quantity: product.stock,
    reason: "Açılış stoğu",
    notes: "Örnek veri",
    createdAt: nowIso(),
  }));

  return nextState;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return seedOrders(createSeedState());
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.products) || !Array.isArray(parsed.orders) || !Array.isArray(parsed.movements)) {
      return seedOrders(createSeedState());
    }

    return normalizeStateShape(parsed);
  } catch (error) {
    return seedOrders(createSeedState());
  }
}

function normalizeStateShape(parsed) {
  if (!parsed || !Array.isArray(parsed.products) || !Array.isArray(parsed.orders) || !Array.isArray(parsed.movements)) {
    return seedOrders(createSeedState());
  }

  return {
    theme: parsed.theme === "dark" ? "dark" : "light",
    products: parsed.products.map(normalizeProduct),
    orders: parsed.orders.map(normalizeOrder),
    movements: parsed.movements.map(normalizeMovement),
  };
}

function normalizeProduct(product) {
  return {
    id: product.id || uid(),
    name: DEFAULT_PRODUCT_NAME,
    sku: text(product.sku),
    category: text(product.category),
    size: text(product.size),
    gender: normalizeGender(product.gender),
    stock: positiveInteger(product.stock),
    reorder: positiveInteger(product.reorder),
    cost: positiveNumber(product.cost),
    costItems: normalizeCostItems(product.costItems || product),
    price: positiveNumber(product.price),
    notes: text(product.notes),
    createdAt: product.createdAt || nowIso(),
  };
}

function normalizeOrder(order) {
  return {
    id: order.id || uid(),
    customerName: text(order.customerName),
    phone: text(order.phone),
    address: text(order.address),
    productId: text(order.productId),
    quantity: Math.max(1, positiveInteger(order.quantity)),
    status: text(order.status) || "Beklemede",
    paymentStatus: text(order.paymentStatus) || "Bekliyor",
    notes: text(order.notes),
    stockDeducted: Boolean(order.stockDeducted),
    createdAt: order.createdAt || nowIso(),
  };
}

function normalizeMovement(movement) {
  return {
    id: movement.id || uid(),
    productId: text(movement.productId),
    type: movement.type === "out" ? "out" : "in",
    quantity: Math.max(1, positiveInteger(movement.quantity)),
    reason: text(movement.reason),
    notes: text(movement.notes),
    createdAt: movement.createdAt || nowIso(),
  };
}

function bindEvents() {
  document.querySelectorAll(".tab-button").forEach((button) => {
    button.addEventListener("click", () => activateTab(button.dataset.tab));
  });
  document.querySelectorAll("[data-jump-tab]").forEach((button) => {
    button.addEventListener("click", () => activateTab(button.dataset.jumpTab, button.dataset.jumpTab === "orders"));
  });
  document.querySelectorAll("[data-panel-action]").forEach((button) => {
    button.addEventListener("click", handlePanelAction);
  });

  refs.globalSearch.addEventListener("input", handleGlobalSearch);
  refs.productFilter.addEventListener("change", renderProducts);
  refs.orderFilter.addEventListener("change", renderOrders);
  refs.themeToggle.addEventListener("click", toggleTheme);
  refs.quickOrderButton.addEventListener("click", () => activateTab("orders", true));
  refs.productForm.addEventListener("submit", saveProduct);
  refs.clearProductForm.addEventListener("click", clearProductForm);
  $("#productCost").addEventListener("input", renderProductCostPreview);
  COST_PART_FIELDS.forEach(({ selector }) => {
    $(selector).addEventListener("input", renderProductCostPreview);
  });
  refs.stockForm.addEventListener("submit", saveStockMovement);
  refs.orderForm.addEventListener("submit", saveOrder);
  refs.clearOrderForm.addEventListener("click", clearOrderForm);
  refs.exportData.addEventListener("click", exportData);
  refs.importData.addEventListener("change", importData);
  refs.resetData.addEventListener("click", resetData);

  refs.productList.addEventListener("click", handleProductAction);
  refs.orderList.addEventListener("click", handleOrderAction);
}

function activateTab(tabId, shouldFocus = false) {
  document.querySelectorAll(".tab-button").forEach((button) => {
    button.classList.toggle("active", button.dataset.tab === tabId);
  });
  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.classList.toggle("active", panel.id === tabId);
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (tabId === "orders" && shouldFocus) {
    $("#customerName").focus();
  }
}

function handlePanelAction(event) {
  const action = event.currentTarget.dataset.panelAction;
  if (action === "toggle-theme") {
    toggleTheme();
    showToast("Tema değiştirildi.");
    return;
  }
  if (action === "export-data") {
    exportData();
    return;
  }
  if (action === "reset-data") {
    resetData();
    return;
  }
  if (action === "campaign-save") {
    showToast("Kampanya notu kaydedildi.");
    return;
  }
  if (action === "content-save") {
    showToast("İçerik notu kaydedildi.");
  }
}

function handleGlobalSearch() {
  const search = searchTerm();
  renderAll();
  if (!search) return;

  const productMatch = state.products.some((product) =>
    includesSearch([product.name, product.sku, product.category, product.size, product.gender, product.notes], search)
  );
  const orderMatch = state.orders.some((order) => {
    const product = findProduct(order.productId);
    return includesSearch(
      [order.customerName, order.phone, order.address, order.notes, product?.name, product?.sku, product?.gender],
      search
    );
  });
  const customerMatch = getCustomers().some((customer) =>
    includesSearch([customer.name, customer.phone, customer.address], search)
  );

  if (productMatch) {
    activateTab("products");
  } else if (orderMatch) {
    activateTab("orders");
  } else if (customerMatch) {
    activateTab("customers");
  } else {
    activateTab("products");
  }
}

function saveProduct(event) {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;

  const id = $("#productId").value;
  const product = {
    id: id || uid(),
    name: DEFAULT_PRODUCT_NAME,
    sku: $("#productSku").value.trim(),
    category: $("#productCategory").value.trim(),
    size: $("#productSize").value.trim(),
    gender: $("#productGender").value,
    stock: numberFrom("#productStock"),
    reorder: numberFrom("#productReorder"),
    cost: numberFrom("#productCost"),
    costItems: readCostItemsFromForm(),
    price: numberFrom("#productPrice"),
    notes: $("#productNotes").value.trim(),
    createdAt: id ? state.products.find((item) => item.id === id)?.createdAt || nowIso() : nowIso(),
  };

  if (!product.sku) {
    showToast("SKU zorunlu.");
    return;
  }

  const skuTaken = state.products.some(
    (item) => item.id !== id && item.sku.toLocaleLowerCase("tr-TR") === product.sku.toLocaleLowerCase("tr-TR")
  );
  if (skuTaken) {
    showToast("Bu SKU başka bir üründe kullanılıyor.");
    return;
  }

  if (product.price < productTotalCost(product)) {
    const approved = confirm("Satış fiyatı toplam maliyetten düşük. Yine de kaydedilsin mi?");
    if (!approved) return;
  }

  const index = state.products.findIndex((item) => item.id === id);
  if (index >= 0) {
    const previous = state.products[index];
    state.products[index] = product;
    const difference = product.stock - previous.stock;
    if (difference !== 0) {
      state.movements.unshift({
        id: uid(),
        productId: product.id,
        type: difference > 0 ? "in" : "out",
        quantity: Math.abs(difference),
        reason: "Ürün formu güncellemesi",
        notes: "Stok alanı elle değiştirildi.",
        createdAt: nowIso(),
      });
    }
    showToast("Ürün güncellendi.");
  } else {
    state.products.unshift(product);
    if (product.stock > 0) {
      state.movements.unshift({
        id: uid(),
        productId: product.id,
        type: "in",
        quantity: product.stock,
        reason: "Yeni ürün stoğu",
        notes: product.notes,
        createdAt: nowIso(),
      });
    }
    showToast("Ürün eklendi.");
  }

  persist();
  clearProductForm();
  renderAll();
}

function saveStockMovement(event) {
  event.preventDefault();
  if (!event.currentTarget.reportValidity()) return;

  const product = findProduct(refs.stockProduct.value);
  const quantity = numberFrom("#stockQuantity");
  const type = refs.stockType.value;
  const reason = refs.stockReason.value.trim();

  if (!product) {
    showToast("Ürün bulunamadı.");
    return;
  }

  if (type === "out" && product.stock < quantity) {
    showToast("Stok yetersiz. İşlem yapılmadı.");
    return;
  }

  product.stock += type === "in" ? quantity : -quantity;
  state.movements.unshift({
    id: uid(),
    productId: product.id,
    type,
    quantity,
    reason,
    notes: refs.stockNotes.value.trim(),
    createdAt: nowIso(),
  });

  persist();
  refs.stockForm.reset();
  refs.stockQuantity.value = "";
  showToast(type === "in" ? "Stok eklendi." : "Stok çıkarıldı.");
  renderAll();
}

function saveOrder(event) {
  event.preventDefault();
  if (!event.currentTarget.reportValidity()) return;

  const id = $("#orderId").value;
  const previous = id ? clone(state.orders.find((order) => order.id === id)) : null;
  const order = {
    id: id || uid(),
    customerName: $("#customerName").value.trim(),
    phone: $("#customerPhone").value.trim(),
    address: $("#customerAddress").value.trim(),
    productId: $("#orderProduct").value,
    quantity: numberFrom("#orderQuantity"),
    status: $("#orderStatus").value,
    paymentStatus: $("#paymentStatus").value,
    notes: $("#orderNotes").value.trim(),
    stockDeducted: previous?.stockDeducted || false,
    createdAt: previous?.createdAt || nowIso(),
  };

  if (!order.customerName || !order.phone) {
    showToast("Müşteri adı ve telefon zorunlu.");
    return;
  }

  const stockResult = reconcileOrderStock(order, previous);
  if (!stockResult.ok) {
    showToast(stockResult.message);
    return;
  }

  const index = state.orders.findIndex((item) => item.id === id);
  if (index >= 0) {
    state.orders[index] = order;
    showToast("Sipariş güncellendi.");
  } else {
    state.orders.unshift(order);
    showToast("Sipariş eklendi.");
  }

  persist();
  clearOrderForm();
  renderAll();
}

function reconcileOrderStock(nextOrder, previousOrder) {
  const product = findProduct(nextOrder.productId);
  if (!product) {
    return { ok: false, message: "Sipariş ürünü bulunamadı." };
  }

  const temporary = new Map(state.products.map((item) => [item.id, item.stock]));
  const previousWasDeducted = Boolean(previousOrder?.stockDeducted);
  const nextShouldDeduct = DEDUCTED_STATUSES.includes(nextOrder.status);
  const sameDeduction =
    previousWasDeducted &&
    nextShouldDeduct &&
    previousOrder.productId === nextOrder.productId &&
    previousOrder.quantity === nextOrder.quantity;

  if (previousWasDeducted && !sameDeduction) {
    temporary.set(previousOrder.productId, (temporary.get(previousOrder.productId) || 0) + previousOrder.quantity);
  }

  if (nextShouldDeduct && !sameDeduction) {
    const available = temporary.get(nextOrder.productId) || 0;
    if (available < nextOrder.quantity) {
      return { ok: false, message: "Bu sipariş için yeterli stok yok." };
    }
    temporary.set(nextOrder.productId, available - nextOrder.quantity);
  }

  state.products.forEach((item) => {
    item.stock = temporary.get(item.id) || 0;
  });

  if (previousWasDeducted && !sameDeduction) {
    state.movements.unshift({
      id: uid(),
      productId: previousOrder.productId,
      type: "in",
      quantity: previousOrder.quantity,
      reason: "Sipariş düzeltmesi",
      notes: `${previousOrder.customerName} siparişi stoktan geri alındı.`,
      createdAt: nowIso(),
    });
  }

  if (nextShouldDeduct && !sameDeduction) {
    state.movements.unshift({
      id: uid(),
      productId: nextOrder.productId,
      type: "out",
      quantity: nextOrder.quantity,
      reason: "Sipariş gönderimi",
      notes: `${nextOrder.customerName} siparişi stoktan düşüldü.`,
      createdAt: nowIso(),
    });
  }

  nextOrder.stockDeducted = nextShouldDeduct;
  return { ok: true };
}

function renderAll() {
  applyTheme();
  renderSelects();
  renderMonthlyInsights();
  renderDashboard();
  renderProducts();
  renderMovements();
  renderOrders();
  renderCustomers();
  renderReports();
}

function renderMonthlyInsights() {
  if (!refs.monthlyInsights) return;

  const monthMap = new Map();
  const ensureMonth = (value) => {
    const date = validDate(value);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    if (!monthMap.has(key)) {
      monthMap.set(key, {
        key,
        date,
        orders: 0,
        active: 0,
        units: 0,
        revenue: 0,
        stockIn: 0,
        stockOut: 0,
      });
    }
    return monthMap.get(key);
  };

  ensureMonth(new Date());

  state.orders.forEach((order) => {
    const month = ensureMonth(order.createdAt);
    month.orders += 1;
    month.active += ACTIVE_STATUSES.includes(order.status) ? 1 : 0;
    month.units += order.quantity;
    month.revenue += order.status === "İptal" ? 0 : orderTotal(order);
  });

  state.movements.forEach((movement) => {
    const month = ensureMonth(movement.createdAt);
    if (movement.type === "in") {
      month.stockIn += movement.quantity;
    } else {
      month.stockOut += movement.quantity;
    }
  });

  const months = [...monthMap.values()]
    .sort((a, b) => b.date - a.date)
    .slice(0, 8);

  refs.monthlyInsights.innerHTML = months.length
    ? months
        .map(
          (month) => `
            <article class="month-card">
              <div class="month-card-head">
                <div class="month-icon">${icon("month")}</div>
                <div>
                  <strong>${escapeHtml(monthLabel(month.date))}</strong>
                  <span>${month.orders} sipariş · ${month.active} aktif</span>
                </div>
              </div>
              <div class="month-stats">
                <span>${icon("money")}Ciro <b class="money-value">${money(month.revenue)}</b></span>
                <span>${icon("bottle")}Adet <b>${month.units}</b></span>
                <span>${icon("stock")}Giriş <b>${month.stockIn}</b></span>
                <span>${icon("orders")}Çıkış <b>${month.stockOut}</b></span>
              </div>
            </article>
          `
        )
        .join("")
    : emptyState("Aylık bilgi oluşmadı.");
}

function renderDashboard() {
  const inventoryUnits = state.products.reduce((sum, product) => sum + product.stock, 0);
  const inventoryCost = state.products.reduce((sum, product) => sum + product.stock * productTotalCost(product), 0);
  const inventoryRevenue = state.products.reduce((sum, product) => sum + product.stock * product.price, 0);
  const activeOrders = state.orders.filter((order) => ACTIVE_STATUSES.includes(order.status));
  const activeOrderValue = activeOrders.reduce((sum, order) => sum + orderTotal(order), 0);
  const lowStock = getLowStockProducts();

  const metrics = [
    ["products", "Toplam stok", numberFormatter.format(inventoryUnits), `${state.products.length} ürün çeşidi`],
    ["money", "Stok maliyeti", money(inventoryCost), "Toplam maliyete göre"],
    ["reports", "Satış potansiyeli", money(inventoryRevenue), `Brüt kar ${money(inventoryRevenue - inventoryCost)}`],
    ["orders", "Aktif sipariş", numberFormatter.format(activeOrders.length), money(activeOrderValue)],
  ];

  refs.metricGrid.innerHTML = metrics
    .map(
      ([iconName, label, value, detail]) => `
        <article class="metric-card">
          <div class="metric-top">
            ${icon(iconName, "metric-icon")}
            <p>${escapeHtml(label)}</p>
          </div>
          <strong class="${isMoneyText(value) ? "money-value" : ""}">${escapeHtml(value)}</strong>
          <span>${escapeHtml(detail)}</span>
        </article>
      `
    )
    .join("");

  refs.lowStockCount.textContent = `${lowStock.length} ürün`;
  refs.lowStockList.innerHTML = lowStock.length
    ? lowStock
        .map(
          (product) => `
          <article class="mini-row">
            <div class="row-icon">${icon("warning")}</div>
            <div>
              <strong>${escapeHtml(product.name)}</strong>
              <span>${escapeHtml(product.sku)} · Kritik ${product.reorder}</span>
            </div>
            <span class="pill warn">${product.stock} adet</span>
          </article>
        `
        )
        .join("")
    : emptyState("Kritik stokta ürün yok.");

  refs.pendingOrderCount.textContent = `${activeOrders.length} kayıt`;
  refs.pendingOrderList.innerHTML = activeOrders.length
    ? activeOrders
        .slice(0, 6)
        .map((order) => {
          const product = findProduct(order.productId);
          return `
            <article class="mini-row">
              <div class="row-icon">${icon("orders")}</div>
              <div>
                <strong>${escapeHtml(order.customerName)}</strong>
                <span>${escapeHtml(product?.name || "Ürün silinmiş")} · ${order.quantity} adet</span>
              </div>
              <span class="pill">${escapeHtml(order.status)}</span>
            </article>
          `;
        })
        .join("")
    : emptyState("Aktif sipariş yok.");

  refs.inventoryValueLabel.innerHTML = moneyMarkup(inventoryCost);
  const maxStock = Math.max(1, ...state.products.map((product) => product.stock));
  refs.stockBars.innerHTML = state.products.length
    ? state.products
        .slice()
        .sort((a, b) => a.stock - b.stock)
        .map((product) => {
          const ratio = Math.max(4, Math.round((product.stock / maxStock) * 100));
          return `
            <div class="stock-bar">
              <div>
                <strong>${icon("bottle")}${escapeHtml(product.name)}</strong>
                <span>${escapeHtml(product.sku)}</span>
              </div>
              <div class="track"><div class="fill" style="width:${ratio}%"></div></div>
              <span class="pill ${product.stock <= product.reorder ? "warn" : "good"}">${product.stock} adet</span>
            </div>
          `;
        })
        .join("")
    : emptyState("Ürün kaydı yok.");

  renderDashboardShowcase(inventoryUnits, activeOrders);
}

function renderDashboardShowcase(inventoryUnits, activeOrders) {
  renderTopProducts();
  renderStockDonut(inventoryUnits);
  renderRecentOrders();
  renderOrderStatusSummary(activeOrders);
}

function renderTopProducts() {
  if (!refs.topProductsList) return;

  const soldByProduct = state.orders.reduce((map, order) => {
    if (order.status === "İptal") return map;
    map.set(order.productId, (map.get(order.productId) || 0) + order.quantity);
    return map;
  }, new Map());

  const products = state.products
    .slice()
    .sort((a, b) => (soldByProduct.get(b.id) || 0) - (soldByProduct.get(a.id) || 0) || b.stock - a.stock)
    .slice(0, 5);

  refs.topProductsList.innerHTML = products.length
    ? products
        .map((product) => {
          const sold = soldByProduct.get(product.id) || 0;
          return `
            <article class="product-rank-row">
              <div class="product-thumb">${icon("bottle")}</div>
              <div>
                <strong>${escapeHtml(product.sku)}</strong>
                <small>${sold} adet satış · ${product.stock} stok</small>
              </div>
              <span class="money-value">${money(product.price)}</span>
            </article>
          `;
        })
        .join("")
    : emptyState("Ürün kaydı yok.");
}

function renderStockDonut(inventoryUnits) {
  if (!refs.stockDonut || !refs.stockDonutValue || !refs.stockDonutLegend) return;

  const inStock = state.products.filter((product) => product.stock > product.reorder).reduce((sum, item) => sum + item.stock, 0);
  const lowStock = state.products.filter((product) => product.stock > 0 && product.stock <= product.reorder).reduce((sum, item) => sum + item.stock, 0);
  const outOfStock = state.products.filter((product) => product.stock === 0).length;
  const total = Math.max(1, inventoryUnits);
  const inStockRatio = Math.round((inStock / total) * 100);
  const lowStockRatio = Math.round((lowStock / total) * 100);

  refs.stockDonutValue.textContent = numberFormatter.format(inventoryUnits);
  refs.stockDonut.style.background = `
    radial-gradient(circle at center, var(--surface) 0 47%, transparent 48%),
    conic-gradient(var(--brand) 0 ${inStockRatio}%, var(--amber) ${inStockRatio}% ${inStockRatio + lowStockRatio}%, #e9dcd7 ${inStockRatio + lowStockRatio}% 100%)
  `;
  refs.stockDonutLegend.innerHTML = `
    <span><i></i>Stokta <b>${inStock} adet</b></span>
    <span><i class="warning"></i>Az stok <b>${lowStock} adet</b></span>
    <span><i class="empty"></i>Stokta yok <b>${outOfStock} ürün</b></span>
  `;
}

function renderRecentOrders() {
  if (!refs.recentOrdersTable) return;

  const orders = state.orders.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);
  refs.recentOrdersTable.innerHTML = orders.length
    ? `
      <table>
        <thead>
          <tr>
            <th>Sipariş No</th>
            <th>Müşteri</th>
            <th>Tutar</th>
            <th>Durum</th>
            <th>Tarih</th>
          </tr>
        </thead>
        <tbody>
          ${orders
            .map(
              (order, index) => `
                <tr>
                  <td>#SIP-${String(index + 1).padStart(3, "0")}</td>
                  <td>${escapeHtml(order.customerName)}</td>
                  <td class="money-value">${money(orderTotal(order))}</td>
                  <td><span class="pill ${order.status === "İptal" ? "warn" : order.status === "Tamamlandı" ? "good" : ""}">${escapeHtml(order.status)}</span></td>
                  <td>${formatDate(order.createdAt)}</td>
                </tr>
              `
            )
            .join("")}
        </tbody>
      </table>
    `
    : emptyState("Sipariş kaydı yok.");
}

function renderOrderStatusSummary(activeOrders) {
  if (!refs.orderStatusSummary) return;

  const rows = [
    ["orders", "Toplam Sipariş", state.orders.length],
    ["note", "Hazırlanan", state.orders.filter((order) => order.status === "Hazırlanıyor").length],
    ["export", "Kargoya Verilen", state.orders.filter((order) => order.status === "Gönderildi").length],
    ["save", "Teslim Edilen", state.orders.filter((order) => order.status === "Tamamlandı").length],
    ["clear", "İptal Edilen", state.orders.filter((order) => order.status === "İptal").length],
    ["spark", "Aktif", activeOrders.length],
  ];

  refs.orderStatusSummary.innerHTML = rows
    .map(
      ([iconName, label, value]) => `
        <article class="status-row">
          ${icon(iconName)}
          <strong>${escapeHtml(label)}</strong>
          <small>${numberFormatter.format(value)}</small>
        </article>
      `
    )
    .join("");
}

function renderProducts() {
  const search = searchTerm();
  const filter = refs.productFilter.value;
  let products = state.products.filter((product) =>
    includesSearch([product.name, product.sku, product.category, product.size, product.gender, product.notes], search)
  );

  if (filter === "low") {
    products = products.filter((product) => product.stock <= product.reorder);
  }
  if (filter === "profitable") {
    products = products.sort((a, b) => productMargin(b) - productMargin(a));
  } else {
    products = products.sort((a, b) => a.name.localeCompare(b.name, "tr"));
  }

  refs.productCountLabel.textContent = `${products.length} ürün`;
  refs.productList.innerHTML = products.length
    ? PRODUCT_GENDERS.map((gender) =>
        productGenderGroup(gender, products.filter((product) => product.gender === gender))
      ).join("")
    : emptyState("Ürün bulunamadı.");
}

function productGenderGroup(gender, products) {
  const title = `${gender} Parfümleri`;
  const iconName = gender === "Kadın" ? "spark" : "bottle";

  return `
    <section class="gender-section">
      <div class="gender-section-head">
        <div>
          <h3>${icon(iconName)}${escapeHtml(title)}</h3>
          <span>${products.length} ürün listeleniyor</span>
        </div>
        <span class="pill">${escapeHtml(gender)}</span>
      </div>
      <div class="data-grid">
        ${products.length ? products.map(productCard).join("") : emptyState(`${title} listesinde ürün yok.`)}
      </div>
    </section>
  `;
}

function productCard(product) {
  const margin = productMargin(product);
  const marginRate = product.price > 0 ? Math.round((margin / product.price) * 100) : 0;
  const extraCost = productExtraCost(product);
  const totalCost = productTotalCost(product);
  const costItems = normalizeCostItems(product.costItems);
  const statusClass = product.stock <= product.reorder ? "warn" : "good";
  const statusText = product.stock <= product.reorder ? "Kritik" : "Sağlıklı";

  return `
    <article class="data-card">
      <div class="card-head">
        <div class="card-title-with-icon">
          <div class="card-icon">${icon("bottle")}</div>
          <div>
            <strong>${escapeHtml(product.name)}</strong>
            <span>${escapeHtml(product.sku)} · ${escapeHtml(product.gender)} · ${escapeHtml(product.category || "Koleksiyon yok")} · ${escapeHtml(product.size || "Hacim yok")}</span>
          </div>
        </div>
        <span class="pill ${statusClass}">${statusText}</span>
      </div>
      <div class="card-meta">
        <div class="meta-cell"><span>${icon("stock")}Stok</span><b>${product.stock} adet</b></div>
        <div class="meta-cell"><span>${icon("warning")}Kritik stok</span><b>${product.reorder} adet</b></div>
        <div class="meta-cell"><span>${icon("customers")}Cinsiyet</span><b>${escapeHtml(product.gender)}</b></div>
        <div class="meta-cell"><span>${icon("money")}Alış</span><b class="money-value">${money(product.cost)}</b></div>
        <div class="meta-cell"><span>${icon("products")}Ek maliyet</span><b class="money-value">${money(extraCost)}</b></div>
        <div class="meta-cell"><span>${icon("money")}Toplam maliyet</span><b class="money-value">${money(totalCost)}</b></div>
        <div class="meta-cell"><span>${icon("money")}Satış</span><b class="money-value">${money(product.price)}</b></div>
        <div class="meta-cell"><span>${icon("reports")}Birim kar</span><b class="money-value">${money(margin)}</b></div>
        <div class="meta-cell"><span>${icon("spark")}Marj</span><b>%${marginRate}</b></div>
      </div>
      <div class="cost-chip-list">
        ${COST_PART_FIELDS.map(
          (field) => `<span>${escapeHtml(field.label)} <b class="money-value">${money(costItems[field.key])}</b></span>`
        ).join("")}
      </div>
      <span>${escapeHtml(product.notes || "Not yok")}</span>
      <div class="card-actions">
        <button class="micro-button primary" data-action="edit-product" data-id="${product.id}" type="button">${icon("note")}Düzenle</button>
        <button class="micro-button danger" data-action="delete-product" data-id="${product.id}" type="button">${icon("clear")}Sil</button>
      </div>
    </article>
  `;
}

function renderSelects() {
  const options = state.products
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name, "tr"))
    .map((product) => `<option value="${product.id}">${escapeHtml(product.name)} · ${escapeHtml(product.gender)} · ${escapeHtml(product.sku)} · ${product.stock} adet</option>`)
    .join("");

  const emptyOption = `<option value="">Ürün seç</option>`;
  refs.stockProduct.innerHTML = emptyOption + options;
  refs.orderProduct.innerHTML = emptyOption + options;
}

function renderMovements() {
  const search = searchTerm();
  const movements = state.movements
    .filter((movement) => {
      const product = findProduct(movement.productId);
      return includesSearch([product?.name, product?.sku, movement.reason, movement.notes], search);
    })
    .slice(0, 80);

  refs.movementCountLabel.textContent = `${movements.length} kayıt`;
  refs.movementList.innerHTML = movements.length
    ? movements
        .map((movement) => {
          const product = findProduct(movement.productId);
          const sign = movement.type === "in" ? "+" : "-";
          return `
            <article class="timeline-item">
              <div class="movement-dot ${movement.type === "out" ? "out" : ""}">${sign}</div>
              <div>
                <strong>${icon(movement.type === "in" ? "import" : "export")}${escapeHtml(product?.name || "Ürün silinmiş")}</strong>
                <span>${escapeHtml(movement.reason)} · ${escapeHtml(movement.notes || "Not yok")}</span>
              </div>
              <span class="pill">${sign}${movement.quantity} · ${formatDate(movement.createdAt)}</span>
            </article>
          `;
        })
        .join("")
    : emptyState("Stok hareketi yok.");
}

function renderOrders() {
  const search = searchTerm();
  const filter = refs.orderFilter.value;
  let orders = state.orders.filter((order) => {
    const product = findProduct(order.productId);
    return includesSearch(
      [order.customerName, order.phone, order.address, order.notes, product?.name, product?.sku],
      search
    );
  });

  if (filter === "active") {
    orders = orders.filter((order) => ACTIVE_STATUSES.includes(order.status));
  } else if (filter !== "all") {
    orders = orders.filter((order) => order.status === filter);
  }

  orders = orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  refs.orderCountLabel.textContent = `${orders.length} sipariş`;
  refs.orderList.innerHTML = orders.length ? orders.map(orderCard).join("") : emptyState("Sipariş bulunamadı.");
}

function orderCard(order) {
  const product = findProduct(order.productId);
  const statusClass = order.status === "İptal" ? "warn" : order.status === "Tamamlandı" ? "good" : "";
  const nextStatus = getNextStatus(order.status);
  const nextButton = nextStatus
    ? `<button class="micro-button primary" data-action="next-order" data-id="${order.id}" type="button">${icon("spark")}${escapeHtml(nextStatus)}</button>`
    : "";

  return `
    <article class="data-card">
      <div class="card-head">
        <div class="card-title-with-icon">
          <div class="card-icon">${icon("orders")}</div>
          <div>
            <strong>${escapeHtml(order.customerName)}</strong>
            <span>${escapeHtml(order.phone)} · ${escapeHtml(product?.sku || "SKU yok")}</span>
          </div>
        </div>
        <span class="pill ${statusClass}">${escapeHtml(order.status)}</span>
      </div>
      <div class="card-meta">
        <div class="meta-cell"><span>${icon("bottle")}Ürün</span><b>${escapeHtml(product?.name || "Ürün silinmiş")}</b></div>
        <div class="meta-cell"><span>${icon("products")}Adet</span><b>${order.quantity}</b></div>
        <div class="meta-cell"><span>${icon("money")}Tutar</span><b class="money-value">${money(orderTotal(order))}</b></div>
        <div class="meta-cell"><span>${icon("money")}Ödeme</span><b>${escapeHtml(order.paymentStatus)}</b></div>
        <div class="meta-cell"><span>${icon("stock")}Stok</span><b>${order.stockDeducted ? "Düşüldü" : "Bekliyor"}</b></div>
      </div>
      <span>${icon("address")}${escapeHtml(order.address || "Adres yok")} · ${icon("note")}${escapeHtml(order.notes || "Not yok")}</span>
      <div class="card-actions">
        ${nextButton}
        <button class="micro-button" data-action="edit-order" data-id="${order.id}" type="button">${icon("note")}Düzenle</button>
        <button class="micro-button danger" data-action="delete-order" data-id="${order.id}" type="button">${icon("clear")}Sil</button>
      </div>
    </article>
  `;
}

function renderCustomers() {
  const customers = getCustomers().filter((customer) =>
    includesSearch([customer.name, customer.phone, customer.address], searchTerm())
  );

  refs.customerList.innerHTML = customers.length
    ? customers
        .map(
          (customer) => `
            <article class="data-card">
              <div class="card-head">
                <div class="card-title-with-icon">
                  <div class="card-icon">${icon("customers")}</div>
                  <div>
                    <strong>${escapeHtml(customer.name)}</strong>
                    <span>${icon("phone")}${escapeHtml(customer.phone)}</span>
                  </div>
                </div>
                <span class="pill">${customer.orders} sipariş</span>
              </div>
              <div class="card-meta">
                <div class="meta-cell"><span>${icon("money")}Toplam tutar</span><b class="money-value">${money(customer.total)}</b></div>
                <div class="meta-cell"><span>${icon("orders")}Aktif sipariş</span><b>${customer.active}</b></div>
                <div class="meta-cell"><span>${icon("bottle")}Toplam adet</span><b>${customer.units}</b></div>
                <div class="meta-cell"><span>${icon("spark")}Son durum</span><b>${escapeHtml(customer.lastStatus)}</b></div>
              </div>
              <span>${icon("address")}${escapeHtml(customer.address || "Adres yok")}</span>
            </article>
          `
        )
        .join("")
    : emptyState("Müşteri kaydı yok.");
}

function renderReports() {
  const cards = [
    ["stock", "Stok değeri", money(0), "Rapor bilgisi sıfırlandı."],
    ["reports", "Satış potansiyeli", money(0), "Rapor bilgisi sıfırlandı."],
    ["orders", "Tamamlanan satış", money(0), "Rapor bilgisi sıfırlandı."],
    ["money", "Tahsilat bekleyen", money(0), "Rapor bilgisi sıfırlandı."],
    ["spark", "En yüksek birim kar", money(0), "Rapor bilgisi sıfırlandı."],
    ["customers", "Müşteri tabanı", "0", "Rapor bilgisi sıfırlandı."],
  ];

  refs.reportGrid.innerHTML = cards
    .map(
      ([iconName, title, value, body]) => `
        <article class="report-card">
          <h3>${icon(iconName)}${escapeHtml(title)}</h3>
          <strong class="${isMoneyText(value) ? "money-value" : ""}">${escapeHtml(value)}</strong>
          <p>${escapeHtml(body)}</p>
        </article>
      `
    )
    .join("");
}

function handleProductAction(event) {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const product = findProduct(button.dataset.id);
  if (!product) return;

  if (button.dataset.action === "edit-product") {
    $("#productId").value = product.id;
    $("#productName").value = DEFAULT_PRODUCT_NAME;
    $("#productSku").value = product.sku;
    setSelectValue("#productCategory", product.category, "Normal");
    setSelectValue("#productSize", product.size, "50 ML");
    setSelectValue("#productGender", product.gender, "Erkek");
    $("#productStock").value = product.stock;
    $("#productReorder").value = product.reorder;
    $("#productCost").value = product.cost;
    writeCostItemsToForm(product.costItems);
    $("#productPrice").value = product.price;
    $("#productNotes").value = product.notes;
    renderProductCostPreview();
    window.scrollTo({ top: 0, behavior: "smooth" });
    showToast("Ürün forma alındı.");
  }

  if (button.dataset.action === "delete-product") {
    const usedByOrder = state.orders.some((order) => order.productId === product.id);
    if (usedByOrder) {
      showToast("Bu ürün siparişlerde kullanıldığı için silinmedi.");
      return;
    }

    const approved = confirm(`${product.name} silinsin mi?`);
    if (!approved) return;

    state.products = state.products.filter((item) => item.id !== product.id);
    state.movements = state.movements.filter((item) => item.productId !== product.id);
    persist();
    renderAll();
    showToast("Ürün silindi.");
  }
}

function handleOrderAction(event) {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const order = state.orders.find((item) => item.id === button.dataset.id);
  if (!order) return;

  if (button.dataset.action === "edit-order") {
    $("#orderId").value = order.id;
    $("#customerName").value = order.customerName;
    $("#customerPhone").value = order.phone;
    $("#customerAddress").value = order.address;
    $("#orderProduct").value = order.productId;
    $("#orderQuantity").value = order.quantity;
    $("#orderStatus").value = order.status;
    $("#paymentStatus").value = order.paymentStatus;
    $("#orderNotes").value = order.notes;
    window.scrollTo({ top: 0, behavior: "smooth" });
    showToast("Sipariş forma alındı.");
  }

  if (button.dataset.action === "next-order") {
    const previous = clone(order);
    order.status = getNextStatus(order.status);
    const result = reconcileOrderStock(order, previous);
    if (!result.ok) {
      Object.assign(order, previous);
      showToast(result.message);
      return;
    }
    persist();
    renderAll();
    showToast(`Sipariş durumu: ${order.status}.`);
  }

  if (button.dataset.action === "delete-order") {
    const approved = confirm(`${order.customerName} siparişi silinsin mi?`);
    if (!approved) return;

    if (order.stockDeducted) {
      const product = findProduct(order.productId);
      if (product) {
        product.stock += order.quantity;
        state.movements.unshift({
          id: uid(),
          productId: order.productId,
          type: "in",
          quantity: order.quantity,
          reason: "Sipariş silindi",
          notes: `${order.customerName} siparişi silindiği için stok geri alındı.`,
          createdAt: nowIso(),
        });
      }
    }

    state.orders = state.orders.filter((item) => item.id !== order.id);
    persist();
    renderAll();
    showToast("Sipariş silindi.");
  }
}

function getNextStatus(status) {
  if (status === "Beklemede") return "Hazırlanıyor";
  if (status === "Hazırlanıyor") return "Gönderildi";
  if (status === "Gönderildi") return "Tamamlandı";
  if (status === "İptal") return "Beklemede";
  return "";
}

function clearProductForm() {
  refs.productForm.reset();
  $("#productId").value = "";
  $("#productName").value = DEFAULT_PRODUCT_NAME;
  $("#productCategory").value = "Extrait";
  $("#productSize").value = "50 ML";
  $("#productGender").value = "Erkek";
  $("#productStock").value = "";
  $("#productReorder").value = "5";
  $("#productCost").value = "";
  writeCostItemsToForm();
  $("#productPrice").value = "";
  renderProductCostPreview();
}

function clearOrderForm() {
  refs.orderForm.reset();
  $("#orderId").value = "";
  $("#orderQuantity").value = "1";
  $("#orderStatus").value = "Beklemede";
  $("#paymentStatus").value = "Bekliyor";
}

function exportData() {
  const payload = JSON.stringify(state, null, 2);
  const blob = new Blob([payload], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `feel-monaco-yedek-${toDateInput(new Date())}.json`;
  link.click();
  URL.revokeObjectURL(url);
  showToast("Veri dosyası hazırlandı.");
}

async function initCloudSync() {
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
    setSyncStatus("Yerel kayıt", "offline");
    return;
  }

  setSyncStatus("Bulut bağlanıyor", "syncing");

  try {
    const remote = await fetchCloudState();
    cloudReady = true;

    if (remote?.data && hasBusinessData(remote.data)) {
      state = normalizeStateShape(remote.data);
      writeLocalState();
      lastCloudUpdatedAt = remote.updated_at || "";
      renderAll();
      setSyncStatus("Bulut senkron", "online");
      showToast("Bulut verileri yüklendi.");
    } else {
      await saveCloudStateNow();
      setSyncStatus("Bulut senkron", "online");
      showToast("Bu cihazdaki veriler buluta aktarıldı.");
    }

    clearInterval(cloudPollingTimer);
    cloudPollingTimer = setInterval(pollCloudState, CLOUD_POLL_MS);
  } catch (error) {
    cloudReady = false;
    setSyncStatus("Supabase tablo bekliyor", "error");
    showToast("Supabase tablosu hazır değil. supabase-schema.sql dosyasını çalıştır.");
  }
}

function hasBusinessData(data) {
  return Boolean(data?.products?.length || data?.orders?.length || data?.movements?.length);
}

async function fetchCloudState() {
  const rows = await cloudRequest(
    `${SUPABASE_TABLE}?id=eq.${encodeURIComponent(SUPABASE_ROW_ID)}&select=data,updated_at`
  );
  return Array.isArray(rows) ? rows[0] : null;
}

async function saveCloudStateNow() {
  if (!cloudReady || cloudSaving) return;

  cloudSaving = true;
  setSyncStatus("Kaydediliyor", "syncing");

  try {
    const rows = await cloudRequest(SUPABASE_TABLE, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates,return=representation",
      },
      body: JSON.stringify({
        id: SUPABASE_ROW_ID,
        data: state,
        updated_at: nowIso(),
      }),
    });
    const saved = Array.isArray(rows) ? rows[0] : null;
    lastCloudUpdatedAt = saved?.updated_at || nowIso();
    setSyncStatus("Bulut senkron", "online");
  } catch (error) {
    setSyncStatus("Senkron hatası", "error");
    showToast("Buluta kaydedilemedi. İnternet veya Supabase tablo ayarını kontrol edin.");
  } finally {
    cloudSaving = false;
  }
}

function queueCloudSave() {
  if (!cloudReady) return;
  clearTimeout(cloudSaveTimer);
  cloudSaveTimer = setTimeout(saveCloudStateNow, 450);
}

async function pollCloudState() {
  if (!cloudReady || cloudSaving) return;

  try {
    const remote = await fetchCloudState();
    if (!remote?.data || !remote.updated_at || remote.updated_at === lastCloudUpdatedAt) return;

    const remoteTime = Date.parse(remote.updated_at);
    const currentTime = Date.parse(lastCloudUpdatedAt || "1970-01-01T00:00:00.000Z");
    if (remoteTime <= currentTime) return;

    state = normalizeStateShape(remote.data);
    lastCloudUpdatedAt = remote.updated_at;
    writeLocalState();
    renderAll();
    setSyncStatus("Bulut senkron", "online");
    showToast("Başka cihazdaki değişiklikler yüklendi.");
  } catch (error) {
    setSyncStatus("Senkron hatası", "error");
  }
}

async function cloudRequest(path, options = {}) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    throw new Error(await response.text());
  }

  if (response.status === 204) return null;
  return response.json();
}

function importData(event) {
  const file = event.target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result || ""));
      if (!Array.isArray(parsed.products) || !Array.isArray(parsed.orders) || !Array.isArray(parsed.movements)) {
        showToast("Dosya yapısı uygun değil.");
        return;
      }

      state = {
        theme: parsed.theme === "dark" ? "dark" : "light",
        products: parsed.products.map(normalizeProduct),
        orders: parsed.orders.map(normalizeOrder),
        movements: parsed.movements.map(normalizeMovement),
      };
      persist();
      renderAll();
      showToast("Veriler içe aktarıldı.");
    } catch (error) {
      showToast("Dosya okunamadı.");
    } finally {
      event.target.value = "";
    }
  };
  reader.readAsText(file);
}

function resetData() {
  const approved = confirm("Mevcut kayıtlar silinip örnek veriye dönülsün mü?");
  if (!approved) return;
  state = seedOrders(createSeedState());
  persist();
  clearProductForm();
  clearOrderForm();
  renderAll();
  showToast("Örnek veri yüklendi.");
}

function toggleTheme() {
  state.theme = state.theme === "dark" ? "light" : "dark";
  persist();
  applyTheme();
}

function applyTheme() {
  document.body.classList.toggle("dark", state.theme === "dark");
}

function persist() {
  writeLocalState();
  queueCloudSave();
}

function writeLocalState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function getLowStockProducts() {
  return state.products
    .filter((product) => product.stock <= product.reorder)
    .sort((a, b) => a.stock - b.stock);
}

function getCustomers() {
  const map = new Map();
  state.orders.forEach((order) => {
    const key = order.phone || order.customerName;
    const current =
      map.get(key) || {
        name: order.customerName,
        phone: order.phone,
        address: order.address,
        orders: 0,
        active: 0,
        units: 0,
        total: 0,
        lastCreatedAt: order.createdAt,
        lastStatus: order.status,
      };

    current.name = order.customerName || current.name;
    current.phone = order.phone || current.phone;
    current.address = order.address || current.address;
    current.orders += 1;
    current.active += ACTIVE_STATUSES.includes(order.status) ? 1 : 0;
    current.units += order.quantity;
    current.total += order.status === "İptal" ? 0 : orderTotal(order);
    if (new Date(order.createdAt) >= new Date(current.lastCreatedAt)) {
      current.lastCreatedAt = order.createdAt;
      current.lastStatus = order.status;
    }
    map.set(key, current);
  });

  return [...map.values()].sort((a, b) => b.total - a.total);
}

function findProduct(id) {
  return state.products.find((product) => product.id === id);
}

function orderTotal(order) {
  const product = findProduct(order.productId);
  return (product?.price || 0) * order.quantity;
}

function productMargin(product) {
  return product.price - productTotalCost(product);
}

function productTotalCost(product) {
  return positiveNumber(product?.cost) + productExtraCost(product);
}

function productExtraCost(product) {
  const items = normalizeCostItems(product?.costItems || {});
  return COST_PART_FIELDS.reduce((sum, field) => sum + positiveNumber(items[field.key]), 0);
}

function normalizeCostItems(items = {}) {
  return COST_PART_FIELDS.reduce((normalized, field) => {
    normalized[field.key] = positiveNumber(items[field.key]);
    return normalized;
  }, {});
}

function readCostItemsFromForm() {
  return COST_PART_FIELDS.reduce((items, field) => {
    items[field.key] = numberFrom(field.selector);
    return items;
  }, {});
}

function writeCostItemsToForm(items = {}) {
  const normalized = normalizeCostItems(items);
  COST_PART_FIELDS.forEach((field) => {
    $(field.selector).value = normalized[field.key] || "";
  });
}

function renderProductCostPreview() {
  if (!refs.productTotalCostPreview) return;
  const draft = {
    cost: numberFrom("#productCost"),
    costItems: readCostItemsFromForm(),
  };
  refs.productTotalCostPreview.innerHTML = `Toplam maliyet: ${moneyMarkup(productTotalCost(draft))}`;
}

function money(value) {
  return moneyFormatter.format(Number.isFinite(value) ? value : 0);
}

function moneyMarkup(value) {
  return `<span class="money-value">${escapeHtml(money(value))}</span>`;
}

function isMoneyText(value) {
  const textValue = String(value || "");
  return textValue.includes("₺") || textValue.includes("TL");
}

function numberFrom(selector) {
  return Number($(selector).value || 0);
}

function setSelectValue(selector, value, fallback) {
  const select = $(selector);
  const hasOption = [...select.options].some((option) => option.value === value);
  select.value = hasOption ? value : fallback;
}

function normalizeGender(value) {
  const normalized = text(value);
  return PRODUCT_GENDERS.includes(normalized) ? normalized : "Erkek";
}

function positiveNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : 0;
}

function positiveInteger(value) {
  const number = parseInt(value, 10);
  return Number.isFinite(number) && number > 0 ? number : 0;
}

function text(value) {
  return String(value || "").trim();
}

function searchTerm() {
  return refs.globalSearch.value.trim().toLocaleLowerCase("tr-TR");
}

function includesSearch(values, search) {
  if (!search) return true;
  return values
    .filter(Boolean)
    .some((value) => String(value).toLocaleLowerCase("tr-TR").includes(search));
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function emptyState(message) {
  return `<div class="empty-state">${escapeHtml(message)}</div>`;
}

function icon(name, className = "icon") {
  return `<svg class="${className}" aria-hidden="true"><use href="#icon-${name}"></use></svg>`;
}

function formatDate(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return dateFormatter.format(date);
}

function validDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? new Date() : date;
}

function monthLabel(value) {
  return new Intl.DateTimeFormat("tr-TR", {
    month: "long",
    year: "numeric",
  }).format(validDate(value));
}

function toDateInput(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function nowIso() {
  return new Date().toISOString();
}

function uid() {
  const randomId = globalThis.crypto?.randomUUID?.bind(globalThis.crypto);
  if (randomId) return randomId();
  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

let toastTimer;
function showToast(message) {
  refs.toast.textContent = message;
  refs.toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => refs.toast.classList.remove("show"), 2600);
}

function setSyncStatus(message, status = "offline") {
  if (!refs.syncStatus) return;
  refs.syncStatus.textContent = message;
  refs.syncStatus.classList.remove("online", "syncing", "error");
  if (status !== "offline") {
    refs.syncStatus.classList.add(status);
  }
}

function hideLoader() {
  document.body.classList.add("loaded");
  setTimeout(() => refs.appLoader?.remove(), 720);
}

bindEvents();
clearProductForm();
clearOrderForm();
persist();
renderAll();
initCloudSync();
window.addEventListener("load", () => setTimeout(hideLoader, 450));
setTimeout(hideLoader, 1400);
