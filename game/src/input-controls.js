// input-controls.js — keyboard thrust, mouse course plotting and one-key actions.
export function createInputState() {
  return {
    left: false, right: false, up: false, down: false, boost: false,
    courseX: null, courseY: null, mouseX: 0, mouseY: 0,
    pressed: {}, clicked: false, clickX: 0, clickY: 0,
  };
}

export function bindInputControls(input, canvas, onKeyAction) {
  const keyMap = {
    ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
    ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down",
    ShiftLeft: "boost", ShiftRight: "boost",
  };
  window.addEventListener("keydown", (e) => {
    if (keyMap[e.code]) { input[keyMap[e.code]] = true; e.preventDefault(); }
    if (!e.repeat) {
      input.pressed[e.code] = true;
      onKeyAction(e.code);
    }
  });
  window.addEventListener("keyup", (e) => {
    if (keyMap[e.code]) input[keyMap[e.code]] = false;
  });
  canvas.addEventListener("mousemove", (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - rect.left) / rect.width) * 1280;
    input.mouseY = ((e.clientY - rect.top) / rect.height) * 720;
  });
  canvas.addEventListener("click", (e) => {
    const rect = canvas.getBoundingClientRect();
    input.clickX = ((e.clientX - rect.left) / rect.width) * 1280;
    input.clickY = ((e.clientY - rect.top) / rect.height) * 720;
    input.clicked = true;
  });
}

export function consumePress(input, code) {
  if (input.pressed[code]) { input.pressed[code] = false; return true; }
  return false;
}

export function consumeClick(input) {
  if (input.clicked) { input.clicked = false; return { x: input.clickX, y: input.clickY }; }
  return null;
}
