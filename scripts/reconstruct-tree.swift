import CoreGraphics
import Foundation
import ImageIO

// swift scripts/reconstruct-tree.swift public/memories/tree.png public/tree-particles.bin
guard CommandLine.arguments.count == 3 else {
    fatalError("Provide the reference PNG and output binary paths.")
}
let sourceURL = URL(fileURLWithPath: CommandLine.arguments[1])
guard let source = CGImageSourceCreateWithURL(sourceURL as CFURL, nil),
      let image = CGImageSourceCreateImageAtIndex(source, 0, nil) else {
    fatalError("Cannot decode the reference image.")
}
let width = image.width
let height = image.height
var rgba = [UInt8](repeating: 0, count: width * height * 4)
rgba.withUnsafeMutableBytes { bytes in
    guard let bitmap = CGContext(data: bytes.baseAddress, width: width, height: height, bitsPerComponent: 8,
                                 bytesPerRow: width * 4, space: CGColorSpace(name: CGColorSpace.sRGB)!,
                                 bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else {
        fatalError("Cannot create an sRGB bitmap.")
    }
    bitmap.draw(image, in: CGRect(x: 0, y: 0, width: width, height: height))
}

// The envelope excludes the gift, floor, lens streak and unrelated stars.
let contour: [(y: Double, halfWidth: Double)] = [
    (104, 13), (157, 52), (219, 95), (275, 141), (335, 166),
    (398, 227), (459, 260), (530, 301), (596, 339), (666, 371),
    (716, 405), (755, 407), (787, 342),
]
let verticalScale = Double(height) / 941
let horizontalScale = Double(width) / 1672
let center = 835.0
var candidates: [(x: Int, y: Int, halfWidth: Double, total: Double)] = []
var total = 0.0
var band = 0
for y in Int(ceil(contour[0].y * verticalScale))..<Int(contour.last!.y * verticalScale) {
    let row = Double(y) / verticalScale
    while row > contour[band + 1].y && band < contour.count - 2 { band += 1 }
    let lower = contour[band]
    let upper = contour[band + 1]
    let t = (row - lower.y) / (upper.y - lower.y)
    let halfWidth = lower.halfWidth + (upper.halfWidth - lower.halfWidth) * t
    for x in Int((center - halfWidth) * horizontalScale)..<Int((center + halfWidth) * horizontalScale) {
        let i = (y * width + x) * 4
        let r = Double(rgba[i]) / 255
        let g = Double(rgba[i + 1]) / 255
        let b = Double(rgba[i + 2]) / 255
        let light = 0.32 * r + 0.42 * g + 0.26 * b
        guard light > 0.13 && r > b * 0.94 else { continue }
        total += pow(light - 0.095, 1.52)
        candidates.append((x, y, halfWidth, total))
    }
}
guard candidates.count > 10000 else { fatalError("Too few luminous pixels in the tree crop.") }

var seed: UInt64 = 42159
func random() -> Double {
    seed = seed &* 6364136223846793005 &+ 1442695040888963407
    return Double(seed >> 11) / 9007199254740992
}

let count = 46000
// Match the in-app default camera in tree-local coordinates.
let cameraY = 2.7
let cameraZ = 43.0
let distance = hypot(3.25, cameraZ)
let forwardY = -3.25 / distance
let forwardZ = -cameraZ / distance
let upY = cameraZ / distance
let upZ = -3.25 / distance
let tangent = tan(37.5 * Double.pi / 360)
var output = Data()
output.reserveCapacity(count * 10)
func writePosition(_ value: Double) {
    let quantized = Int16((value * 1024).rounded()).littleEndian
    withUnsafeBytes(of: quantized) { output.append(contentsOf: $0) }
}
for _ in 0..<count {
    let ticket = random() * total
    var lo = 0
    var hi = candidates.count - 1
    while lo < hi {
        let mid = (lo + hi) / 2
        if candidates[mid].total < ticket { lo = mid + 1 } else { hi = mid }
    }
    let sample = candidates[lo]
    let pixelX = (Double(sample.x) + random() - 0.5) / horizontalScale
    let pixelY = (Double(sample.y) + random() - 0.5) / verticalScale
    let rayX = (pixelX * 2 / 1672 - 1) * 1672 / 941 * tangent
    let rayY = (1 - pixelY * 2 / 941) * tangent
    let radius = sample.halfWidth * 2 / 941 * tangent * distance
    let depthSpan = sqrt(max(0, radius * radius - pow(rayX * distance, 2) * 0.93))
    let depth = distance + (random() * 2 - 1) * depthSpan * 0.83
    // Place particles along the camera rays so depth does not move their front-view features.
    var x = rayX * depth
    let y = cameraY + (forwardY + upY * rayY) * depth
    var z = cameraZ + (forwardZ + upZ * rayY) * depth
    if random() < 0.12 {
        let turn = random() * 2 * Double.pi
        (x, z) = (x * cos(turn) - z * sin(turn), x * sin(turn) + z * cos(turn))
    }
    writePosition(x)
    writePosition(y)
    writePosition(z)
    let i = (sample.y * width + sample.x) * 4
    output.append(contentsOf: rgba[i..<(i + 3)])
    output.append(UInt8(max(30, (Int(rgba[i]) * 2 + Int(rgba[i + 1]) + Int(rgba[i + 2])) / 4)))
}
precondition(output.count == count * 10)
try output.write(to: URL(fileURLWithPath: CommandLine.arguments[2]), options: .atomic)
print("Reconstructed \(count) particles from \(candidates.count) source pixels.")
