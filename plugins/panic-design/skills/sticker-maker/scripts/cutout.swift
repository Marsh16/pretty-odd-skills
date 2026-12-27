// Cut the main subject out of a photo, on device. macOS 14 or later.
// Usage: swift cutout.swift <photo> <output.png>
import CoreImage
import Foundation
import Vision

func fail(_ message: String) -> Never {
    FileHandle.standardError.write(Data((message + "\n").utf8))
    exit(1)
}

let args = CommandLine.arguments
guard args.count == 3 else { fail("Usage: swift cutout.swift <photo> <output.png>") }
let input = URL(fileURLWithPath: args[1]), output = URL(fileURLWithPath: args[2])
guard let image = CIImage(contentsOf: input, options: [.applyOrientationProperty: true]) else {
    fail("Cannot read image: \(args[1])")
}

let handler = VNImageRequestHandler(ciImage: image)
let request = VNGenerateForegroundInstanceMaskRequest()
do {
    try handler.perform([request])
    guard let result = request.results?.first, !result.allInstances.isEmpty else {
        fail("No clear subject found. Try a photo with a simpler background.")
    }
    let buffer = try result.generateMaskedImage(
        ofInstances: result.allInstances, from: handler, croppedToInstancesExtent: true)
    try CIContext().writePNGRepresentation(
        of: CIImage(cvPixelBuffer: buffer), to: output, format: .RGBA8,
        colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!)
    print("Saved \(output.path)")
} catch {
    fail("Cutout failed: \(error.localizedDescription)")
}
