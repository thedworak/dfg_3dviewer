// The tool windows' sliders (".viewer-pointcloud-panel_row input[type=range]"
// in viewer-tools.css) fill their track up to the value: --fill, which only
// script can give a WebKit track (Firefox has ::-moz-range-progress).

// The fill for the input's value now: after a value is set from script.
export function fillRange(input) {
  const min = Number(input.min || 0);
  const max = Number(input.max || 100);
  const share = max > min ? (Number(input.value) - min) / (max - min) : 0;
  input.style.setProperty("--fill", `${Math.round(Math.min(1, Math.max(0, share)) * 1000) / 10}%`);
  return input;
}

// Filled now and as it is moved.
export function filledRange(input) {
  fillRange(input);
  input.addEventListener("input", () => fillRange(input));
  return input;
}
