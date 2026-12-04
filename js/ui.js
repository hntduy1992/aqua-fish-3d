// Giao diện: HUD (xu, số cá), nút Cho ăn, cửa hàng (2 tab: Cá / Trang trí),
// bảng thông tin cá (có nút Bán cá), nút Ngày/Đêm, nút Chơi lại từ đầu, thông báo (toast).

import { SPECIES } from './fish.js';
import { DECOR_ITEMS } from './tank.js';

const els = {
  coins: document.getElementById('coins'),
  fishCount: document.getElementById('fishCount'),
  feedBtn: document.getElementById('feedBtn'),
  shopBtn: document.getElementById('shopBtn'),
  shopPanel: document.getElementById('shopPanel'),
  shopList: document.getElementById('shopList'),
  decorList: document.getElementById('decorList'),
  tabFishBtn: document.getElementById('tabFishBtn'),
  tabDecorBtn: document.getElementById('tabDecorBtn'),
  fishSection: document.getElementById('fishSection'),
  decorSection: document.getElementById('decorSection'),
  dayNightBtn: document.getElementById('dayNightBtn'),
  resetBtn: document.getElementById('resetBtn'),
  toast: document.getElementById('toast'),
  panel: document.getElementById('infoPanel'),
  infoName: document.getElementById('infoName'),
  infoSpecies: document.getElementById('infoSpecies'),
  infoStage: document.getElementById('infoStage'),
  infoSize: document.getElementById('infoSize'),
  infoHunger: document.getElementById('infoHunger'),
  infoEaten: document.getElementById('infoEaten'),
  sellBtn: document.getElementById('sellBtn'),
  infoClose: document.getElementById('infoClose'),
};

// Nút mua cá theo từng loài, để bật/tắt theo số xu hiện có
const buyButtons = {};
// Nút mua trang trí theo id: { btn, nameEl, item }
const decorButtons = {};

export function updateHUD(state) {
  els.coins.textContent = state.coins;
  els.fishCount.textContent = state.fishes.length;
  els.feedBtn.disabled = state.coins < state.feedCost;
  for (const [key, btn] of Object.entries(buyButtons)) {
    btn.disabled = state.coins < SPECIES[key].price;
  }
  updateDecorButtons(state);
}

export function onFeed(handler) {
  els.feedBtn.addEventListener('click', handler);
}

export function onReset(handler) {
  els.resetBtn.addEventListener('click', handler);
}

export function onSell(handler) {
  els.sellBtn.addEventListener('click', handler);
}

export function onDayNight(handler) {
  els.dayNightBtn.addEventListener('click', handler);
}

// Nhãn nút Ngày/Đêm theo chế độ hiện tại: 'day' | 'night' | 'auto'
export function setDayNightLabel(mode) {
  els.dayNightBtn.textContent =
    mode === 'night' ? '🌙 Đêm' :
    mode === 'auto' ? '🔄 Tự động' :
    '☀️ Ngày';
}

// Dựng danh sách cửa hàng cá một lần; bấm nút Mua gọi onBuy(speciesKey)
export function buildShop(onBuy) {
  for (const [key, spec] of Object.entries(SPECIES)) {
    const row = document.createElement('div');
    row.className = 'shop-row';

    const label = document.createElement('span');
    label.className = 'shop-name';
    label.textContent = spec.label;

    const price = document.createElement('span');
    price.className = 'shop-price';
    price.textContent = spec.price + ' xu';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'buy-btn';
    btn.textContent = 'Mua';
    btn.addEventListener('click', () => onBuy(key));
    buyButtons[key] = btn;

    row.append(label, price, btn);
    els.shopList.appendChild(row);
  }
}

// Dựng danh sách trang trí một lần; bấm nút Mua gọi onBuy(decorId)
export function buildDecorShop(onBuy) {
  for (const [id, item] of Object.entries(DECOR_ITEMS)) {
    const row = document.createElement('div');
    row.className = 'shop-row';

    const label = document.createElement('span');
    label.className = 'shop-name';
    label.textContent = item.label;

    const price = document.createElement('span');
    price.className = 'shop-price';
    price.textContent = item.price + ' xu';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'buy-btn';
    btn.textContent = 'Mua';
    btn.addEventListener('click', () => onBuy(id));

    decorButtons[id] = { btn, nameEl: label, item };
    row.append(label, price, btn);
    els.decorList.appendChild(row);
  }
}

// Số lượng đã sở hữu của một món trang trí
function decorOwnedCount(state, id) {
  if (id === 'sandPink') return state.decor.sandColor === 'pink' ? 1 : 0;
  return state.decor.counts[id] || 0;
}

// Cập nhật nhãn/khóa nút trang trí theo xu và những gì đã sở hữu
export function updateDecorButtons(state) {
  for (const [id, rec] of Object.entries(decorButtons)) {
    const { btn, nameEl, item } = rec;
    const count = decorOwnedCount(state, id);
    const maxed = item.unique ? count >= 1 : count >= item.cap;

    nameEl.textContent = !item.unique && count > 0
      ? item.label + ' (đã có ' + count + ')'
      : item.label;

    if (maxed) {
      btn.textContent = item.unique ? 'Đã có' : 'Đã tối đa';
      btn.disabled = true;
    } else {
      btn.textContent = 'Mua';
      btn.disabled = state.coins < item.price;
    }
  }
}

// Nút mở/đóng cửa hàng
els.shopBtn.addEventListener('click', () => {
  els.shopPanel.classList.toggle('hidden');
});

// Chuyển tab Cá / Trang trí trong cửa hàng
function showShopTab(which) {
  const fish = which === 'fish';
  els.fishSection.classList.toggle('hidden', !fish);
  els.decorSection.classList.toggle('hidden', fish);
  els.tabFishBtn.classList.toggle('active', fish);
  els.tabDecorBtn.classList.toggle('active', !fish);
}
els.tabFishBtn.addEventListener('click', () => showShopTab('fish'));
els.tabDecorBtn.addEventListener('click', () => showShopTab('decor'));

// Thông báo nhỏ giữa màn hình (sinh sản, hồ đầy...) tự ẩn sau vài giây
let toastTimer = null;
export function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove('show'), 3600);
}

function hungerText(hunger) {
  const pct = Math.round(hunger * 100);
  if (hunger >= 0.6) return pct + '% (No)';
  if (hunger >= 0.3) return pct + '% (Hơi đói)';
  return pct + '% (Đói — bơi chậm)';
}

export function showFishInfo(fish) {
  els.infoName.textContent = fish.name;
  els.infoSpecies.textContent = fish.speciesLabel;
  els.infoStage.textContent = fish.stage;
  els.infoSize.textContent = fish.size.toFixed(2) + ' (đơn vị)';
  els.infoHunger.textContent = hungerText(fish.hunger);
  els.infoEaten.textContent = fish.eaten;
  els.sellBtn.textContent = '💰 Bán cá (+' + fish.sellPrice() + ' xu)';
  els.panel.classList.remove('hidden');
}

export function hideFishInfo() {
  els.panel.classList.add('hidden');
}

els.infoClose.addEventListener('click', hideFishInfo);
