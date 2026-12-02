// 사용법: swift pdf_render.swift <pdf> <outdir> <dpi> [first] [last]
import PDFKit
import AppKit
let a = CommandLine.arguments
let doc = PDFDocument(url: URL(fileURLWithPath: a[1]))!
let out = a[2]; let dpi = Double(a[3]) ?? 100
let first = a.count > 4 ? Int(a[4])! : 1
let last = a.count > 5 ? Int(a[5])! : doc.pageCount
try? FileManager.default.createDirectory(atPath: out, withIntermediateDirectories: true)
for i in (first-1)..<min(last, doc.pageCount) {
  let p = doc.page(at: i)!
  let r = p.bounds(for: .mediaBox)
  let s = dpi / 72.0
  let w = Int(r.width * s), h = Int(r.height * s)
  let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: w, pixelsHigh: h, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
  NSGraphicsContext.saveGraphicsState()
  let ctx = NSGraphicsContext(bitmapImageRep: rep)!
  NSGraphicsContext.current = ctx
  let cg = ctx.cgContext
  cg.setFillColor(NSColor.white.cgColor); cg.fill(CGRect(x: 0, y: 0, width: w, height: h))
  cg.scaleBy(x: s, y: s)
  p.draw(with: .mediaBox, to: cg)
  NSGraphicsContext.restoreGraphicsState()
  let data = rep.representation(using: .png, properties: [:])!
  try! data.write(to: URL(fileURLWithPath: String(format: "%@/p%03d.png", out, i+1)))
}
print("rendered", first, "-", min(last, doc.pageCount))
