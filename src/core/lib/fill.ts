export function scanline(
  x: number,
  y: number,
  width: number,
  height: number,
  isVisited: (i: number, j: number) => boolean,
  setFill: (i: number, j: number) => void
) {
  if (isVisited(x, y)) {
    return; // Starting point is already visited
  }

  let y1 = y;
  const stack: [number, number][] = [[x, y]];

  while (stack.length > 0) {
    const [startX, y1] = stack.pop()!;

    let x1 = startX;
    while (x1 >= 0 && !isVisited(x1, y1)) {
      x1--;
    }
    x1++; // Move back to the first unvisited pixel

    let spanAbove = false;
    let spanBelow = false;

    while (x1 < width && !isVisited(x1, y1)) {
      setFill(x1, y1);

      // Check for spans above and below
      if (y1 > 0 && !isVisited(x1, y1 - 1)) {
        if (!spanAbove) {
          stack.push([x1, y1 - 1]);
          spanAbove = true;
        }
      } else {
        spanAbove = false;
      }

      if (y1 < height - 1 && !isVisited(x1, y1 + 1)) {
        if (!spanBelow) {
          stack.push([x1, y1 + 1]);
          spanBelow = true;
        }
      } else {
        spanBelow = false;
      }

      x1++;
    }
  }
}

export function fill(
  x: number,
  y: number,
  width: number,
  height: number,
  visited: (i: number, j: number) => boolean,
  setFill: (i: number, j: number) => void
) {
  let xx = x;
  let yy = y;
  while (true) {
    const ox = xx;
    const oy = yy;
    while (yy !== 0 && !visited(xx, yy - 1)) {
      yy--;
    }
    while (xx !== 0 && !visited(xx - 1, yy)) {
      xx--;
    }
    if (xx === ox && yy === oy) {
      break;
    }
  }
  fillCore(xx, yy, width, height, visited, setFill);
}

function fillCore(
  x: number,
  y: number,
  width: number,
  height: number,
  visited: (i: number, j: number) => boolean,
  setFill: (i: number, j: number) => void
) {
  let lastRowLength = 0;
  do {
    let rowLength = 0;
    let sx = x;
    if (lastRowLength !== 0 && visited(x, y)) {
      do {
        if (--lastRowLength === 0) {
          return;
        }
      } while (visited(++x, y));
      sx = x;
    } else {
      for (; x !== 0 && !visited(x - 1, y); rowLength++, lastRowLength++) {
        x--;
        setFill(x, y);
        if (y !== 0 && !visited(x, y - 1)) {
          fill(x, y - 1, width, height, visited, setFill);
        }
      }
    }
    for (; sx < width && !visited(sx, y); rowLength++, sx++) {
      setFill(sx, y);
    }
    if (rowLength < lastRowLength) {
      for (const end = x + lastRowLength; ++sx < end; ) {
        if (!visited(sx, y)) {
          fillCore(sx, y, width, height, visited, setFill);
        }
      }
    } else if (rowLength > lastRowLength && y !== 0) {
      for (let ux = x + lastRowLength; ++ux < sx; ) {
        if (!visited(ux, y - 1)) {
          fill(ux, y - 1, width, height, visited, setFill);
        }
      }
    }
    lastRowLength = rowLength;
  } while (lastRowLength !== 0 && ++y < height);
}
