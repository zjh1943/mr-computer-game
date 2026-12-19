function wrapAngle(angle) {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

export function selectCharacterView(direction, cameraYaw) {
  const relative = wrapAngle(direction - cameraYaw);
  const sector = (Math.round(relative / (Math.PI / 4)) + 8) % 8;
  // Moving with the camera means the viewer sees the character's back.
  const views = ['back', 'back-right', 'right', 'front-right', 'front', 'front-left', 'left', 'back-left'];
  return { view: views[sector], flip: false };
}
