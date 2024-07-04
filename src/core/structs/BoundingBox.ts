export class BoundingBox {
  public minX: number = Number.MAX_VALUE;
  public minY: number = Number.MAX_VALUE;
  public maxX: number = Number.MIN_VALUE;
  public maxY: number = Number.MIN_VALUE;

  public height: number = Number.MAX_VALUE;
  public width: number = Number.MAX_VALUE;

  updateBounds(x: number, y: number) {
    this.maxX = Math.max(this.maxX, x);
    this.maxY = Math.max(this.maxY, y);
    this.minX = Math.min(this.minX, x);
    this.minY = Math.min(this.minY, y);
  }
}
