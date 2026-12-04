// Giao diện: HUD (xu, số cá), nút Cho ăn, bảng thông tin cá được chọn.

const els = {
  coins: document.getElementById('coins'),
  fishCount: document.getElementById('fishCount'),
  feedBtn: document.getElementById('feedBtn'),
  panel: document.getElementById('infoPanel'),
  infoName: document.getElementById('infoName'),
  infoSpecies: document.getElementById('infoSpecies'),
  infoSize: document.getElementById('infoSize'),
  infoEaten: document.getElementById('infoEaten'),
  infoClose: document.getElementById('infoClose'),
};

export function updateHUD(state) {
  els.coins.textContent = state.coins;
  els.fishCount.textContent = state.fishes.length;
  els.feedBtn.disabled = state.coins < state.feedCost;
}

export function onFeed(handler) {
  els.feedBtn.addEventListener('click', handler);
}

export function showFishInfo(fish) {
  els.infoName.textContent = fish.name;
  els.infoSpecies.textContent = fish.speciesLabel;
  els.infoSize.textContent = fish.size.toFixed(2) + ' (đơn vị)';
  els.infoEaten.textContent = fish.eaten;
  els.panel.classList.remove('hidden');
}

export function hideFishInfo() {
  els.panel.classList.add('hidden');
}

els.infoClose.addEventListener('click', hideFishInfo);
