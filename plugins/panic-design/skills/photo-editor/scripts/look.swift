// Find the subject and the faces in a photo, on device. macOS 14 or later.
// Usage: swift look.swift <photo.png> <subject.png>
// Writes the subject on a transparent, full-size canvas and prints the faces as JSON.
import CoreImage
import Foundation
import Vision

func fail(_ message: String) -> Never {
    FileHandle.standardError.write(Data((message + "\n").utf8))
    exit(1)
}

let args = CommandLine.arguments
guard args.count == 3 else { fail("Usage: swift look.swift <photo.png> <subject.png>") }
guard let image = CIImage(contentsOf: URL(fileURLWithPath: args[1])) else { fail("Cannot read \(args[1])") }
let size = image.extent.size
let handler = VNImageRequestHandler(ciImage: image)

func middle(_ region: VNFaceLandmarkRegion2D?) -> CGPoint? {
    guard let points = region?.pointsInImage(imageSize: size), !points.isEmpty else { return nil }
    let count = CGFloat(points.count)
    return CGPoint(x: points.map(\.x).reduce(0, +) / count, y: points.map(\.y).reduce(0, +) / count)
}

do {
    let subject = VNGenerateForegroundInstanceMaskRequest()
    let faces = VNDetectFaceLandmarksRequest()
    try handler.perform([subject, faces])

    if let result = subject.results?.first, !result.allInstances.isEmpty {
        let buffer = try result.generateMaskedImage(
            ofInstances: result.allInstances, from: handler, croppedToInstancesExtent: false)
        try CIContext().writePNGRepresentation(
            of: CIImage(cvPixelBuffer: buffer), to: URL(fileURLWithPath: args[2]), format: .RGBA8,
            colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!)
    }

    // Vision counts y from the bottom. The output counts from the top, like SVG.
    let found = (faces.results ?? []).map { face -> [String: Double] in
        let box = VNImageRectForNormalizedRect(face.boundingBox, Int(size.width), Int(size.height))
        var tilt = 0.0
        if let a = middle(face.landmarks?.leftEye), let b = middle(face.landmarks?.rightEye) {
            let (left, right) = a.x < b.x ? (a, b) : (b, a)
            tilt = atan2(left.y - right.y, right.x - left.x) * 180 / .pi
        }
        return ["x": box.minX, "y": size.height - box.maxY, "width": box.width, "height": box.height, "tilt": tilt]
    }
    print(String(data: try JSONSerialization.data(withJSONObject: found), encoding: .utf8)!)
} catch {
    fail("Could not analyse the photo: \(error.localizedDescription)")
}
