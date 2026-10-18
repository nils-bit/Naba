import AppKit

final class AppDelegate: NSObject, NSApplicationDelegate {
    private var window: NotchWindow!
    private var statusItem: NSStatusItem!
    private var countItem: NSMenuItem!
    private var proximityMonitor: Any?
    private let defaults = UserDefaults.standard
    private let countKey = "devouredCount"
    private lazy var sound = NSSound(
        contentsOfFile: "/System/Library/Components/CoreAudio.component/Contents/SharedSupport/SystemSounds/finder/move to trash.aif",
        byReference: true)

    func applicationDidFinishLaunching(_ notification: Notification) {
        window = NotchWindow()
        window.holeView.onDrop = { [weak self] urls in self?.devour(urls) ?? 0 }
        window.orderFrontRegardless()

        buildStatusItem()
        installProximityMonitor()

        NotificationCenter.default.addObserver(
            forName: NSApplication.didChangeScreenParametersNotification, object: nil, queue: .main
        ) { [weak self] _ in self?.window.reposition() }

        if CommandLine.arguments.contains("--preview") {
            // Show the hole for a few seconds so it can be screenshotted without a drag.
            window.holeView.wake(to: .hover)
            window.holeView.collapse(after: 6)
            if let i = CommandLine.arguments.firstIndex(of: "--snapshot"), i + 1 < CommandLine.arguments.count {
                let path = CommandLine.arguments[i + 1]
                DispatchQueue.main.asyncAfter(deadline: .now() + 1.0) { [weak self] in self?.snapshot(to: path) }
            }
        }
    }

    /// Renders the hole view (with a dark backdrop) to a PNG — used to verify the look without screen recording rights.
    private func snapshot(to path: String) {
        guard let layer = window.holeView.layer else { return }
        let scale: CGFloat = 2
        let size = window.holeView.bounds.size
        guard let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: Int(size.width * scale), pixelsHigh: Int(size.height * scale),
                                         bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false,
                                         colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0),
              let ctx = NSGraphicsContext(bitmapImageRep: rep) else { return }
        ctx.cgContext.scaleBy(x: scale, y: scale)
        ctx.cgContext.setFillColor(NSColor(white: 0.12, alpha: 1).cgColor)
        ctx.cgContext.fill(CGRect(origin: .zero, size: size))
        ctx.cgContext.setFillColor(NSColor.black.cgColor)
        ctx.cgContext.fill(CGRect(x: 0, y: size.height - window.notchRect.height, width: size.width, height: window.notchRect.height))
        layer.render(in: ctx.cgContext)
        if let data = rep.representation(using: .png, properties: [:]) {
            try? data.write(to: URL(fileURLWithPath: path))
        }
    }

    // MARK: - Swallowing

    private func devour(_ urls: [URL]) -> Int {
        var swallowed = 0
        for url in urls {
            do {
                try FileManager.default.trashItem(at: url, resultingItemURL: nil)
                swallowed += 1
            } catch {
                NSLog("Could not trash \(url.path): \(error.localizedDescription)")
            }
        }
        if swallowed > 0 {
            sound?.play()
            let total = defaults.integer(forKey: countKey) + swallowed
            defaults.set(total, forKey: countKey)
            updateCount()
        }
        return swallowed
    }

    // MARK: - Proximity: open the hole when anything is dragged towards the notch

    private func installProximityMonitor() {
        proximityMonitor = NSEvent.addGlobalMonitorForEvents(matching: [.leftMouseDragged, .leftMouseUp]) { [weak self] event in
            self?.handleGlobal(event)
        }
    }

    private func handleGlobal(_ event: NSEvent) {
        let view = window.holeView
        let p = NSEvent.mouseLocation
        let c = window.holeCenterOnScreen
        let distance = hypot(p.x - c.x, p.y - c.y)
        switch event.type {
        case .leftMouseDragged:
            if view.state == .idle, distance < 150 {
                view.wake(to: .approach)
            } else if view.state == .approach, distance > 260 {
                view.collapse()
            }
        case .leftMouseUp:
            if view.state == .approach { view.collapse() }
        default:
            break
        }
    }

    // MARK: - Menu bar

    private func buildStatusItem() {
        statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
        statusItem.button?.image = Self.menuIcon()
        statusItem.button?.toolTip = "Notch Black Hole — drag files onto the notch to trash them"

        let menu = NSMenu()
        countItem = NSMenuItem(title: "", action: nil, keyEquivalent: "")
        countItem.isEnabled = false
        menu.addItem(countItem)
        menu.addItem(NSMenuItem(title: "Drag files onto the notch to devour them", action: nil, keyEquivalent: ""))
        menu.items.last?.isEnabled = false
        menu.addItem(.separator())
        menu.addItem(NSMenuItem(title: "Open Trash", action: #selector(openTrash), keyEquivalent: "t"))
        menu.addItem(.separator())
        menu.addItem(NSMenuItem(title: "Quit Notch Black Hole", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q"))
        menu.items.forEach { $0.target = $0.action == #selector(openTrash) ? self : $0.target }
        statusItem.menu = menu
        updateCount()
    }

    private func updateCount() {
        let n = defaults.integer(forKey: countKey)
        countItem.title = n == 1 ? "1 file devoured so far" : "\(n) files devoured so far"
    }

    @objc private func openTrash() {
        if let trash = try? FileManager.default.url(for: .trashDirectory, in: .userDomainMask, appropriateFor: nil, create: false) {
            NSWorkspace.shared.open(trash)
        }
    }

    private static func menuIcon() -> NSImage {
        let size = NSSize(width: 18, height: 18)
        let image = NSImage(size: size, flipped: false) { rect in
            NSColor.black.setStroke()
            NSColor.black.setFill()
            let ring = NSBezierPath(ovalIn: rect.insetBy(dx: 2, dy: 2))
            ring.lineWidth = 1.5
            ring.stroke()
            NSBezierPath(ovalIn: rect.insetBy(dx: 5.5, dy: 5.5)).fill()
            return true
        }
        image.isTemplate = true
        return image
    }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.accessory)
app.run()
