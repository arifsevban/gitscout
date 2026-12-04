/** SVG parçalarının rengini veren özellikler; görselde çözülmüş değerleriyle yazılır. */
const SVG_PAINT = ["fill", "stroke"] as const

/**
 * Görsel alınırken kartı ekrandaki son haliyle sabitler ve geri almak için bir fonksiyon döner.
 * - Süslerin süzülme animasyonu durdurulur; yoksa kopyada animasyon baştan başlar ve süsler ilk karede,
 *   yani görünmez yakalanır.
 * - SVG parçalarının `fill`/`stroke` değerleri `var(--card-accent)` gibi CSS değişkenleri. Görsel
 *   kütüphanesi SVG'nin iç parçalarına değişkenleri taşımadığı için renk çözülemez ve siyaha düşer;
 *   bu yüzden her parçaya hesaplanmış rengi satır içi yazılır.
 */
export function freezeForCapture(node: HTMLElement): () => void {
  node.setAttribute("data-capturing", "")
  const restores = Array.from(node.querySelectorAll<SVGElement>("svg *")).flatMap((element) => {
    const computed = getComputedStyle(element)
    return SVG_PAINT.map((property) => {
      const previous = element.style.getPropertyValue(property)
      element.style.setProperty(property, computed.getPropertyValue(property))
      return () => {
        if (previous) element.style.setProperty(property, previous)
        else element.style.removeProperty(property)
      }
    })
  })
  return () => {
    node.removeAttribute("data-capturing")
    for (const restore of restores) restore()
  }
}
