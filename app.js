/* US -> Korea Fruit Gift Manager | Cloudflare Pages + Supabase Edition
 * Requires: config.js + @supabase/supabase-js@2 + supabase/schema.sql executed in SQL Editor.
 */
(() => {
  "use strict";

  const COURIERS = ["CJ대한통운", "우체국택배", "롯데택배", "한진택배", "로젠택배"];
  const TRACK_URLS = {
    "CJ대한통운": (n) => `https://www.cjlogistics.com/ko/tool/parcel/tracking?gnbInvcNo=${encodeURIComponent(n)}`,
    "우체국택배": (n) => `https://service.epost.go.kr/trace.RetrieveDomRigiTraceList.comm?sid1=${encodeURIComponent(n)}`,
    "롯데택배": (n) => `https://www.lotteglogis.com/home/reservation/tracking/linkView?InvNo=${encodeURIComponent(n)}`,
    "한진택배": (n) => `https://www.hanjin.com/kor/CMS/DeliveryMgr/WaybillResult.do?mCode=MN038&schLang=KR&wblnumText2=${encodeURIComponent(n)}`,
    "로젠택배": (n) => `https://www.ilogen.com/web/personal/trace/${encodeURIComponent(n)}`,
  };

  const cfg = window.APP_CONFIG || {};
  const sb = window.supabase && cfg.SUPABASE_URL && cfg.SUPABASE_PUBLISHABLE_KEY
    ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_PUBLISHABLE_KEY)
    : null;
  const BUCKET = cfg.STORAGE_BUCKET || "box-photos";
  const PRODUCT_BUCKET = cfg.PRODUCT_IMAGE_BUCKET || "product-images";

  const I18N = {
    ko: {
      brandSub: "미국 주문 · 한국 산지직송 과일 선물",
      navOrder: "주문하기",
      navTrack: "배송조회",
      navAdmin: "US 관리자",
      navMom: "엄마 발송",
      toggleBtn: "EN",
      eyebrow: "미국 주문 · 한국 산지직송",
      heroTitle: "한국의 소중한 분들께<br />가장 신선한 과일을 전하세요",
      heroDesc: "카카오톡 문의보다 빠르고 정확하게! 주문서를 작성하시면 주문번호가 즉시 발급되며, Venmo 입금 확인 후 한국에서 포장 실물 사진과 송장번호를 보내드립니다.",
      step1: "과일 선택 및 받는 분 주소 입력",
      step2: "주문번호 메모 후 Venmo 입금",
      step3: "포장 실물 사진 & 송장번호 안내",
      secProducts: "1. 과일 선물세트 선택 (여러 개 선택 가능)",
      secProductsSub: "한국 전국 무료배송 포함 · 원하시는 옵션을 모두 담아주세요",
      secRecipient: "2. 받으실 분 정보 (한국)",
      postcodeBtn: "🔍 도로명 주소 검색",
      lblRName: "받는 분 성함 *",
      lblRPhone: "받는 분 휴대폰 번호 *",
      lblRZip: "우편번호",
      lblRAddr: "도로명 주소 + 상세주소 (동/호수) *",
      lblRMemo: "공동현관 비밀번호 / 배송 요청사항",
      secGift: "3. 선물 메시지 & 희망 배송일",
      lblPDate: "희망 도착일 (참고용)",
      lblOccasion: "기념일 / 용도",
      lblCard: "리본 / 감사 카드 문구",
      lblReveal: "받는 분께 보내는 분 성함을 함께 표기해 주세요",
      secSender: "4. 주문하시는 분 정보 (미국)",
      lblSName: "주문자 성함 *",
      lblKakao: "카카오톡 닉네임",
      lblVenmo: "Venmo 아이디/이름",
      lblContact: "이메일 또는 미국 연락처",
      sumTitle: "주문 요약",
      sumShipLbl: "한국 전국 배송비",
      sumShipVal: "포함",
      sumTotalLbl: "결제 금액 (USD)",
      sumPayHint: "주문 제출 후 발급되는 주문번호를 Venmo 메모란에 입력해 입금해 주세요.",
      submitBtn: "주문 접수하고 주문번호 받기",
      trackTitle: "주문 / 배송 조회",
      trackDesc: "주문 완료 후 받으신 주문번호(예: F-1009)를 입력해 주세요.",
      btnTrack: "조회하기",
      steps: ["주문 접수", "입금 확인", "포장 완료", "발송 완료", "배송 완료"],
    },
    en: {
      brandSub: "Order in the US · Fresh Delivery in Korea",
      navOrder: "Order",
      navTrack: "Track",
      navAdmin: "US Admin",
      navMom: "Mom (KR)",
      toggleBtn: "한국어",
      eyebrow: "US Orders · Farm-Direct Korea Shipping",
      heroTitle: "Send Korea’s freshest gift fruit<br />to family & friends back home",
      heroDesc: "Skip the messy chat back-and-forth. Submit your recipient info, get an instant Order ID, pay via Venmo, and receive a real packed box photo + tracking number.",
      step1: "Pick a fruit box & Korean address",
      step2: "Pay Venmo with your Order ID memo",
      step3: "Get a box photo & tracking number",
      secProducts: "1. Choose Fruit Gift Boxes (Multi-select)",
      secProductsSub: "Includes nationwide KR shipping · add as many boxes as you like",
      secRecipient: "2. Recipient Info (Korea)",
      postcodeBtn: "🔍 Search KR Address",
      lblRName: "Recipient Name *",
      lblRPhone: "Recipient Mobile (010) *",
      lblRZip: "Postal Code",
      lblRAddr: "Road Name Address + Apt/Unit *",
      lblRMemo: "Entrance Passcode / Delivery Note",
      secGift: "3. Gift Message & Preferred Date",
      lblPDate: "Preferred Delivery Date (est.)",
      lblOccasion: "Occasion",
      lblCard: "Ribbon / Card Message",
      lblReveal: "Include sender's name on the gift",
      secSender: "4. Sender Info (US)",
      lblSName: "Your Full Name *",
      lblKakao: "KakaoTalk Nickname",
      lblVenmo: "Venmo Handle / Name",
      lblContact: "Email or US Phone",
      sumTitle: "Order Summary",
      sumShipLbl: "Korea Shipping",
      sumShipVal: "Included",
      sumTotalLbl: "Total (USD)",
      sumPayHint: "Paste your Order ID into the Venmo payment note after submitting.",
      submitBtn: "Place Order & Get Order ID",
      trackTitle: "Track Your Order",
      trackDesc: "Enter your Order ID (e.g., F-1009) to check live status.",
      btnTrack: "Track",
      steps: ["Received", "Paid", "Packed", "Shipped", "Delivered"],
    },
  };

  const state = {
    lang: "ko",
    view: "order",
    session: null,
    role: null, // 'admin' | 'mom' | null
    settings: {
      businessNameKr: "하늘과일 선물",
      businessNameEn: "Hanul Fruit Gift",
      venmoHandle: "@your-venmo-handle",
      zelleInfo: "",
      defaultFxRate: 1400,
      venmoFeeRate: 0.019,
      venmoFeeFlat: 0.10,
      cutoffNoticeKr: "미국 중부시간(CST) 오후 6시 이전 입금 확인 건 → 한국 다음 영업일 발송",
      cutoffNoticeEn: "Orders paid by 6:00 PM CST ship the next Korean business day.",
      holidayBannerKr: "",
      holidayBannerEn: "",
      showHolidayBanner: false,
    },
    products: [],
    adminOrders: [],
    momOrders: [],
    cart: {}, // { [sku]: qty }
    adminTab: "orders",
    adminFilter: "all",
    adminSearch: "",
    momTab: "pending",
  };

  // ---------- Helpers ----------
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function fmtUsd(n) { return "$" + Number(n || 0).toFixed(2); }
  function fmtKrw(n) { return "₩" + Math.round(Number(n || 0)).toLocaleString("ko-KR"); }
  function calcProfit(o) {
    const fx = Number(o.fxRate || state.settings.defaultFxRate || 1400);
    return Number(o.usdSale || 0) - Number(o.venmoFee || 0) - Number(o.krwCost || 0) / fx;
  }

  function statusClass(st) {
    return {
      New: "st-new",
      "Payment Pending": "st-payment-pending",
      "Paid - Ready for KR": "st-paid-ready",
      Packed: "st-packed",
      Shipped: "st-shipped",
      Delivered: "st-delivered",
      Cancelled: "st-cancelled",
    }[st] || "st-new";
  }

  function statusLabelKr(st) {
    return {
      New: "신규 접수",
      "Payment Pending": "입금 대기",
      "Paid - Ready for KR": "발송 대기",
      Packed: "포장 완료",
      Shipped: "발송 완료",
      Delivered: "배송 완료",
      Cancelled: "취소됨",
    }[st] || st;
  }

  function toast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove("show"), 2400);
  }

  async function copyText(text, label = "복사되었습니다") {
    try {
      await navigator.clipboard.writeText(text);
      toast(`✓ ${label}`);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      toast(`✓ ${label}`);
    }
  }

  function showSetupAlert(msg) {
    const el = $("#setupAlert");
    if (!msg) {
      el.classList.add("hidden");
      return;
    }
    el.innerHTML = msg;
    el.classList.remove("hidden");
  }

  // Row mappers (DB snake_case -> UI camelCase)
  function mapSettings(row) {
    if (!row) return state.settings;
    return {
      businessNameKr: row.business_name_kr,
      businessNameEn: row.business_name_en,
      venmoHandle: row.venmo_handle,
      zelleInfo: row.zelle_info || "",
      kakaoChannelUrl: row.kakao_channel_url || "",
      defaultFxRate: Number(row.default_fx_rate || 1400),
      venmoFeeRate: Number(row.venmo_fee_rate ?? 0.019),
      venmoFeeFlat: Number(row.venmo_fee_flat ?? 0.10),
      cutoffNoticeKr: row.cutoff_notice_kr || "",
      cutoffNoticeEn: row.cutoff_notice_en || "",
      holidayBannerKr: row.holiday_banner_kr || "",
      holidayBannerEn: row.holiday_banner_en || "",
      showHolidayBanner: Boolean(row.show_holiday_banner),
    };
  }

  function mapProduct(r) {
    return {
      sku: r.sku,
      nameKr: r.name_kr,
      nameEn: r.name_en,
      descKr: r.desc_kr || "",
      descEn: r.desc_en || "",
      badgeKr: r.badge_kr || "",
      badgeEn: r.badge_en || "",
      usdPrice: Number(r.usd_price || 0),
      krwCost: Number(r.krw_cost || 0),
      active: Boolean(r.active),
      emoji: r.emoji || "🎁",
      imageUrl: r.image_url || "",
      sortOrder: Number(r.sort_order || 0),
    };
  }

  function mapOrder(r) {
    return {
      id: r.id,
      orderDate: r.order_date,
      status: r.status,
      senderName: r.sender_name,
      kakaoNickname: r.kakao_nickname || "",
      venmoName: r.venmo_name || "",
      senderContact: r.sender_contact || "",
      recipientName: r.recipient_name,
      recipientPhone: r.recipient_phone,
      postalCode: r.postal_code || "",
      address: r.address,
      deliveryMemo: r.delivery_memo || "",
      productSku: r.product_sku,
      productNameKr: r.product_name_kr,
      productNameEn: r.product_name_en,
      cardMessage: r.card_message || "",
      preferredDate: r.preferred_date || "",
      revealSender: Boolean(r.reveal_sender),
      occasion: r.occasion || "",
      paid: Boolean(r.paid),
      usdSale: Number(r.usd_sale || 0),
      venmoFee: Number(r.venmo_fee || 0),
      krwCost: Number(r.krw_cost || 0),
      fxRate: Number(r.fx_rate || 1400),
      courier: r.courier || "",
      trackingNumber: r.tracking_number || "",
      momShipped: Boolean(r.mom_shipped),
      customerNotified: Boolean(r.customer_notified),
      photoUrl: r.photo_url || "",
      notes: r.notes || "",
    };
  }

  function mapMomOrder(r) {
    return {
      id: r.id,
      status: r.status,
      preferredDate: r.preferred_date || "",
      productNameKr: r.product_name_kr,
      recipientName: r.recipient_name,
      recipientPhone: r.recipient_phone,
      postalCode: r.postal_code || "",
      address: r.address,
      deliveryMemo: r.delivery_memo || "",
      cardMessage: r.card_message || "",
      revealSender: Boolean(r.reveal_sender),
      senderName: r.sender_name || "",
      courier: r.courier || "",
      trackingNumber: r.tracking_number || "",
      momShipped: Boolean(r.mom_shipped),
      photoUrl: r.photo_url || "",
    };
  }

  // ---------- Image Compression ----------
  function compressImageToBlob(file, maxWidth = 1000, quality = 0.78) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const ratio = Math.min(1, maxWidth / img.width);
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(img.width * ratio);
          canvas.height = Math.round(img.height * ratio);
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          canvas.toBlob(
            (blob) => (blob ? resolve(blob) : reject(new Error("Image compression failed"))),
            "image/jpeg",
            quality
          );
        };
        img.onerror = reject;
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  // ---------- Supabase Loaders ----------
  async function loadPublicData() {
    const badge = $("#syncBadge");
    if (!sb) {
      badge.textContent = "● Config Missing";
      badge.classList.add("offline");
      showSetupAlert("<strong>config.js</strong> 또는 Supabase JS SDK가 로드되지 않았습니다.");
      return;
    }

    const [setRes, prodRes] = await Promise.all([
      sb.from("settings").select("*").eq("id", 1).maybeSingle(),
      sb.from("products").select("*").order("sort_order", { ascending: true }).order("sku", { ascending: true }),
    ]);

    if (setRes.error || prodRes.error) {
      badge.textContent = "● Setup Needed";
      badge.classList.add("offline");
      const errMsg = (setRes.error || prodRes.error).message;
      showSetupAlert(
        `<strong>Supabase 데이터베이스 설정이 필요합니다.</strong> Supabase SQL Editor에서 <code>supabase/schema.sql</code>을 실행해 주세요.<br /><span class="tiny">(${esc(errMsg)})</span>`
      );
      return;
    }

    showSetupAlert("");
    badge.textContent = "● Supabase Live";
    badge.classList.remove("offline");

    if (setRes.data) state.settings = mapSettings(setRes.data);
    state.products = (prodRes.data || []).map(mapProduct);
    if (!Object.keys(state.cart).length) {
      const first = state.products.find((p) => p.active);
      if (first) state.cart[first.sku] = 1;
    }
  }

  async function refreshSessionAndRole() {
    if (!sb) return;
    const { data } = await sb.auth.getSession();
    state.session = data?.session || null;
    state.role = null;
    if (state.session) {
      const { data: roleRow } = await sb
        .from("user_roles")
        .select("role")
        .eq("user_id", state.session.user.id)
        .maybeSingle();
      state.role = roleRow?.role || null;
    }
  }

  async function loadAdminData() {
    if (!sb || state.role !== "admin") return;
    const [ordRes, prodRes, setRes] = await Promise.all([
      sb.from("orders").select("*").order("created_at", { ascending: false }),
      sb.from("products").select("*").order("sort_order", { ascending: true }).order("sku", { ascending: true }),
      sb.from("settings").select("*").eq("id", 1).maybeSingle(),
    ]);
    if (ordRes.error) { toast("주문 불러오기 실패: " + ordRes.error.message); return; }
    state.adminOrders = (ordRes.data || []).map(mapOrder);
    if (!prodRes.error) state.products = (prodRes.data || []).map(mapProduct);
    if (!setRes.error && setRes.data) state.settings = mapSettings(setRes.data);
  }

  async function loadMomData() {
    if (!sb || !(state.role === "mom" || state.role === "admin")) return;
    const { data, error } = await sb.rpc("get_mom_orders");
    if (error) { toast("목록 불러오기 실패: " + error.message); return; }
    state.momOrders = (data || []).map(mapMomOrder);
  }

  // ---------- Routing & Auth Gate ----------
  function applyLang() {
    const t = I18N[state.lang];
    $("#brandTitle").textContent = state.lang === "ko" ? state.settings.businessNameKr : state.settings.businessNameEn;
    $("#brandSub").textContent = t.brandSub;
    $("#navOrder").textContent = t.navOrder;
    $("#navTrack").textContent = t.navTrack;
    $("#navAdmin").textContent = t.navAdmin;
    $("#navMom").textContent = t.navMom;
    $("#langToggle").textContent = t.toggleBtn;
    $("#heroEyebrow").textContent = t.eyebrow;
    $("#heroTitle").innerHTML = t.heroTitle;
    $("#heroDesc").textContent = t.heroDesc;
    $("#step1Text").textContent = t.step1;
    $("#step2Text").textContent = t.step2;
    $("#step3Text").textContent = t.step3;
    $("#secProducts").textContent = t.secProducts;
    $("#secProductsSub").textContent = t.secProductsSub;
    $("#secRecipient").textContent = t.secRecipient;
    $("#btnPostcode").textContent = t.postcodeBtn;
    $("#lblRName").textContent = t.lblRName;
    $("#lblRPhone").textContent = t.lblRPhone;
    $("#lblRZip").textContent = t.lblRZip;
    $("#lblRAddr").textContent = t.lblRAddr;
    $("#lblRMemo").textContent = t.lblRMemo;
    $("#secGift").textContent = t.secGift;
    $("#lblPDate").textContent = t.lblPDate;
    $("#lblOccasion").textContent = t.lblOccasion;
    $("#lblCard").textContent = t.lblCard;
    $("#lblReveal").textContent = t.lblReveal;
    $("#secSender").textContent = t.secSender;
    $("#lblSName").textContent = t.lblSName;
    $("#lblKakao").textContent = t.lblKakao;
    $("#lblVenmo").textContent = t.lblVenmo;
    $("#lblContact").textContent = t.lblContact;
    $("#sumTitle").textContent = t.sumTitle;
    $("#sumShipLbl").textContent = t.sumShipLbl;
    $("#sumShipVal").textContent = t.sumShipVal;
    $("#sumTotalLbl").textContent = t.sumTotalLbl;
    $("#sumPayHint").textContent = t.sumPayHint;
    $("#btnSubmitOrder").textContent = t.submitBtn;
    $("#trackTitle").textContent = t.trackTitle;
    $("#trackDesc").textContent = t.trackDesc;
    $("#btnTrack").textContent = t.btnTrack;

    const cutoff = state.lang === "ko" ? state.settings.cutoffNoticeKr : state.settings.cutoffNoticeEn;
    $("#cutoffChip").textContent = `⏰ ${cutoff}`;
    const banner = $("#holidayBanner");
    if (state.settings.showHolidayBanner && (state.settings.holidayBannerKr || state.settings.holidayBannerEn)) {
      banner.textContent = state.lang === "ko" ? state.settings.holidayBannerKr : state.settings.holidayBannerEn;
      banner.classList.remove("hidden");
    } else {
      banner.classList.add("hidden");
    }
  }

  function showOnlySection(id) {
    ["view-order", "view-track", "view-login", "view-admin", "view-mom"].forEach((sid) => {
      $(`#${sid}`).classList.toggle("hidden", sid !== id);
    });
  }

  async function setView(view) {
    const allowed = ["order", "track", "admin", "mom"];
    state.view = allowed.includes(view) ? view : "order";
    $$(".nav-pill").forEach((el) => el.classList.toggle("active", el.dataset.view === state.view));
    applyLang();

    if (state.view === "order") {
      showOnlySection("view-order");
      renderOrderView();
      return;
    }
    if (state.view === "track") {
      showOnlySection("view-track");
      return;
    }

    // Protected routes: admin & mom
    if (!state.session) {
      renderLoginPrompt(state.view);
      showOnlySection("view-login");
      return;
    }

    if (state.view === "admin") {
      if (state.role !== "admin") {
        renderLoginPrompt("admin", state.role === "mom"
          ? "현재 계정은 한국 발송(엄마) 전용입니다. 상단의 '엄마 발송' 탭을 이용해 주세요."
          : "이 계정에 관리자 권한(user_roles)이 지정되지 않았습니다. SQL Editor에서 role을 지정해 주세요.");
        showOnlySection("view-login");
        return;
      }
      showOnlySection("view-admin");
      $("#adminUserChip").textContent = state.session.user.email || "admin";
      await loadAdminData();
      renderAdminView();
      return;
    }

    if (state.view === "mom") {
      if (!(state.role === "mom" || state.role === "admin")) {
        renderLoginPrompt("mom", "이 계정에 발송 권한(user_roles)이 지정되지 않았습니다. SQL Editor에서 role을 지정해 주세요.");
        showOnlySection("view-login");
        return;
      }
      showOnlySection("view-mom");
      await loadMomData();
      renderMomView();
    }
  }

  function renderLoginPrompt(targetView, customErr = "") {
    $("#loginIcon").textContent = targetView === "mom" ? "📦" : "🔐";
    $("#loginTitle").textContent = targetView === "mom" ? "엄마 발송 화면 로그인" : "US 관리자 로그인";
    $("#loginDesc").textContent = targetView === "mom"
      ? "한국 발송 전용 계정으로 로그인해 주세요."
      : "관리자(admin) 계정으로 로그인해 주세요.";
    const errEl = $("#loginError");
    if (customErr) {
      errEl.textContent = customErr;
      errEl.classList.remove("hidden");
    } else {
      errEl.classList.add("hidden");
    }
  }

  // ---------- Render: Order View (Multi-Item Cart) ----------
  function setCartQty(sku, qty) {
    const clamped = Math.max(0, Math.min(20, Number(qty) || 0));
    if (clamped === 0) {
      delete state.cart[sku];
    } else {
      state.cart[sku] = clamped;
    }
    renderOrderView();
  }

  function getCartEntries() {
    const active = state.products.filter((p) => p.active);
    return active
      .filter((p) => (state.cart[p.sku] || 0) > 0)
      .map((p) => ({ product: p, qty: state.cart[p.sku] }));
  }

  function renderOrderView() {
    const activeProducts = state.products.filter((p) => p.active);
    const grid = $("#productGrid");
    if (!activeProducts.length) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">등록된 과일 상품이 없습니다.</div>`;
      return;
    }
    grid.innerHTML = activeProducts.map((p) => {
      const qty = state.cart[p.sku] || 0;
      const selected = qty > 0;
      const name = state.lang === "ko" ? p.nameKr : p.nameEn;
      const desc = state.lang === "ko" ? p.descKr : p.descEn;
      const badge = state.lang === "ko" ? p.badgeKr : p.badgeEn;
      return `
        <div class="product-card ${selected ? "selected" : ""}" data-sku="${esc(p.sku)}" role="group" aria-label="${esc(name)}">
          ${p.imageUrl
            ? `<div class="product-photo-wrap">
                 <img src="${esc(p.imageUrl)}" alt="${esc(name)}" class="product-photo" loading="lazy" />
                 ${badge ? `<span class="product-badge">${esc(badge)}</span>` : ""}
               </div>`
            : `<div class="product-card-top">
                 <span class="product-emoji">${esc(p.emoji)}</span>
                 ${badge ? `<span class="product-badge">${esc(badge)}</span>` : ""}
               </div>`}
          <div class="product-name">${esc(name)}</div>
          <div class="product-desc">${esc(desc)}</div>
          <div class="product-footer">
            <div class="product-price" style="margin:0">${fmtUsd(p.usdPrice)}</div>
            ${selected
              ? `<div class="qty-stepper" data-stepper>
                   <button type="button" class="qty-btn" data-dec aria-label="Decrease">−</button>
                   <span class="qty-val">${qty}</span>
                   <button type="button" class="qty-btn" data-inc aria-label="Increase">+</button>
                 </div>`
              : `<span class="add-pill">${state.lang === "ko" ? "+ 담기" : "+ Add"}</span>`}
          </div>
        </div>`;
    }).join("");

    $$("#productGrid .product-card").forEach((card) => {
      const sku = card.dataset.sku;
      const dec = card.querySelector("[data-dec]");
      const inc = card.querySelector("[data-inc]");
      if (dec) dec.addEventListener("click", (e) => { e.stopPropagation(); setCartQty(sku, (state.cart[sku] || 0) - 1); });
      if (inc) inc.addEventListener("click", (e) => { e.stopPropagation(); setCartQty(sku, (state.cart[sku] || 0) + 1); });
      card.addEventListener("click", () => {
        if ((state.cart[sku] || 0) === 0) setCartQty(sku, 1);
      });
    });

    const entries = getCartEntries();
    const sumBox = $("#selectedProductSummary");
    const submitBtn = $("#btnSubmitOrder");
    if (!entries.length) {
      sumBox.className = "summary-empty";
      sumBox.innerHTML = state.lang === "ko"
        ? "왼쪽에서 과일 선물을 <strong>1개 이상</strong> 선택해 주세요."
        : "Select <strong>at least 1</strong> fruit box on the left.";
      $("#sumTotalVal").textContent = "$0.00";
      submitBtn.disabled = true;
      return;
    }

    submitBtn.disabled = false;
    const totalUsd = entries.reduce((s, e) => s + e.product.usdPrice * e.qty, 0);
    const totalQty = entries.reduce((s, e) => s + e.qty, 0);
    sumBox.className = "summary-items-list";
    sumBox.innerHTML = entries.map(({ product: p, qty }) => `
      <div class="summary-item-row">
        ${p.imageUrl
          ? `<img src="${esc(p.imageUrl)}" alt="${esc(state.lang === "ko" ? p.nameKr : p.nameEn)}" class="summary-thumb" />`
          : `<span class="emoji">${esc(p.emoji)}</span>`}
        <div class="summary-item-info">
          <strong>${esc(state.lang === "ko" ? p.nameKr : p.nameEn)}</strong>
          <small>${fmtUsd(p.usdPrice)} × ${qty}</small>
        </div>
        <span class="summary-item-sub">${fmtUsd(p.usdPrice * qty)}</span>
        <button type="button" class="summary-remove-btn" data-remove-sku="${esc(p.sku)}" title="Remove">✕</button>
      </div>`).join("") +
      `<div class="tiny muted" style="text-align:right">${state.lang === "ko" ? `총 ${totalQty}박스 선택됨` : `${totalQty} box${totalQty > 1 ? "es" : ""} selected`}</div>`;

    $$("[data-remove-sku]").forEach((btn) => {
      btn.onclick = () => setCartQty(btn.dataset.removeSku, 0);
    });
    $("#sumTotalVal").textContent = fmtUsd(totalUsd);
  }

  function showOrderSuccess(order) {
    const box = $("#orderSuccessCard");
    const isKo = state.lang === "ko";
    box.innerHTML = `
      <h2>${isKo ? "🎉 주문이 접수되었습니다!" : "🎉 Order Submitted!"}</h2>
      <p>${isKo
        ? "아래 <strong>주문번호</strong>를 <strong>Venmo 메모란에 꼭 붙여넣어</strong> 입금해 주세요. 입금 확인 즉시 한국 발송 준비가 시작됩니다!"
        : "Please paste this <strong>Order ID</strong> into your <strong>Venmo payment note</strong> so we can match your payment right away."}</p>
      <div class="order-id-box">
        <div>
          <div class="tiny muted">${isKo ? "주문번호 (Venmo 메모용)" : "Order ID (Venmo Memo)"}</div>
          <strong>${esc(order.id)}</strong>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" id="copyOrderIdBtn">${isKo ? "번호 복사" : "Copy ID"}</button>
      </div>
      <div class="pay-instructions">
        <div><strong>Venmo:</strong> <code>${esc(state.settings.venmoHandle)}</code>
          <button type="button" class="btn btn-soft btn-sm" id="copyVenmoBtn" style="margin-left:6px">${isKo ? "아이디 복사" : "Copy"}</button>
        </div>
        <div><strong>${isKo ? "입금 금액:" : "Amount:"}</strong> <strong class="text-primary">${fmtUsd(order.usdSale)}</strong></div>
        ${state.settings.zelleInfo ? `<div><strong>${isKo ? "Zelle 대안:" : "Zelle Backup:"}</strong> ${esc(state.settings.zelleInfo)}</div>` : ""}
        <div><strong>${isKo ? "상품:" : "Box:"}</strong> ${esc(isKo ? order.productNameKr : order.productNameEn)} → ${esc(order.recipientName)}</div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <a href="#track" class="btn btn-primary btn-sm" id="goTrackNew">${isKo ? "배송 조회하러 가기" : "Track Order"}</a>
        <button type="button" class="btn btn-soft btn-sm" id="newOrderReset">${isKo ? "새 주문 작성" : "Start Another Order"}</button>
      </div>`;
    box.classList.remove("hidden");
    box.scrollIntoView({ behavior: "smooth", block: "start" });
    $("#copyOrderIdBtn").onclick = () => copyText(order.id, isKo ? "주문번호 복사됨!" : "Order ID copied!");
    $("#copyVenmoBtn").onclick = () => copyText(state.settings.venmoHandle, isKo ? "Venmo 아이디 복사됨!" : "Venmo handle copied!");
    $("#goTrackNew").onclick = () => {
      $("#trackInput").value = order.id;
      setTimeout(() => runTrackLookup(order.id), 80);
    };
    $("#newOrderReset").onclick = () => box.classList.add("hidden");
  }

  // ---------- Render: Track View ----------
  async function runTrackLookup(rawId) {
    const q = (rawId || "").trim().toUpperCase();
    const resEl = $("#trackResult");
    if (!q || !sb) return;
    resEl.innerHTML = `<div class="muted" style="padding:16px">조회 중...</div>`;
    resEl.classList.remove("hidden");

    const { data: info, error } = await sb.rpc("lookup_public_order", { p_order_id: q });
    if (error) {
      resEl.innerHTML = `<div class="empty-state">조회 오류: ${esc(error.message)}</div>`;
      return;
    }
    if (!info) {
      resEl.innerHTML = `<div class="empty-state">${state.lang === "ko" ? `주문번호 <strong>${esc(q)}</strong> 를 찾을 수 없습니다.` : `Order <strong>${esc(q)}</strong> was not found.`}</div>`;
      return;
    }

    const stageIdx = {
      New: 0, "Payment Pending": 0, "Paid - Ready for KR": 1,
      Packed: 2, Shipped: 3, Delivered: 4,
    }[info.status] ?? 0;

    const stepperHtml = I18N[state.lang].steps.map((lbl, i) => {
      const cls = i < stageIdx ? "done" : i === stageIdx ? "current" : "";
      return `<div class="step-node ${cls}"><div class="step-dot">${i < stageIdx ? "✓" : i + 1}</div>${esc(lbl)}</div>`;
    }).join("");

    const trackUrl = info.courier && info.trackingNumber && TRACK_URLS[info.courier]
      ? TRACK_URLS[info.courier](info.trackingNumber) : "";

    resEl.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
        <strong style="font-size:1.25rem">${esc(info.id)}</strong>
        <span class="status-badge ${statusClass(info.status)}">${esc(state.lang === "ko" ? statusLabelKr(info.status) : info.status)}</span>
      </div>
      <div class="stepper">${stepperHtml}</div>
      <div class="card" style="background:var(--surface-alt);box-shadow:none;padding:14px">
        <div><strong>${state.lang === "ko" ? "상품:" : "Product:"}</strong> ${esc(state.lang === "ko" ? info.productNameKr : info.productNameEn)}</div>
        <div><strong>${state.lang === "ko" ? "받는 분:" : "Recipient:"}</strong> ${esc(info.recipientMasked || "")}</div>
        <div><strong>${state.lang === "ko" ? "희망 배송일:" : "Preferred Date:"}</strong> ${esc(info.preferredDate || "-")}</div>
        ${info.trackingNumber ? `
          <div style="margin-top:6px"><strong>${state.lang === "ko" ? "택배사 / 송장번호:" : "Tracking:"}</strong>
            ${esc(info.courier)} <code>${esc(info.trackingNumber)}</code>
            ${trackUrl ? `<a href="${trackUrl}" target="_blank" rel="noopener" class="btn btn-secondary btn-sm" style="margin-left:8px">${state.lang === "ko" ? "실시간 배송조회 ↗" : "Track Courier ↗"}</a>` : ""}
          </div>` : ""}
        ${info.photoUrl ? `
          <div style="margin-top:12px">
            <strong>${state.lang === "ko" ? "📸 포장 실물 사진" : "📸 Packed Box Photo"}</strong><br/>
            <img src="${esc(info.photoUrl)}" alt="Packed fruit box" class="photo-preview" />
          </div>` : ""}
      </div>`;
  }

  // ---------- Render: Admin View ----------
  function renderAdminView() {
    const active = state.adminOrders.filter((o) => o.status !== "Cancelled");
    const paid = active.filter((o) => o.paid);
    const grossUsd = paid.reduce((s, o) => s + o.usdSale, 0);
    const profitUsd = paid.reduce((s, o) => s + calcProfit(o), 0);
    const pendingPay = active.filter((o) => !o.paid).length;
    const readyKr = active.filter((o) => o.status === "Paid - Ready for KR" || o.status === "Packed").length;
    const needsNotify = active.filter((o) => o.status === "Shipped" && !o.customerNotified).length;

    $("#adminKpis").innerHTML = `
      <div class="kpi"><div class="kpi-label">입금 확인 매출 (USD)</div><div class="kpi-value text-primary">${fmtUsd(grossUsd)}</div><div class="kpi-sub">Paid ${paid.length}건</div></div>
      <div class="kpi"><div class="kpi-label">예상 순수익 (USD)</div><div class="kpi-value text-green">${fmtUsd(profitUsd)}</div><div class="kpi-sub">수수료·원가 차감</div></div>
      <div class="kpi"><div class="kpi-label">입금 대기</div><div class="kpi-value">${pendingPay}건</div><div class="kpi-sub">Venmo 확인 필요</div></div>
      <div class="kpi"><div class="kpi-label">한국 발송 대기/포장</div><div class="kpi-value">${readyKr}건</div><div class="kpi-sub">엄마 화면 표시중</div></div>
      <div class="kpi"><div class="kpi-label">카톡 발송안내 필요</div><div class="kpi-value" style="color:${needsNotify ? "#991B1B" : "inherit"}">${needsNotify}건</div><div class="kpi-sub">송장+사진 전송</div></div>
    `;

    ["orders", "settlement", "catalog"].forEach((tab) => {
      $(`#admin-tab-${tab}`).classList.toggle("hidden", state.adminTab !== tab);
    });
    $$(".subtab").forEach((el) => el.classList.toggle("active", el.dataset.adminTab === state.adminTab));

    if (state.adminTab === "orders") renderAdminOrders();
    if (state.adminTab === "settlement") renderSettlement();
    if (state.adminTab === "catalog") renderCatalogAdmin();
  }

  async function adminUpdateOrder(id, patch) {
    const { data, error } = await sb.from("orders").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", id).select().single();
    if (error) { toast("업데이트 실패: " + error.message); return; }
    const mapped = mapOrder(data);
    const idx = state.adminOrders.findIndex((x) => x.id === id);
    if (idx >= 0) state.adminOrders[idx] = mapped;
    renderAdminView();
  }

  function renderAdminOrders() {
    const q = state.adminSearch.trim().toLowerCase();
    const list = state.adminOrders.filter((o) => {
      if (state.adminFilter === "needs-notify") {
        if (!(o.status === "Shipped" && !o.customerNotified)) return false;
      } else if (state.adminFilter !== "all" && o.status !== state.adminFilter) {
        return false;
      }
      if (!q) return true;
      return [o.id, o.senderName, o.kakaoNickname, o.venmoName, o.recipientName, o.productNameKr, o.trackingNumber]
        .some((v) => String(v || "").toLowerCase().includes(q));
    });

    const el = $("#adminOrdersList");
    if (!list.length) {
      el.innerHTML = `<div class="empty-state">조건에 맞는 주문이 없습니다.</div>`;
      return;
    }

    el.innerHTML = list.map((o) => {
      const profit = calcProfit(o);
      return `
        <article class="admin-order-card" data-oid="${esc(o.id)}">
          <div class="ao-top">
            <div class="ao-id-group">
              <span class="ao-id">${esc(o.id)}</span>
              <span class="status-badge ${statusClass(o.status)}">${esc(statusLabelKr(o.status))}</span>
              <span class="tiny muted">${esc(o.orderDate)}</span>
              ${o.status === "Shipped" && !o.customerNotified ? `<span class="warn-tag">카톡 안내 필요</span>` : ""}
              ${o.photoUrl ? `<span class="status-badge" style="background:#EDE9FE;color:#5B21B6">📸 사진 있음</span>` : ""}
            </div>
            <div style="font-weight:800">
              ${fmtUsd(o.usdSale)}
              <span class="tiny muted" style="font-weight:600">· 원가 ${fmtKrw(o.krwCost)} · 순익 ${fmtUsd(profit)}</span>
            </div>
          </div>
          <div class="ao-grid">
            <div>
              <div class="tiny muted"><strong>주문자 (US)</strong></div>
              <div>${esc(o.senderName)} ${o.kakaoNickname ? `· 카톡: <strong>${esc(o.kakaoNickname)}</strong>` : ""}</div>
              <div class="muted">Venmo: ${esc(o.venmoName || "-")} · ${esc(o.senderContact || "-")}</div>
            </div>
            <div>
              <div class="tiny muted"><strong>받는 분 (KR)</strong></div>
              <div><strong>${esc(o.recipientName)}</strong> (${esc(o.recipientPhone)})</div>
              <div>[${esc(o.postalCode)}] ${esc(o.address)}</div>
              ${o.deliveryMemo ? `<div class="muted">메모: ${esc(o.deliveryMemo)}</div>` : ""}
            </div>
            <div>
              <div class="tiny muted"><strong>상품 / 배송</strong></div>
              <div>${esc(o.productNameKr)}</div>
              <div>희망일: ${esc(o.preferredDate || "-")} · ${esc(o.occasion || "-")}</div>
              <div>${o.trackingNumber ? `택배: ${esc(o.courier)} <code>${esc(o.trackingNumber)}</code>` : `<span class="muted">송장 미입력</span>`}</div>
            </div>
          </div>
          <div class="ao-actions">
            ${!o.paid ? `<button class="btn btn-primary btn-sm" data-act="verify-pay">✓ Venmo 입금 확인</button>` : ""}
            <button class="btn btn-soft btn-sm" data-act="kakao">💬 카톡 문구 복사</button>
            ${o.status === "Shipped" && !o.customerNotified ? `<button class="btn btn-secondary btn-sm" data-act="mark-notified">✓ 카톡 안내완료</button>` : ""}
            ${o.status === "Shipped" && o.customerNotified ? `<button class="btn btn-soft btn-sm" data-act="mark-delivered">배송 완료 처리</button>` : ""}
            <select class="btn-sm" data-act="status-select" style="width:auto;padding:5px 8px">
              ${["Payment Pending", "Paid - Ready for KR", "Packed", "Shipped", "Delivered", "Cancelled"]
                .map((st) => `<option value="${st}" ${o.status === st ? "selected" : ""}>${statusLabelKr(st)}</option>`)
                .join("")}
            </select>
            <button class="btn btn-danger btn-sm" data-act="delete" style="margin-left:auto">삭제</button>
          </div>
        </article>`;
    }).join("");

    $$("#adminOrdersList .admin-order-card").forEach((card) => {
      const id = card.dataset.oid;
      const o = state.adminOrders.find((x) => x.id === id);
      const vp = card.querySelector('[data-act="verify-pay"]');
      if (vp) vp.onclick = () => { adminUpdateOrder(id, { paid: true, status: "Paid - Ready for KR" }); toast(`${id} 입금 확인! 엄마 화면에 표시됩니다.`); };
      card.querySelector('[data-act="kakao"]').onclick = () => openKakaoModal(o);
      const mn = card.querySelector('[data-act="mark-notified"]');
      if (mn) mn.onclick = () => { adminUpdateOrder(id, { customer_notified: true }); toast(`${id} 카톡 안내 완료 표시`); };
      const md = card.querySelector('[data-act="mark-delivered"]');
      if (md) md.onclick = () => { adminUpdateOrder(id, { status: "Delivered" }); toast(`${id} 배송 완료 처리`); };
      card.querySelector('[data-act="status-select"]').onchange = (e) => {
        const st = e.target.value;
        adminUpdateOrder(id, { status: st, paid: st !== "Payment Pending" && st !== "Cancelled" ? true : o.paid });
        toast(`${id} → ${statusLabelKr(st)}`);
      };
      card.querySelector('[data-act="delete"]').onclick = async () => {
        if (!confirm(`${id} 주문을 삭제할까요?`)) return;
        const { error } = await sb.from("orders").delete().eq("id", id);
        if (error) { toast("삭제 실패: " + error.message); return; }
        state.adminOrders = state.adminOrders.filter((x) => x.id !== id);
        toast(`${id} 삭제됨`);
        renderAdminView();
      };
    });
  }

  function openKakaoModal(o) {
    const trackUrl = o.courier && o.trackingNumber && TRACK_URLS[o.courier] ? TRACK_URLS[o.courier](o.trackingNumber) : "[배송조회 링크]";
    const tpl1 = `안녕하세요 ${o.senderName}님! 주문 접수 감사드립니다 😊\n• 주문번호: ${o.id}\n• 상품: ${o.productNameKr}\n• 결제 금액: ${fmtUsd(o.usdSale)}\n\nVenmo (${state.settings.venmoHandle}) 메모란에 꼭 "${o.id}" 를 적어 입금해 주시면, 확인 후 한국 발송 접수가 완료됩니다!`;
    const tpl2 = `입금 확인 완료되었습니다! 감사합니다 🙏\n• 주문번호: ${o.id}\n• 상품: ${o.productNameKr}\n• 받으실 분: ${o.recipientName}님\n• 희망 배송일: ${o.preferredDate || "순차 발송"}\n\n한국에서 예쁘게 포장되는 대로 실물 사진과 송장번호를 다시 안내드리겠습니다!`;
    const tpl3 = `주문하신 과일이 오늘 예쁘게 포장되어 발송되었습니다! 📦✨\n• 주문번호: ${o.id}\n• 택배사 / 송장번호: ${o.courier || "[택배사]"} ${o.trackingNumber || "[송장번호]"}\n• 배송 조회: ${trackUrl}\n\n보내주신 마음이 잘 전달되길 바랍니다. 감사합니다 😊`;

    $("#modalTitle").textContent = `${o.id} 카카오톡 문구 복사 (${o.kakaoNickname || o.senderName})`;
    $("#modalBody").innerHTML = `
      <div class="tpl-box"><h4>1. 입금 요청 안내</h4><pre>${esc(tpl1)}</pre><button class="btn btn-soft btn-sm" data-copy="1">복사하기</button></div>
      <div class="tpl-box"><h4>2. 입금 확인 완료</h4><pre>${esc(tpl2)}</pre><button class="btn btn-soft btn-sm" data-copy="2">복사하기</button></div>
      <div class="tpl-box"><h4>3. 발송 완료 + 송장번호 ${o.photoUrl ? "(포장 사진도 함께 첨부!)" : ""}</h4><pre>${esc(tpl3)}</pre><button class="btn btn-secondary btn-sm" data-copy="3">복사하기</button></div>
    `;
    const map = { 1: tpl1, 2: tpl2, 3: tpl3 };
    $$("#modalBody [data-copy]").forEach((btn) => { btn.onclick = () => copyText(map[btn.dataset.copy], "카카오톡 문구 복사됨!"); });
    $("#modalBackdrop").classList.remove("hidden");
  }

  function renderSettlement() {
    const byMonth = {};
    state.adminOrders.forEach((o) => {
      if (o.status === "Cancelled") return;
      const m = (o.orderDate || "").slice(0, 7) || "Unknown";
      if (!byMonth[m]) byMonth[m] = { total: 0, paid: 0, usd: 0, fee: 0, krw: 0, fxSum: 0, profit: 0 };
      byMonth[m].total += 1;
      if (o.paid) {
        byMonth[m].paid += 1;
        byMonth[m].usd += o.usdSale;
        byMonth[m].fee += o.venmoFee;
        byMonth[m].krw += o.krwCost;
        byMonth[m].fxSum += o.fxRate || state.settings.defaultFxRate;
        byMonth[m].profit += calcProfit(o);
      }
    });
    const months = Object.keys(byMonth).sort().reverse();
    let tTotal = 0, tPaid = 0, tUsd = 0, tFee = 0, tKrw = 0, tProfit = 0;

    const rows = months.map((m) => {
      const r = byMonth[m];
      const avgFx = r.paid ? Math.round(r.fxSum / r.paid) : state.settings.defaultFxRate;
      const costUsd = r.paid ? r.krw / avgFx : 0;
      const margin = r.usd ? (r.profit / r.usd) * 100 : 0;
      tTotal += r.total; tPaid += r.paid; tUsd += r.usd; tFee += r.fee; tKrw += r.krw; tProfit += r.profit;
      return `<tr>
        <td><strong>${esc(m)}</strong></td>
        <td class="num">${r.total}</td><td class="num">${r.paid}</td>
        <td class="num">${fmtUsd(r.usd)}</td><td class="num">${fmtUsd(r.fee)}</td>
        <td class="num"><strong>${fmtKrw(r.krw)}</strong></td><td class="num">${fmtUsd(costUsd)}</td>
        <td class="num text-green"><strong>${fmtUsd(r.profit)}</strong></td><td class="num">${margin.toFixed(1)}%</td>
      </tr>`;
    }).join("");

    const tMargin = tUsd ? (tProfit / tUsd) * 100 : 0;
    $("#settlementTable").innerHTML = `
      <thead><tr>
        <th>월</th><th class="num">전체 주문</th><th class="num">입금 건수</th>
        <th class="num">총 매출(USD)</th><th class="num">Venmo 수수료</th>
        <th class="num">엄마 정산액(KRW)</th><th class="num">환산 원가(USD)</th>
        <th class="num">순수익(USD)</th><th class="num">마진율</th>
      </tr></thead>
      <tbody>
        ${rows || `<tr><td colspan="9" style="text-align:center">데이터가 없습니다</td></tr>`}
        <tr class="total-row">
          <td>합계</td><td class="num">${tTotal}</td><td class="num">${tPaid}</td>
          <td class="num">${fmtUsd(tUsd)}</td><td class="num">${fmtUsd(tFee)}</td>
          <td class="num">${fmtKrw(tKrw)}</td><td class="num">-</td>
          <td class="num text-green">${fmtUsd(tProfit)}</td><td class="num">${tMargin.toFixed(1)}%</td>
        </tr>
      </tbody>`;
  }

  function renderCatalogAdmin() {
    const s = state.settings;
    $("#setBizKr").value = s.businessNameKr || "";
    $("#setBizEn").value = s.businessNameEn || "";
    $("#setVenmo").value = s.venmoHandle || "";
    $("#setZelle").value = s.zelleInfo || "";
    $("#setFx").value = s.defaultFxRate || 1400;
    $("#setFeeRate").value = s.venmoFeeRate ?? 0.019;
    $("#setCutoffKr").value = s.cutoffNoticeKr || "";
    $("#setCutoffEn").value = s.cutoffNoticeEn || "";
    $("#setBannerKr").value = s.holidayBannerKr || "";
    $("#setBannerEn").value = s.holidayBannerEn || "";
    $("#setShowBanner").checked = Boolean(s.showHolidayBanner);

    $("#productsAdminTable").innerHTML = `
      <thead><tr><th>사진</th><th>SKU</th><th>상품명</th><th class="num">판매가(USD)</th><th class="num">원가(KRW)</th><th class="num">예상 순익</th><th>노출</th></tr></thead>
      <tbody>${state.products.map((p) => {
        const fee = p.usdPrice * (s.venmoFeeRate ?? 0.019) + (s.venmoFeeFlat ?? 0.1);
        const profit = p.usdPrice - fee - p.krwCost / (s.defaultFxRate || 1400);
        return `<tr>
          <td>
            <div style="display:flex;align-items:center;gap:6px">
              ${p.imageUrl ? `<img src="${esc(p.imageUrl)}" alt="${esc(p.nameKr)}" class="admin-thumb" />` : `<span style="font-size:1.4rem">${esc(p.emoji)}</span>`}
              <label class="btn btn-soft btn-sm" style="cursor:pointer;padding:4px 8px;font-size:0.74rem">
                📷 ${p.imageUrl ? "변경" : "추가"}
                <input type="file" accept="image/*" data-prod-photo="${esc(p.sku)}" style="display:none" />
              </label>
              ${p.imageUrl ? `<button type="button" class="btn btn-danger btn-sm" style="padding:4px 7px;font-size:0.72rem" data-prod-photo-del="${esc(p.sku)}" title="사진 삭제">✕</button>` : ""}
            </div>
          </td>
          <td><code>${esc(p.sku)}</code></td>
          <td>${esc(p.nameKr)}</td>
          <td class="num">${fmtUsd(p.usdPrice)}</td>
          <td class="num">${fmtKrw(p.krwCost)}</td>
          <td class="num text-green"><strong>${fmtUsd(profit)}</strong></td>
          <td><button class="btn btn-soft btn-sm" data-toggle-sku="${esc(p.sku)}">${p.active ? "판매중" : "숨김"}</button></td>
        </tr>`;
      }).join("")}</tbody>`;

    $$("[data-prod-photo]").forEach((input) => {
      input.onchange = async (e) => {
        const file = e.target.files?.[0];
        const sku = input.dataset.prodPhoto;
        if (!file || !sku) return;
        toast("상품 사진 업로드 중...");
        try {
          const imageUrl = await uploadProductImage(sku, file);
          const { error } = await sb.from("products").update({ image_url: imageUrl }).eq("sku", sku);
          if (error) throw error;
          const p = state.products.find((x) => x.sku === sku);
          if (p) p.imageUrl = imageUrl;
          toast("📷 상품 사진이 저장되었습니다!");
          renderCatalogAdmin();
        } catch (err) {
          toast("사진 업로드 실패: " + err.message);
        }
      };
    });

    $$("[data-prod-photo-del]").forEach((btn) => {
      btn.onclick = async () => {
        const sku = btn.dataset.prodPhotoDel;
        if (!confirm(`${sku} 상품 사진을 삭제하고 이모지로 되돌릴까요?`)) return;
        const { error } = await sb.from("products").update({ image_url: "" }).eq("sku", sku);
        if (error) { toast("실패: " + error.message); return; }
        const p = state.products.find((x) => x.sku === sku);
        if (p) p.imageUrl = "";
        toast("사진이 제거되었습니다.");
        renderCatalogAdmin();
      };
    });

    $$("[data-toggle-sku]").forEach((btn) => {
      btn.onclick = async () => {
        const sku = btn.dataset.toggleSku;
        const p = state.products.find((x) => x.sku === sku);
        if (!p) return;
        const { error } = await sb.from("products").update({ active: !p.active }).eq("sku", sku);
        if (error) { toast("실패: " + error.message); return; }
        p.active = !p.active;
        renderCatalogAdmin();
      };
    });
  }

  async function uploadProductImage(sku, file) {
    const blob = await compressImageToBlob(file, 900, 0.8);
    const safeSku = String(sku).replace(/[^A-Za-z0-9_-]/g, "");
    const path = `${safeSku}/${Date.now()}_${Math.random().toString(36).slice(2, 7)}.jpg`;
    const { error } = await sb.storage.from(PRODUCT_BUCKET).upload(path, blob, {
      contentType: "image/jpeg",
      upsert: false,
    });
    if (error) {
      if (String(error.message || "").toLowerCase().includes("bucket")) {
        throw new Error("Supabase SQL Editor에서 supabase/migration_product_images.sql을 먼저 실행해 주세요.");
      }
      throw error;
    }
    const { data } = sb.storage.from(PRODUCT_BUCKET).getPublicUrl(path);
    return data.publicUrl;
  }

  function exportOrdersCsv() {
    const header = [
      "Order ID", "Order Date", "Month", "Status", "Sender Name", "KakaoTalk Nickname",
      "Venmo Name", "Sender Contact", "Recipient Name", "Recipient Phone", "Postal Code",
      "Address", "Delivery Memo", "Product SKU", "Product Name (KR)", "Card Message",
      "Preferred Date", "Reveal Sender", "Occasion", "Paid", "USD Sale", "Venmo Fee",
      "KRW Cost (Mom)", "FX Rate", "Est. Profit USD", "Courier", "Tracking Number",
      "Mom Shipped", "Customer Notified", "Photo URL", "Notes"
    ];
    const csvEsc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = state.adminOrders.map((o) => [
      o.id, o.orderDate, (o.orderDate || "").slice(0, 7), o.status, o.senderName,
      o.kakaoNickname, o.venmoName, o.senderContact, o.recipientName, o.recipientPhone,
      o.postalCode, o.address, o.deliveryMemo, o.productSku, o.productNameKr, o.cardMessage,
      o.preferredDate, o.revealSender ? "표기" : "비표기", o.occasion, o.paid ? "YES" : "NO",
      o.usdSale, o.venmoFee, o.krwCost, o.fxRate, calcProfit(o).toFixed(2), o.courier,
      o.trackingNumber, o.momShipped ? "YES" : "NO", o.customerNotified ? "YES" : "NO",
      o.photoUrl, o.notes
    ]);
    const content = "\ufeff" + [header, ...rows].map((r) => r.map(csvEsc).join(",")).join("\n");
    const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `kor_fruit_orders_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  // ---------- Render: Mom's Korean-Only View ----------
  function renderMomView() {
    const pending = state.momOrders.filter((o) => o.status === "Paid - Ready for KR");
    const packed = state.momOrders.filter((o) => o.status === "Packed");
    const shipped = state.momOrders.filter((o) => o.status === "Shipped" || o.status === "Delivered");

    $("#momPendingCount").textContent = pending.length;
    $("#momPackedCount").textContent = packed.length;
    $("#momShippedCount").textContent = shipped.length;
    $$(".mom-tab").forEach((el) => el.classList.toggle("active", el.dataset.momTab === state.momTab));

    const items = state.momTab === "pending" ? pending : state.momTab === "packed" ? packed : shipped;
    const grid = $("#momOrdersList");
    if (!items.length) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;font-size:1.1rem">이 탭에 해당하는 주문이 없습니다 😊</div>`;
      return;
    }

    grid.innerHTML = items.map((o) => `
      <article class="mom-card" data-oid="${esc(o.id)}">
        <div class="mom-card-head">
          <span class="mom-oid">${esc(o.id)}</span>
          <span class="mom-due">희망일: ${esc(o.preferredDate || "미정")}</span>
        </div>
        <div class="mom-product">📦 ${esc(o.productNameKr)}</div>
        <div class="mom-info">
          <div><strong>받는 분:</strong> ${esc(o.recipientName)}</div>
          <div><strong>연락처:</strong> ${esc(o.recipientPhone)}</div>
          <div><strong>주소:</strong> [${esc(o.postalCode)}] ${esc(o.address)}</div>
        </div>
        ${o.deliveryMemo ? `<div class="mom-gate">🔑 ${esc(o.deliveryMemo)}</div>` : ""}
        <div class="mom-ribbon">
          <div><strong>💌 리본/카드 문구:</strong> ${esc(o.cardMessage || "(문구 없음)")}</div>
          <div class="tiny muted" style="margin-top:4px">보내는 분 표기: <strong>${o.revealSender ? `표기 (${esc(o.senderName)})` : "비표기 (익명)"}</strong></div>
        </div>
        <div class="mom-copy-row">
          <button type="button" class="btn btn-soft btn-sm" data-copy-addr>주소 복사</button>
          <button type="button" class="btn btn-soft btn-sm" data-copy-phone>번호 복사</button>
          <button type="button" class="btn btn-soft btn-sm" data-copy-all>전체 배송정보 복사</button>
          ${o.cardMessage ? `<button type="button" class="btn btn-soft btn-sm" data-copy-card>카드문구 복사</button>` : ""}
        </div>
        <div class="mom-photo-box">
          ${o.photoUrl ? `<img src="${esc(o.photoUrl)}" alt="포장 사진" /><br/>` : `<div class="tiny muted" style="margin-bottom:6px">포장 후 박스를 닫기 전 사진 1장을 올려주세요</div>`}
          <label class="btn btn-soft btn-sm" style="cursor:pointer">
            📷 ${o.photoUrl ? "사진 다시 올리기" : "포장 사진 찍기 / 올리기"}
            <input type="file" accept="image/*" capture="environment" data-photo-input style="display:none" />
          </label>
        </div>
        <div class="mom-ship-row">
          <select data-courier>
            <option value="">택배사 선택</option>
            ${COURIERS.map((c) => `<option value="${c}" ${o.courier === c ? "selected" : ""}>${c}</option>`).join("")}
          </select>
          <input type="text" data-tracking placeholder="송장번호 입력" value="${esc(o.trackingNumber || "")}" />
        </div>
        <button type="button" class="btn btn-secondary btn-lg btn-block" data-ship-done>
          ${o.momShipped ? "✓ 송장 정보 수정 저장" : "✅ 발송 완료 처리"}
        </button>
      </article>`).join("");

    $$("#momOrdersList .mom-card").forEach((card) => {
      const id = card.dataset.oid;
      const o = state.momOrders.find((x) => x.id === id);
      const fullCopy = `${o.recipientName}\n${o.recipientPhone}\n[${o.postalCode}] ${o.address}${o.deliveryMemo ? `\n${o.deliveryMemo}` : ""}`;
      card.querySelector("[data-copy-addr]").onclick = () => copyText(`[${o.postalCode}] ${o.address}`, "주소 복사됨!");
      card.querySelector("[data-copy-phone]").onclick = () => copyText(o.recipientPhone, "전화번호 복사됨!");
      card.querySelector("[data-copy-all]").onclick = () => copyText(fullCopy, "전체 배송정보 복사됨!");
      const cc = card.querySelector("[data-copy-card]");
      if (cc) cc.onclick = () => copyText(o.cardMessage, "카드문구 복사됨!");

      card.querySelector("[data-photo-input]").onchange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        toast("사진 업로드 중...");
        try {
          const blob = await compressImageToBlob(file);
          const safeName = `${id}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.jpg`;
          const { error: upErr } = await sb.storage.from(BUCKET).upload(safeName, blob, {
            contentType: "image/jpeg",
            upsert: false,
          });
          if (upErr) throw upErr;
          const { data: pub } = sb.storage.from(BUCKET).getPublicUrl(safeName);
          const { error: rpcErr } = await sb.rpc("mom_update_order", {
            p_id: id,
            p_photo_url: pub.publicUrl,
            p_mark_shipped: false,
          });
          if (rpcErr) throw rpcErr;
          toast("📸 포장 사진이 저장되었습니다!");
          await loadMomData();
          renderMomView();
        } catch (err) {
          toast("사진 업로드 실패: " + err.message);
        }
      };

      card.querySelector("[data-ship-done]").onclick = async () => {
        const courier = card.querySelector("[data-courier]").value;
        const trackingNumber = card.querySelector("[data-tracking]").value.trim();
        if (!courier || !trackingNumber) {
          toast("택배사와 송장번호를 모두 입력해 주세요!");
          return;
        }
        const { error } = await sb.rpc("mom_update_order", {
          p_id: id,
          p_courier: courier,
          p_tracking_number: trackingNumber,
          p_mark_shipped: true,
        });
        if (error) { toast("저장 실패: " + error.message); return; }
        toast(`${id} 발송 완료 처리되었습니다!`);
        await loadMomData();
        renderMomView();
      };
    });
  }

  // ---------- Daum Postcode Loader ----------
  function openKoreanPostcode() {
    const launch = () => {
      new window.daum.Postcode({
        oncomplete: (data) => {
          $("#postalCode").value = data.zonecode || "";
          const base = data.roadAddress || data.jibunAddress || "";
          $("#address").value = base ? `${base}, ` : "";
          $("#address").focus();
          toast("주소가 입력되었습니다. 동/호수를 이어서 입력해 주세요!");
        },
      }).open();
    };
    if (window.daum && window.daum.Postcode) { launch(); return; }
    const script = document.createElement("script");
    script.src = "https://t1.daumcdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js";
    script.onload = launch;
    script.onerror = () => toast("주소 검색 창을 열 수 없습니다. 직접 입력해 주세요.");
    document.head.appendChild(script);
  }

  // ---------- Events ----------
  function bindEvents() {
    window.addEventListener("hashchange", () => setView(location.hash.replace("#", "") || "order"));
    $("#langToggle").onclick = () => {
      state.lang = state.lang === "ko" ? "en" : "ko";
      applyLang();
      if (state.view === "order") renderOrderView();
    };
    $("#btnPostcode").onclick = openKoreanPostcode;

    // Submit public multi-item order via safe server-side RPC
    $("#orderForm").onsubmit = async (e) => {
      e.preventDefault();
      if (!sb) { toast("Supabase 연결을 확인해 주세요."); return; }
      const entries = getCartEntries();
      if (!entries.length) {
        toast(state.lang === "ko" ? "과일 선물세트를 1개 이상 선택해 주세요." : "Please select at least one fruit box.");
        return;
      }
      const p_items = entries.map(({ product, qty }) => ({ sku: product.sku, qty }));
      const btn = $("#btnSubmitOrder");
      btn.disabled = true;
      try {
        const { data, error } = await sb.rpc("create_public_order_multi", {
          p_items,
          p_sender_name: $("#senderName").value.trim(),
          p_recipient_name: $("#recipientName").value.trim(),
          p_recipient_phone: $("#recipientPhone").value.trim(),
          p_address: $("#address").value.trim(),
          p_kakao_nickname: $("#kakaoNickname").value.trim(),
          p_venmo_name: $("#venmoName").value.trim(),
          p_sender_contact: $("#senderContact").value.trim(),
          p_postal_code: $("#postalCode").value.trim(),
          p_delivery_memo: $("#deliveryMemo").value.trim(),
          p_card_message: $("#cardMessage").value.trim(),
          p_preferred_date: $("#preferredDate").value,
          p_reveal_sender: $("#revealSender").checked,
          p_occasion: $("#occasion").value,
        });
        if (error) {
          if (String(error.message || "").includes("create_public_order_multi")) {
            throw new Error("Supabase SQL Editor에서 supabase/migration_multi_item.sql을 먼저 실행해 주세요.");
          }
          throw error;
        }
        $("#orderForm").reset();
        $("#revealSender").checked = true;
        state.cart = {};
        const first = state.products.find((p) => p.active);
        if (first) state.cart[first.sku] = 1;
        renderOrderView();
        showOrderSuccess(data);
        toast(`주문번호 ${data.id} 발급 완료!`);
      } catch (err) {
        toast("주문 오류: " + err.message);
      } finally {
        btn.disabled = getCartEntries().length === 0;
      }
    };

    $("#trackForm").onsubmit = (e) => {
      e.preventDefault();
      runTrackLookup($("#trackInput").value);
    };

    // Staff login
    $("#loginForm").onsubmit = async (e) => {
      e.preventDefault();
      const errEl = $("#loginError");
      errEl.classList.add("hidden");
      const btn = $("#btnLoginSubmit");
      btn.disabled = true;
      try {
        const { error } = await sb.auth.signInWithPassword({
          email: $("#loginEmail").value.trim(),
          password: $("#loginPassword").value,
        });
        if (error) throw error;
        await refreshSessionAndRole();
        $("#loginPassword").value = "";
        toast("로그인되었습니다!");
        setView(state.view);
      } catch (err) {
        errEl.textContent = "로그인 실패: 이메일 또는 비밀번호를 확인해 주세요.";
        errEl.classList.remove("hidden");
      } finally {
        btn.disabled = false;
      }
    };

    const doLogout = async () => {
      if (sb) await sb.auth.signOut();
      state.session = null;
      state.role = null;
      state.adminOrders = [];
      state.momOrders = [];
      toast("로그아웃되었습니다.");
      location.hash = "#order";
    };
    $("#btnAdminLogout").onclick = doLogout;
    $("#btnMomLogout").onclick = doLogout;

    $$(".subtab").forEach((el) => { el.onclick = () => { state.adminTab = el.dataset.adminTab; renderAdminView(); }; });
    $$("#adminFilterPills .pill").forEach((el) => {
      el.onclick = () => {
        state.adminFilter = el.dataset.filter;
        $$("#adminFilterPills .pill").forEach((p) => p.classList.toggle("active", p === el));
        renderAdminOrders();
      };
    });
    $("#adminSearch").oninput = (e) => { state.adminSearch = e.target.value; renderAdminOrders(); };
    $("#btnExportCsv").onclick = exportOrdersCsv;

    $("#settingsForm").onsubmit = async (e) => {
      e.preventDefault();
      const patch = {
        business_name_kr: $("#setBizKr").value.trim(),
        business_name_en: $("#setBizEn").value.trim(),
        venmo_handle: $("#setVenmo").value.trim(),
        zelle_info: $("#setZelle").value.trim(),
        default_fx_rate: Number($("#setFx").value) || 1400,
        venmo_fee_rate: Number($("#setFeeRate").value) || 0.019,
        cutoff_notice_kr: $("#setCutoffKr").value.trim(),
        cutoff_notice_en: $("#setCutoffEn").value.trim(),
        holiday_banner_kr: $("#setBannerKr").value.trim(),
        holiday_banner_en: $("#setBannerEn").value.trim(),
        show_holiday_banner: $("#setShowBanner").checked,
        updated_at: new Date().toISOString(),
      };
      const { data, error } = await sb.from("settings").update(patch).eq("id", 1).select().single();
      if (error) { toast("저장 실패: " + error.message); return; }
      state.settings = mapSettings(data);
      applyLang();
      toast("설정이 저장되었습니다!");
      renderAdminView();
    };

    let pendingNewProdFile = null;
    const clearNewProdImage = () => {
      pendingNewProdFile = null;
      $("#npImage").value = "";
      $("#npImageName").textContent = "선택된 파일 없음 (미선택 시 이모지 표시)";
      $("#npImagePreview").src = "";
      $("#npImagePreview").classList.add("hidden");
      $("#npImageClear").classList.add("hidden");
    };
    $("#npImage").onchange = (e) => {
      const f = e.target.files?.[0];
      if (!f) { clearNewProdImage(); return; }
      pendingNewProdFile = f;
      $("#npImageName").textContent = f.name;
      $("#npImagePreview").src = URL.createObjectURL(f);
      $("#npImagePreview").classList.remove("hidden");
      $("#npImageClear").classList.remove("hidden");
    };
    $("#npImageClear").onclick = clearNewProdImage;

    $("#newProductForm").onsubmit = async (e) => {
      e.preventDefault();
      const sku = $("#npSku").value.trim().toUpperCase();
      const submitBtn = e.target.querySelector('button[type="submit"]');
      submitBtn.disabled = true;
      try {
        let image_url = "";
        if (pendingNewProdFile) {
          toast("상품 사진 업로드 중...");
          image_url = await uploadProductImage(sku, pendingNewProdFile);
        }
        const row = {
          sku,
          emoji: $("#npEmoji").value.trim() || "🍑",
          name_kr: $("#npNameKr").value.trim(),
          name_en: $("#npNameEn").value.trim() || $("#npNameKr").value.trim(),
          desc_kr: $("#npDescKr").value.trim(),
          desc_en: $("#npDescKr").value.trim(),
          usd_price: Number($("#npUsd").value),
          krw_cost: Number($("#npKrw").value),
          image_url,
          active: true,
          sort_order: state.products.length + 1,
        };
        const { data, error } = await sb.from("products").insert(row).select().single();
        if (error) {
          if (String(error.message || "").includes("image_url")) {
            throw new Error("Supabase SQL Editor에서 supabase/migration_product_images.sql을 먼저 실행해 주세요.");
          }
          throw error;
        }
        state.products.push(mapProduct(data));
        $("#newProductForm").reset();
        clearNewProdImage();
        toast("새 과일 상품이 추가되었습니다!");
        renderAdminView();
      } catch (err) {
        toast("추가 실패: " + err.message);
      } finally {
        submitBtn.disabled = false;
      }
    };

    $$(".mom-tab").forEach((el) => { el.onclick = () => { state.momTab = el.dataset.momTab; renderMomView(); }; });
    $("#btnMomRefresh").onclick = async () => { await loadMomData(); renderMomView(); toast("새로고침 완료"); };
    $("#btnPrintSlips").onclick = () => window.print();

    $("#modalClose").onclick = () => $("#modalBackdrop").classList.add("hidden");
    $("#modalBackdrop").onclick = (e) => { if (e.target.id === "modalBackdrop") $("#modalBackdrop").classList.add("hidden"); };
  }

  // ---------- Boot ----------
  (async function init() {
    bindEvents();
    await loadPublicData();
    await refreshSessionAndRole();
    setView(location.hash.replace("#", "") || "order");
  })();
})();
