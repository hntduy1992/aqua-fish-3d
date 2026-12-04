// Giao diện: HUD (xu, số cá), nút Cho ăn, cửa hàng, bảng thông tin cá (có nút Bán cá),
// nút Chơi lại từ đầu.

import { SPECIES } from './fish.js';

const els = {
  coins: document.getElementById('coins'),
  fishCount: document.getElementById('fishCount'),
  feedBtn: document.getElementById('feedBtn'),
  shopBtn: document.getElementById('shopBtn'),
  shopPanel: document.getElementById('shopPanel'),
  shopList: document.getElementById('shopList'),
  resetBtn: document.getElementById('resetBtn'),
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

// Nút mua theo từng loài, để bật/tắt theo số xu hiện có
const buyButtons = {};

export function updateHUD(state) {
  els.coins.textContent = state.coins;
  els.fishCount.textContent = state.fishes.length;
  els.feedBtn.disabled = state.coins < state.feedCost;
  for (const [key, btn] of Object.entries(buyButtons)) {
    btn.disabled = state.coins < SPECIES[key].price;
  }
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

// Dựng danh sách cửa hàng một lần; bấm nút Mua gọi onBuy(speciesKey)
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

// Nút mở/đóng cửa hàng
els.shopBtn.addEventListener('click', () => {
  els.shopPanel.classList.toggle('hidden');
});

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
