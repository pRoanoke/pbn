export function darkenHexColor(hexColor, percentage) {
  // Validate the hex color
  if (!/^#[0-9A-Fa-f]{6}$/.test(hexColor)) {
    throw new Error('Invalid hex color format');
  }

  // Convert hex to RGB
  let r = parseInt(hexColor.slice(1, 3), 16);
  let g = parseInt(hexColor.slice(3, 5), 16);
  let b = parseInt(hexColor.slice(5, 7), 16);

  // Calculate the darken percentage
  const darkenFactor = 1 - percentage / 100;

  // Darken each RGB component
  r = Math.floor(r * darkenFactor);
  g = Math.floor(g * darkenFactor);
  b = Math.floor(b * darkenFactor);

  // Ensure the values are within the valid range [0, 255]
  r = Math.min(Math.max(r, 0), 255);
  g = Math.min(Math.max(g, 0), 255);
  b = Math.min(Math.max(b, 0), 255);

  // Convert RGB back to hex
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

export function lighterHexColor(hexColor, percentage) {
  // Validate the hex color
  if (!/^#[0-9A-Fa-f]{6}$/.test(hexColor)) {
    throw new Error('Invalid hex color format');
  }

  // Convert hex to RGB
  let r = parseInt(hexColor.slice(1, 3), 16);
  let g = parseInt(hexColor.slice(3, 5), 16);
  let b = parseInt(hexColor.slice(5, 7), 16);

  // Calculate the darken percentage
  const darkenFactor = 1 - percentage / 100;

  // Darken each RGB component
  r = Math.floor(r / darkenFactor);
  g = Math.floor(g / darkenFactor);
  b = Math.floor(b / darkenFactor);

  // Ensure the values are within the valid range [0, 255]
  r = Math.min(Math.max(r, 0), 255);
  g = Math.min(Math.max(g, 0), 255);
  b = Math.min(Math.max(b, 0), 255);

  // Convert RGB back to hex
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

export function isColorTooBright(color) {
  // Extract RGB values from the color
  const r = parseInt(color.slice(1, 3), 16);
  const g = parseInt(color.slice(3, 5), 16);
  const b = parseInt(color.slice(5, 7), 16);

  // Calculate perceived brightness using the formula
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;

  // Set a threshold for brightness (adjust as needed)
  const brightnessThreshold = 200;

  // Return black if the color is too bright, otherwise return white
  return brightness > brightnessThreshold ? 'black' : 'white';
}
