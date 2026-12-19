function wrapAngle(angle) {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

export function selectCharacterView(direction, cameraYaw) {
  const relative = wrapAngle(direction - cameraYaw);
  const sector = (Math.round(relative / (Math.PI / 4)) + 8) % 8;
  const views = ['front', 'front-right', 'right', 'back-right', 'back', 'back-left', 'left', 'front-left'];
  return { view: views[sector], flip: false };
}
