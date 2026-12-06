const viewportWidths = { desktop: 1440, tablet: 768, mobile: 390 };
const compareState = { width: viewportWidths.desktop };

function fitFrame(frameViewport) {
  const iframe = frameViewport.querySelector("iframe");
  if (!iframe) return;
  const available = frameViewport.clientWidth;
  const targetWidth = compareState.width;
  const scale = Math.min(1, available / targetWidth);
  const visibleHeight = frameViewport.clientHeight;
  iframe.style.width = `${targetWidth}px`;
  iframe.style.height = `${visibleHeight / scale}px`;
  iframe.style.transform = `translateX(-50%) scale(${scale})`;
}

function fitAllFrames() {
  document.querySelectorAll(".frame__viewport").forEach(fitFrame);
}

function bindSelect(select) {
  const frame = document.getElementById(select.dataset.target);
  const label = document.querySelector(`[data-label-for="${select.dataset.target}"]`);
  const update = () => {
    const option = select.selectedOptions[0];
    frame.src = option.value;
    frame.title = `Prévia: ${option.textContent.trim()}`;
    if (label) label.textContent = option.textContent.trim();
  };
  select.addEventListener("change", update);
  update();
}

function bindWidthButtons() {
  const buttons = document.querySelectorAll("[data-viewport]");
  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      compareState.width = viewportWidths[button.dataset.viewport];
      buttons.forEach((other) => other.setAttribute("aria-pressed", String(other === button)));
      document.querySelectorAll("[data-width-readout]").forEach((readout) => {
        readout.textContent = `${compareState.width}px`;
      });
      fitAllFrames();
    });
  });
}

function markBestScores() {
  document.querySelectorAll(".scores tbody tr, .scores tfoot tr").forEach((row) => {
    const cells = [...row.querySelectorAll("td[data-score]")];
    const values = cells.map((cell) => Number.parseFloat(cell.dataset.score));
    const best = Math.max(...values);
    cells.forEach((cell, index) => {
      if (values[index] === best) cell.dataset.best = "";
    });
  });
}

document.querySelectorAll("[data-compare-select]").forEach(bindSelect);
bindWidthButtons();
markBestScores();
new ResizeObserver(fitAllFrames).observe(document.querySelector(".compare__stage"));
window.addEventListener("load", fitAllFrames);
