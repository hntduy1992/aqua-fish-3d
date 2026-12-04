// Giao diện: HUD (xu, số cá), nút Cho ăn, cửa hàng (3 tab: Cá / Trang trí /
// Thủy sinh khác), bảng thông tin cá & sinh vật đáy, nút Ngày/Đêm,
// nút Chơi lại từ đầu, thông báo (toast).

import { SPECIES } from './fish.js';
import { DECOR_ITEMS } from './tank.js';
import { CREATURE_TYPES } from './creatures.js';

const els = {
  coins: document.getElementById('coins'),
  fishCount: document.getElementById('fishCount'),
  nh3Status: document.getElementById('nh3Status'),
  clarityVal: document.getElementById('clarityVal'),
  waterBtn: document.getElementById('waterBtn'),
  feedBtn: document.getElementById('feedBtn'),
  shopBtn: document.getElementById('shopBtn'),
  shopPanel: document.getElementById('shopPanel'),
  shopList: document.getElementById('shopList'),
  decorList: document.getElementById('decorList'),
  lifeList: document.getElementById('lifeList'),
  tabFishBtn: document.getElementById('tabFishBtn'),
  tabDecorBtn: document.getElementById('tabDecorBtn'),
  tabLifeBtn: document.getElementById('tabLifeBtn'),
  fishSection: document.getElementById('fishSection'),
  decorSection: document.getElementById('decorSection'),
  lifeSection: document.getElementById('lifeSection'),
  dayNightBtn: document.getElementById('dayNightBtn'),
  resetBtn: document.getElementById('resetBtn'),
  toast: document.getElementById('toast'),
  panel: document.getElementById('infoPanel'),
  infoName: document.getElementById('infoName'),
  infoSpecies: document.getElementById('infoSpecies'),
  infoGenderP: document.getElementById('infoGenderP'),
  infoGender: document.getElementById('infoGender'),
  infoAge: document.getElementById('infoAge'),
  infoStageP: document.getElementById('infoStageP'),
  infoStage: document.getElementById('infoStage'),
  infoSizeP: document.getElementById('infoSizeP'),
  infoSize: document.getElementById('infoSize'),
  infoHungerP: document.getElementById('infoHungerP'),
  infoHunger: document.getElementById('infoHunger'),
  infoEatenP: document.getElementById('infoEatenP'),
  infoEaten: document.getElementById('infoEaten'),
  infoDesc: document.getElementById('infoDesc'),
  sellBtn: document.getElementById('sellBtn'),
  infoClose: document.getElementById('infoClose'),
};

// Nút mua cá theo từng loài, để bật/tắt theo số xu hiện có
const buyButtons = {};
// Nút mua trang trí theo id: { btn, nameEl, item }
const decorButtons = {};
// Nút mua sinh vật đáy theo loại
const lifeButtons = {};

export function updateHUD(state) {
  els.coins.textContent = state.coins;
  els.fishCount.textContent = state.fishes.length;
  els.feedBtn.disabled = state.coins < state.feedCost;
  for (const [key, btn] of Object.entries(buyButtons)) {
    btn.disabled = state.coins < SPECIES[key].price;
  }
  for (const [key, btn] of Object.entries(lifeButtons)) {
    btn.disabled = state.coins < CREATURE_TYPES[key].price
      || (state.creatures ? state.creatures.length : 0) >= (state.creatureCap || 10);
  }
  updateDecorButtons(state);
  updateWater(state);
}

// Chỉ số chất lượng nước trên HUD: NH3 theo 3 mức + độ trong (%)
export function updateWater(state) {
  if (!state.water) return;
  const nh3 = state.water.nh3;
  let text, color;
  if (nh3 < 0.4) { text = 'An toàn'; color = '#7be495'; }
  else if (nh3 < 0.65) { text = 'Cao'; color = '#ffd166'; }
  else { text = 'Nguy hiểm'; color = '#ff7b7b'; }
  els.nh3Status.textContent = text;
  els.nh3Status.style.color = color;
  els.clarityVal.textContent = Math.round(state.water.clarity * 100) + '%';
}

export function onWaterChange(handler) {
  els.waterBtn.addEventListener('click', handler);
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

// Một dòng cửa hàng dùng chung: tên (+ tên Latin), mô tả ngắn, giá, nút Mua
function makeShopRow(listEl, nameText, descText, price, onBuy, registerBtn) {
  const row = document.createElement('div');
  row.className = 'shop-row';

  const label = document.createElement('span');
  label.className = 'shop-name';
  label.textContent = nameText;

  const priceEl = document.createElement('span');
  priceEl.className = 'shop-price';
  priceEl.textContent = price + ' xu';

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'buy-btn';
  btn.textContent = 'Mua';
  btn.addEventListener('click', onBuy);
  if (registerBtn) registerBtn(btn);

  row.append(label, priceEl, btn);

  if (descText) {
    const desc = document.createElement('div');
    desc.className = 'shop-desc';
    desc.textContent = descText;
    row.appendChild(desc);
  }

  listEl.appendChild(row);
  return { row, label, btn };
}

// Dựng danh sách cửa hàng cá một lần; bấm nút Mua gọi onBuy(speciesKey)
export function buildShop(onBuy) {
  for (const [key, spec] of Object.entries(SPECIES)) {
    makeShopRow(
      els.shopList,
      spec.label + ' (' + spec.latin + ')',
      spec.desc,
      spec.price,
      () => onBuy(key),
      (btn) => { buyButtons[key] = btn; }
    );
  }
}

// Dựng danh sách trang trí một lần; bấm nút Mua gọi onBuy(decorId)
export function buildDecorShop(onBuy) {
  for (const [id, item] of Object.entries(DECOR_ITEMS)) {
    const rec = makeShopRow(
      els.decorList,
      item.label,
      null,
      item.price,
      () => onBuy(id),
      null
    );
    decorButtons[id] = { btn: rec.btn, nameEl: rec.label, item };
  }
}

// Dựng danh sách thủy sinh khác (tép, ốc); bấm nút Mua gọi onBuy(typeKey)
export function buildLifeShop(onBuy) {
  for (const [key, spec] of Object.entries(CREATURE_TYPES)) {
    makeShopRow(
      els.lifeList,
      spec.label + ' (' + spec.latin + ')',
      spec.desc,
      spec.price,
      () => onBuy(key),
      (btn) => { lifeButtons[key] = btn; }
    );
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

    // Vật phẩm tiêu hao (vi sinh): mua là dùng ngay, không bao giờ "đã có"
    if (item.consumable) {
      nameEl.textContent = item.label;
      btn.textContent = 'Mua & dùng';
      btn.disabled = state.coins < item.price;
      continue;
    }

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

// Chuyển tab Cá / Trang trí / Thủy sinh khác trong cửa hàng
function showShopTab(which) {
  els.fishSection.classList.toggle('hidden', which !== 'fish');
  els.decorSection.classList.toggle('hidden', which !== 'decor');
  els.lifeSection.classList.toggle('hidden', which !== 'life');
  els.tabFishBtn.classList.toggle('active', which === 'fish');
  els.tabDecorBtn.classList.toggle('active', which === 'decor');
  els.tabLifeBtn.classList.toggle('active', which === 'life');
}
els.tabFishBtn.addEventListener('click', () => showShopTab('fish'));
els.tabDecorBtn.addEventListener('click', () => showShopTab('decor'));
els.tabLifeBtn.addEventListener('click', () => showShopTab('life'));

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

// Hiện/ẩn một hàng trong bảng thông tin
function setRow(pEl, show) {
  pEl.style.display = show ? '' : 'none';
}

export function showFishInfo(fish) {
  els.infoName.textContent = fish.name;
  els.infoSpecies.textContent = fish.speciesLabel + ' (' + fish.latin + ')';
  setRow(els.infoGenderP, true);
  els.infoGender.textContent = fish.genderLabel;
  els.infoAge.textContent = fish.ageText;
  setRow(els.infoStageP, true);
  els.infoStage.textContent = fish.stage;
  setRow(els.infoSizeP, true);
  els.infoSize.textContent = fish.size.toFixed(2) + ' (đơn vị)';
  setRow(els.infoHungerP, true);
  els.infoHunger.textContent = hungerText(fish.hunger);
  setRow(els.infoEatenP, true);
  els.infoEaten.textContent = fish.eaten;
  els.infoDesc.textContent = fish.desc;
  els.sellBtn.textContent = '💰 Bán cá (+' + fish.sellPrice() + ' xu)';
  els.panel.classList.remove('hidden');
}

// Bảng thông tin cho sinh vật đáy (tép/ốc): không có giới tính/giai đoạn/độ no
export function showCreatureInfo(creature) {
  els.infoName.textContent = creature.name;
  els.infoSpecies.textContent = creature.typeLabel + ' (' + creature.latin + ')';
  setRow(els.infoGenderP, false);
  els.infoAge.textContent = creature.ageText;
  setRow(els.infoStageP, false);
  setRow(els.infoSizeP, false);
  setRow(els.infoHungerP, false);
  setRow(els.infoEatenP, false);
  els.infoDesc.textContent = creature.desc;
  els.sellBtn.textContent = '💰 Bán lại (+' + creature.sellPrice() + ' xu)';
  els.panel.classList.remove('hidden');
}

export function hideFishInfo() {
  els.panel.classList.add('hidden');
}

els.infoClose.addEventListener('click', hideFishInfo);
